import { z } from 'zod';
import { MONTO_MAXIMO, normalizar } from '../../lib/formato.js';
import {
  hoy, opcion, listaSinRepetidos, FLEXIBILIDADES, camposCliente, comentarios, consentimientoDatos,
} from '../solicitudes/solicitudes.esquemas.js';
import { ciudadPorCodigo, esPaisValido, mismoLugar, esNacional, pasaPorEEUU } from './ciudades.js';

// Las opciones de cada lista (la web muestra el texto de cada una: web/src/lib/aereo.js)
export const MODALIDADES = ['SOLO_IDA', 'IDA_VUELTA', 'VARIOS_DESTINOS'];
export const CLASES = ['ECONOMICA', 'PREMIUM', 'EJECUTIVA', 'PRIMERA'];
export const EQUIPAJES = ['MOCHILA', 'CARRY_ON', 'BODEGA'];
export const ESCALAS = ['DIRECTO', 'UNA'];
export const HORARIOS = ['MANANA', 'TARDE', 'NOCHE'];
export const SERVICIOS_ADICIONALES = ['HOTEL', 'ASISTENCIA', 'TRASLADOS', 'AUTO', 'VISA_EEUU'];

export const MAX_PASAJEROS = 9;          // lo máximo que admite una reserva aérea
export const MAX_TRAMOS = 6;
export const MAX_VUELOS_POR_TRAMO = 4;   // hasta tres escalas
export const MAX_OPCIONES_AEREO = 5;     // opciones vigentes por pedido
const DIAS_MAXIMOS_ANTICIPACION = 730;   // las aerolíneas venden con menos de un año: dos años es un tope holgado
const DIAS_MAXIMOS_VALIDEZ = 30;

const DIA = 86400000;

// ---------- Pedido del cliente ----------

// Un lugar del pedido: una ciudad de la lista (por su código) u otra ciudad que escribió el cliente,
// con su país. Sale siempre con nombre y país: los de la lista se toman de la lista, no del navegador
const lugar = z
  .object({
    codigo: z.string().trim().toUpperCase().max(3).optional(),
    nombre: z.string().trim().max(100, { message: 'El nombre no puede superar los 100 caracteres' }).optional(),
    pais: z.string().trim().max(60).optional(),
  }, { message: 'Elija una ciudad' })
  .superRefine((l, ctx) => {
    if (l.codigo) {
      if (!ciudadPorCodigo(l.codigo)) ctx.addIssue({ code: 'custom', message: 'Elija una ciudad de la lista' });
      return;
    }
    if (!l.nombre || l.nombre.length < 2) {
      ctx.addIssue({ code: 'custom', message: 'Elija una ciudad de la lista o escriba su nombre', path: ['nombre'] });
    }
    if (!esPaisValido(l.pais)) ctx.addIssue({ code: 'custom', message: 'Elija el país', path: ['pais'] });
  })
  .transform((l) => {
    const ciudad = l.codigo ? ciudadPorCodigo(l.codigo) : null;
    return ciudad
      ? { codigo: ciudad.codigo, nombre: ciudad.nombre, pais: ciudad.pais }
      : { codigo: null, nombre: l.nombre, pais: l.pais };
  });

const tramo = z
  .object({
    origen: lugar,
    destino: lugar,
    fecha: z.coerce.date({ message: 'Indique la fecha del vuelo' }),
  })
  .superRefine((t, ctx) => {
    if (mismoLugar(t.origen, t.destino)) {
      ctx.addIssue({ code: 'custom', message: 'El destino tiene que ser distinto del origen', path: ['destino'] });
    }
    if (t.fecha < hoy()) {
      ctx.addIssue({ code: 'custom', message: 'La fecha no puede ser anterior a hoy', path: ['fecha'] });
    } else if (t.fecha - hoy() > DIAS_MAXIMOS_ANTICIPACION * DIA) {
      ctx.addIssue({ code: 'custom', message: 'La fecha no puede ser a más de dos años', path: ['fecha'] });
    }
  });

const MENSAJES_CANTIDAD = {
  SOLO_IDA: 'Un viaje solo de ida tiene un tramo',
  IDA_VUELTA: 'Un viaje de ida y vuelta tiene dos tramos',
  VARIOS_DESTINOS: 'Indique al menos dos tramos',
};

// Cuántos niños o bebés viajan (si no se indica, ninguno)
const cantidadPasajeros = (quienes) => z
  .number({ message: `Indique la cantidad de ${quienes}` })
  .int({ message: `Indique la cantidad de ${quienes}` })
  .min(0, { message: `Indique la cantidad de ${quienes}` })
  .max(MAX_PASAJEROS - 1, { message: `Se admiten hasta ${MAX_PASAJEROS} pasajeros por pedido` })
  .default(0);

const cantidadValida = {
  SOLO_IDA: (n) => n === 1,
  IDA_VUELTA: (n) => n === 2,
  VARIOS_DESTINOS: (n) => n >= 2,
};

export const esquemaAltaAereo = z
  .object({
    ...camposCliente,
    // Los pasajeros, por las categorías con las que tarifan las aerolíneas (sin edades):
    // adultos (12 años o más), niños (de 2 a 11) y bebés (menores de 2, viajan en brazos)
    cantidadAdultos: z.number({ message: 'Indique la cantidad de adultos' }).int()
      .min(1, { message: 'Debe viajar al menos un adulto' })
      .max(MAX_PASAJEROS, { message: `Se admiten hasta ${MAX_PASAJEROS} pasajeros por pedido` }),
    cantidadNinos: cantidadPasajeros('niños'),
    cantidadBebes: cantidadPasajeros('bebés'),

    modalidad: z.enum(MODALIDADES, { message: 'Elija el tipo de viaje' }),
    tramos: z.array(tramo)
      .min(1, { message: 'Indique el vuelo que necesita' })
      .max(MAX_TRAMOS, { message: `Se admiten hasta ${MAX_TRAMOS} tramos` }),
    flexibilidadFechas: opcion(FLEXIBILIDADES),

    // Cómo quiere viajar: todo opcional ("me da igual")
    clase: opcion(CLASES),
    equipaje: opcion(EQUIPAJES),
    escalas: opcion(ESCALAS),
    horario: opcion(HORARIOS),
    aerolineaPreferida: z.string().trim()
      .max(100, { message: 'La aerolínea no puede superar los 100 caracteres' })
      .optional(),
    presupuestoMax: z.number({ message: 'El presupuesto no es válido' })
      .positive({ message: 'El presupuesto debe ser mayor a cero' })
      .max(MONTO_MAXIMO, { message: 'El presupuesto supera el máximo admitido' })
      .nullable()
      .optional(),

    // Documentación: solo se pregunta cuando corresponde (ver abajo)
    pasaporteVigente: z.boolean().nullable().optional(),
    visaEeuuVigente: z.boolean().nullable().optional(),
    serviciosAdicionales: listaSinRepetidos(SERVICIOS_ADICIONALES, 'El servicio elegido no es válido'),

    comentarios,
    consentimientoDatos,
  })
  .superRefine((p, ctx) => {
    const problema = (path, message) => ctx.addIssue({ code: 'custom', message, path });

    if (p.cantidadAdultos + p.cantidadNinos + p.cantidadBebes > MAX_PASAJEROS) {
      problema(['pasajeros'], `Se admiten hasta ${MAX_PASAJEROS} pasajeros por pedido`);
    }
    // Un bebé viaja en brazos de un adulto
    if (p.cantidadBebes > p.cantidadAdultos) {
      problema(['cantidadBebes'], 'Cada bebé viaja en brazos de un adulto: no puede haber más bebés que adultos');
    }

    const { tramos } = p;
    if (!cantidadValida[p.modalidad](tramos.length)) {
      problema(['tramos'], MENSAJES_CANTIDAD[p.modalidad]);
      return;
    }
    if (p.modalidad === 'IDA_VUELTA'
      && !(mismoLugar(tramos[1].origen, tramos[0].destino) && mismoLugar(tramos[1].destino, tramos[0].origen))) {
      problema(['tramos', 1], 'La vuelta tiene que ser del destino al origen de la ida');
    }
    // Los tramos van en orden (el mismo día vale: por ejemplo, dos vuelos con conexión propia)
    for (let i = 1; i < tramos.length; i++) {
      if (tramos[i].fecha < tramos[i - 1].fecha) {
        problema(['tramos', i, 'fecha'], p.modalidad === 'IDA_VUELTA'
          ? 'La vuelta no puede ser antes que la ida'
          : 'Este tramo no puede salir antes que el anterior');
      }
    }

    // El pasaporte se pregunta en los viajes internacionales y la visa, si el viaje pasa por EE.UU.
    const internacional = !esNacional(tramos);
    const eeuu = pasaPorEEUU(tramos);
    if (!internacional && p.pasaporteVigente != null) {
      problema(['pasaporteVigente'], 'El pasaporte se indica solo en viajes internacionales');
    }
    if (!eeuu && p.visaEeuuVigente != null) {
      problema(['visaEeuuVigente'], 'La visa de EE.UU. se indica solo si el viaje pasa por Estados Unidos');
    }
    if (!eeuu && p.serviciosAdicionales.includes('VISA_EEUU')) {
      problema(['serviciosAdicionales'], 'El trámite de visa de EE.UU. corresponde solo si el viaje pasa por Estados Unidos');
    }
  });

// ---------- Cotización del agente ----------

// Fecha y hora local del aeropuerto, como la da un campo datetime-local ("2027-03-10T06:15").
// Se guarda sin zona horaria: se toma como UTC y se muestra en UTC, así nunca se corre la hora
const comoUTC = (v) => new Date(`${v.slice(0, 16)}:00Z`);
const fechaHoraLocal = z
  .string({ message: 'Indique la fecha y la hora' })
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, { message: 'Indique la fecha y la hora' })
  // Un día que no existe (31 de febrero) JavaScript lo pasaría al mes siguiente: se rechaza
  .refine((v) => {
    const d = comoUTC(v);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 16) === v.slice(0, 16);
  }, { message: 'La fecha no es válida' })
  .transform(comoUTC);

const textoObligatorio = (max, mensaje) =>
  z.string({ message: mensaje }).trim().min(1, { message: mensaje })
    .max(max, { message: `No puede superar los ${max} caracteres` });

// Un vuelo de la opción. tramo: a qué tramo del pedido corresponde (1, 2, 3…)
const segmento = z
  .object({
    tramo: z.number({ message: 'Tramo inválido' }).int().min(1).max(MAX_TRAMOS),
    aerolinea: textoObligatorio(60, 'Indique la aerolínea'),
    numeroVuelo: textoObligatorio(10, 'Indique el número de vuelo').transform((n) => n.toUpperCase()),
    origen: textoObligatorio(100, 'Indique de dónde sale'),
    destino: textoObligatorio(100, 'Indique a dónde llega'),
    salida: fechaHoraLocal,
    llegada: fechaHoraLocal,
  })
  .superRefine((s, ctx) => {
    if (normalizar(s.origen) === normalizar(s.destino)) {
      ctx.addIssue({ code: 'custom', message: 'El vuelo tiene que llegar a otra ciudad', path: ['destino'] });
    }
    // Las horas son locales: con husos horarios distintos, la llegada puede "ser antes" de la salida
    // (por ejemplo, cruzando el Pacífico). Más de un día antes o de dos después es un error de carga
    const horas = (s.llegada - s.salida) / 3600000;
    if (horas < -24 || horas > 48) {
      ctx.addIssue({ code: 'custom', message: 'Revise la llegada: no coincide con la salida', path: ['llegada'] });
    }
  });

const monto = (mensaje) => z.number({ message: mensaje })
  .positive({ message: 'El monto debe ser mayor a cero' })
  .max(MONTO_MAXIMO, { message: 'El monto supera el máximo admitido' });

export const esquemaCotizacion = z
  .object({
    etiqueta: z.string().trim().max(40, { message: 'La etiqueta no puede superar los 40 caracteres' }).optional(),
    equipaje: z.enum(EQUIPAJES, { message: 'Indique el equipaje que incluye la tarifa' }),
    precio: monto('Ingrese el precio para el cliente'),   // total, con impuestos, para todos los pasajeros
    costoNeto: monto('El costo no es válido').nullable().optional(), // lo que paga la agencia (interno)
    validaHasta: z.coerce.date({ message: 'Indique hasta cuándo vale la tarifa' }),
    comentarios: z.string().trim().max(500, { message: 'Los comentarios no pueden superar los 500 caracteres' }).optional(),
    notaInterna: z.string().trim().max(500, { message: 'La nota no puede superar los 500 caracteres' }).optional(),
    segmentos: z.array(segmento)
      .min(1, { message: 'Cargue al menos un vuelo' })
      .max(MAX_TRAMOS * MAX_VUELOS_POR_TRAMO),
  })
  .superRefine((c, ctx) => {
    const ahora = Date.now();
    if (c.validaHasta <= ahora) {
      ctx.addIssue({ code: 'custom', message: 'La validez tiene que ser una fecha futura', path: ['validaHasta'] });
    } else if (c.validaHasta - ahora > DIAS_MAXIMOS_VALIDEZ * DIA) {
      ctx.addIssue({ code: 'custom', message: `Como máximo ${DIAS_MAXIMOS_VALIDEZ} días: las tarifas aéreas cambian seguido`, path: ['validaHasta'] });
    }

    // Dentro de cada tramo, los vuelos van en el orden en que se cargaron. Después de una escala,
    // el vuelo sale del mismo lugar al que llegó el anterior (mismo aeropuerto, misma hora local)
    // y después de que llegó
    const anteriorDelTramo = new Map();
    const vuelosPorTramo = new Map();
    c.segmentos.forEach((s, i) => {
      vuelosPorTramo.set(s.tramo, (vuelosPorTramo.get(s.tramo) ?? 0) + 1);
      if (vuelosPorTramo.get(s.tramo) > MAX_VUELOS_POR_TRAMO) {
        ctx.addIssue({ code: 'custom', message: `Se admiten hasta ${MAX_VUELOS_POR_TRAMO - 1} escalas por tramo`, path: ['segmentos', i] });
      }
      const anterior = anteriorDelTramo.get(s.tramo);
      if (anterior) {
        if (normalizar(anterior.destino) !== normalizar(s.origen)) {
          ctx.addIssue({ code: 'custom', message: 'Después de una escala, el vuelo sale de donde llegó el anterior', path: ['segmentos', i, 'origen'] });
        }
        if (s.salida < anterior.llegada) {
          ctx.addIssue({ code: 'custom', message: 'El vuelo tiene que salir después de que llega el anterior', path: ['segmentos', i, 'salida'] });
        }
      }
      anteriorDelTramo.set(s.tramo, s);
    });
  });
