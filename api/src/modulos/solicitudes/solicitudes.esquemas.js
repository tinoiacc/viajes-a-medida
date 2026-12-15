import { z } from 'zod';
import { MONTO_MAXIMO } from '../../lib/formato.js';
import { PAISES } from '../catalogo/paises.js';

// Hoy a medianoche UTC: así llegan las fechas del navegador ("2027-01-10")
export const hoy = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};

// Un destino del viaje: uno de la lista o, si no está, "otro destino": la ciudad o el lugar que escribe
// el cliente, con su país. El agente se lo asigna después, antes de armar las opciones.
// Si llega un destino de la lista, la ciudad y el país no se usan
const tramo = z
  .object({
    idDestino: z.number({ message: 'Seleccione un destino' }).int().positive().optional(),
    pais: z.enum(PAISES, { message: 'Seleccione un país de la lista' }).optional(),
    ciudad: z.string({ message: 'Indique la ciudad o el lugar' }).trim()
      .min(2, { message: 'Indique la ciudad o el lugar' })
      .max(100, { message: 'La ciudad no puede superar los 100 caracteres' })
      .optional(),
    fechaDesde: z.coerce.date({ message: 'La fecha de partida no es válida' }),
    fechaHasta: z.coerce.date({ message: 'La fecha de regreso no es válida' }),
  })
  // Sin destino de la lista, va la ciudad (si llegó vacía, el error queda marcado en la ciudad)
  .refine((t) => t.idDestino || t.ciudad !== undefined, { message: 'Seleccione un destino', path: ['idDestino'] })
  .refine((t) => t.idDestino || t.pais, { message: 'Seleccione un país de la lista', path: ['pais'] })
  // HU-01, criterio 2
  .refine((t) => t.fechaHasta > t.fechaDesde, {
    message: 'La fecha de regreso debe ser posterior a la de partida',
    path: ['fechaHasta'],
  })
  .refine((t) => t.fechaDesde >= hoy(), {
    message: 'La fecha de partida no puede ser anterior a hoy',
    path: ['fechaDesde'],
  });

const prioridad = z.number().int().min(1).max(5).default(3); // HU-02, criterio 2

// Una opción de una lista cerrada, o vacía si el cliente no eligió ninguna
export const opcion = (valores) =>
  z.union([z.enum(valores), z.literal('')], { message: 'La opción elegida no es válida' }).optional();

// Varias opciones de una lista cerrada: si una llega repetida, se guarda una sola vez
export const listaSinRepetidos = (valores, mensaje) =>
  z.array(z.enum(valores, { message: mensaje }))
    .max(valores.length)
    .default([])
    .transform((lista) => [...new Set(lista)]);

export const edadMenor = z.number({ message: 'Indique la edad en años' })
  .int({ message: 'Indique la edad en años' })
  .min(0, { message: 'La edad debe ser de 0 a 17 años' })
  .max(17, { message: 'La edad debe ser de 0 a 17 años' });

export const FLEXIBILIDADES = ['EXACTAS', 'POCOS_DIAS', 'FLEXIBLES'];

// Los datos del cliente que tienen todas las solicitudes (viaje completo y pedido de aéreo)
export const camposCliente = {
  nombreCliente: z.string({ message: 'Ingrese su nombre' }).trim()
    .min(2, { message: 'Ingrese su nombre' }).max(100),
  apellidoCliente: z.string({ message: 'Ingrese su apellido' }).trim()
    .min(2, { message: 'Ingrese su apellido' }).max(100),
  email: z.string({ message: 'Ingrese su correo' }).trim().toLowerCase()
    .email({ message: 'El correo no es válido' })
    .max(150, { message: 'El correo no puede superar los 150 caracteres' }),
};

// Pedidos especiales del cliente (hotel con pileta, viaja con un bebé, prefiere salir de Aeroparque...)
export const comentarios = z.string().trim()
  .max(500, { message: 'Los comentarios no pueden superar los 500 caracteres' })
  .optional();

// Ley 25.326 y Decreto 1558/2001: consentimiento (la política de privacidad explica el uso de los datos
// y su almacenamiento fuera del país)
export const consentimientoDatos = z.literal(true, {
  message: 'Debe aceptar la política de privacidad para continuar',
});

// HU-01, criterio 1: todos los campos obligatorios validados
export const esquemaAltaSolicitud = z.object({
  ...camposCliente,
  cantidadAdultos: z.number({ message: 'Indique la cantidad de adultos' }).int()
    .min(1, { message: 'Debe viajar al menos un adulto' }).max(20),
  cantidadMenores: z.number().int().min(0).max(20).default(0),
  presupuestoMax: z.number({ message: 'Ingrese un presupuesto' })
    .positive({ message: 'El presupuesto debe ser mayor a cero' })
    .max(MONTO_MAXIMO, { message: 'El presupuesto supera el máximo admitido' }),
  prioridadPrecioConfort: prioridad,
  prioridadRitmo: prioridad,

  comentarios,

  // Preferencias del viaje: todas opcionales. Las usa el agente para armar la propuesta, no el motor
  edadesMenores: z.array(edadMenor).max(20).default([]),
  ciudadSalida: z.string().trim()
    .max(100, { message: 'La ciudad no puede superar los 100 caracteres' })
    .optional(),
  necesitaAereo: opcion(['SI', 'NO', 'OTRO_TRANSPORTE']),
  flexibilidadFechas: opcion(FLEXIBILIDADES),
  motivoViaje: opcion(['VACACIONES', 'LUNA_DE_MIEL', 'ANIVERSARIO', 'FAMILIA', 'AMIGOS', 'TRABAJO']),
  regimenComidas: opcion(['SOLO_ALOJAMIENTO', 'DESAYUNO', 'MEDIA_PENSION', 'ALL_INCLUSIVE']),
  tiposAlojamiento: listaSinRepetidos(['HOTEL', 'CABANA', 'APART', 'HOSTERIA'], 'El tipo de alojamiento no es válido'),
  movilidadReducida: z.boolean().default(false),
  dietaEspecial: z.boolean().default(false),
  viajaConMascota: z.boolean().default(false),

  consentimientoDatos,
  destinos: z.array(tramo)
    .min(1, { message: 'Indique al menos un destino' })
    .max(5, { message: 'Se admiten hasta 5 destinos' }),
}).superRefine((s, ctx) => {
  // Las edades son opcionales: puede haber menos que menores, pero nunca más
  if (s.edadesMenores.length > s.cantidadMenores) {
    ctx.addIssue({
      code: 'custom',
      message: 'Hay más edades que menores',
      path: ['edadesMenores'],
    });
  }

  // Un viaje con varios destinos va en orden: cada uno empieza cuando termina el anterior o después
  for (let i = 1; i < s.destinos.length; i++) {
    if (s.destinos[i].fechaDesde < s.destinos[i - 1].fechaHasta) {
      ctx.addIssue({
        code: 'custom',
        message: 'Este destino tiene que empezar cuando termina el anterior o después',
        path: ['destinos', i, 'fechaDesde'],
      });
    }
  }
});
