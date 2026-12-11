import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { ESTADOS } from '../estados/maquinaEstados.js';
import { conSolicitudBloqueada } from '../estados/bloqueo.js';
import { TIPOS, ORIGENES_OPCION } from '../solicitudes/tipos.js';
import { registrarSolicitud, datosDelCliente } from '../solicitudes/solicitudes.servicio.js';
import { obtenerSolicitud } from '../panel/panel.servicio.js';
import { redondear } from '../precios/motorPrecios.js';
import { monedaDelViaje } from './ciudades.js';
import { MAX_OPCIONES_AEREO } from './aereo.esquemas.js';

// Pedí tu aéreo: el cliente envía su pedido (público, sin cuenta). Lo común (código, estado, correo)
// lo hace registrarSolicitud, igual que con el viaje completo
export function crearSolicitudAereo(datos) {
  return registrarSolicitud({
    tipo: TIPOS.SOLO_AEREO,
    ...datosDelCliente(datos),
    // En el aéreo no se piden edades: los menores son los niños más los bebés (estos, también en el detalle)
    cantidadMenores: datos.cantidadNinos + datos.cantidadBebes,
    edadesMenores: [],
    presupuestoMax: datos.presupuestoMax ?? null,
    detalleAereo: {
      create: {
        modalidad: datos.modalidad,
        cantidadBebes: datos.cantidadBebes,
        flexibilidadFechas: datos.flexibilidadFechas || null,
        clase: datos.clase || null,
        equipaje: datos.equipaje || null,
        escalas: datos.escalas || null,
        horario: datos.horario || null,
        aerolineaPreferida: datos.aerolineaPreferida || null,
        pasaporteVigente: datos.pasaporteVigente ?? null,
        visaEeuuVigente: datos.visaEeuuVigente ?? null,
        serviciosAdicionales: datos.serviciosAdicionales,
        moneda: monedaDelViaje(datos.tramos),
      },
    },
    tramosAereos: {
      create: datos.tramos.map((t, i) => ({
        orden: i + 1,
        codigoOrigen: t.origen.codigo,
        origen: t.origen.nombre,
        paisOrigen: t.origen.pais,
        codigoDestino: t.destino.codigo,
        destino: t.destino.nombre,
        paisDestino: t.destino.pais,
        fecha: t.fecha,
      })),
    },
  });
}

// La solicitud a la que se le cargan opciones de vuelo, verificada dentro de la transacción
async function solicitudCotizable(tx, idSolicitud) {
  const s = await tx.solicitud.findUnique({
    where: { id: idSolicitud },
    include: { detalleAereo: true, tramosAereos: { select: { orden: true } } },
  });
  if (s.tipo !== TIPOS.SOLO_AEREO) {
    throw new ErrorHttp(409, 'Las opciones de vuelo se cargan solo en un pedido de aéreo');
  }
  if (s.estado !== ESTADOS.EN_ARMADO) {
    throw new ErrorHttp(409, 'Solo se pueden cargar opciones de una solicitud En armado');
  }
  return s;
}

// Cada tramo del pedido tiene que tener al menos un vuelo, y no puede haber vuelos de tramos que no existen
function verificarTramos(segmentos, cantidadTramos) {
  if (segmentos.some((s) => s.tramo > cantidadTramos)) {
    throw new ErrorHttp(400, 'Hay vuelos cargados para un tramo que el pedido no tiene');
  }
  const conVuelo = new Set(segmentos.map((s) => s.tramo));
  for (let t = 1; t <= cantidadTramos; t++) {
    if (!conVuelo.has(t)) throw new ErrorHttp(400, `Falta cargar el vuelo del tramo ${t}`);
  }
}

// Los vuelos ordenados por tramo; dentro de cada tramo, en el orden en que los cargó el agente
function segmentosOrdenados(segmentos) {
  const vistos = new Map();
  return [...segmentos]
    .sort((a, b) => a.tramo - b.tramo) // sort es estable: no cambia el orden dentro del tramo
    .map((s) => {
      const orden = (vistos.get(s.tramo) ?? 0) + 1;
      vistos.set(s.tramo, orden);
      return { ...s, orden };
    });
}

// Precio, costo y ganancia, en las columnas de la opción (las mismas que usa el motor).
// Sin costo cargado, el costo queda en 0 y la ganancia también
const importes = (c) => ({
  precioFinal: c.precio,
  costoNetoTotal: c.costoNeto ?? 0,
  margenAplicado: c.costoNeto ? redondear(c.precio - c.costoNeto) : 0,
});

const datosCotizacion = (c) => ({
  etiqueta: c.etiqueta || null,
  equipaje: c.equipaje,
  validaHasta: c.validaHasta,
  comentarios: c.comentarios || null,
  notaInterna: c.notaInterna || null,
  segmentos: { create: segmentosOrdenados(c.segmentos) },
});

// El agente carga una opción de vuelo que consiguió por sus propios medios
export async function crearCotizacion(idSolicitud, c) {
  await conSolicitudBloqueada(idSolicitud, async (tx) => {
    const s = await solicitudCotizable(tx, idSolicitud);
    verificarTramos(c.segmentos, s.tramosAereos.length);

    const vigentes = await tx.opcion.count({ where: { idSolicitud, descartada: false } });
    if (vigentes >= MAX_OPCIONES_AEREO) {
      throw new ErrorHttp(409, `Se admiten hasta ${MAX_OPCIONES_AEREO} opciones vigentes: descartá alguna para cargar otra`);
    }
    const { _max } = await tx.opcion.aggregate({ where: { idSolicitud }, _max: { orden: true } });

    await tx.opcion.create({
      data: {
        idSolicitud,
        origen: ORIGENES_OPCION.AEREO,
        orden: (_max.orden ?? 0) + 1,
        moneda: s.detalleAereo.moneda, // ARS si el viaje es nacional, USD si no
        ...importes(c),
        cotizacionAereo: { create: datosCotizacion(c) },
      },
    });
  });
  return obtenerSolicitud(idSolicitud);
}

// El agente corrige una opción de vuelo (por ejemplo, el precio cambió o venció la validez)
export async function editarCotizacion(idOpcion, c) {
  const ref = await prisma.opcion.findUnique({ where: { id: idOpcion }, select: { idSolicitud: true } });
  if (!ref) throw new ErrorHttp(404, 'La opción no existe');

  await conSolicitudBloqueada(ref.idSolicitud, async (tx) => {
    const s = await solicitudCotizable(tx, ref.idSolicitud);
    const opcion = await tx.opcion.findUnique({ where: { id: idOpcion }, select: { origen: true } });
    if (opcion.origen !== ORIGENES_OPCION.AEREO) {
      throw new ErrorHttp(409, 'Esta opción no es una cotización de aéreo');
    }
    verificarTramos(c.segmentos, s.tramosAereos.length);

    // Los vuelos se reemplazan todos: es más simple y seguro que comparar uno por uno
    await tx.segmentoAereo.deleteMany({ where: { idOpcion } });
    await tx.opcion.update({
      where: { id: idOpcion },
      data: { ...importes(c), cotizacionAereo: { update: datosCotizacion(c) } },
    });
  });
  return obtenerSolicitud(ref.idSolicitud);
}
