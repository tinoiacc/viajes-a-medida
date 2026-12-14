import { z } from 'zod';
import { MONTO_MAXIMO } from '../../lib/formato.js';
import { PAISES, paisDeLaLista } from './paises.js';

export const TIPOS_SERVICIO = ['Alojamiento', 'Traslado', 'Excursion', 'Adicional'];
export const MONEDAS = ['USD', 'ARS'];

// Campos comunes a todo servicio, venga de la carga manual o de un CSV
const camposServicio = {
  tipo: z.enum(TIPOS_SERVICIO, { message: 'tipo de servicio desconocido' }),
  nombre: z.string({ message: 'falta el nombre del servicio' }).trim()
    .min(2, { message: 'falta el nombre del servicio' })
    .max(150, { message: 'el nombre no puede superar los 150 caracteres' }),
  // Estrellas del alojamiento: del 1 al 5 (o vacía)
  categoria: z.string().trim()
    .regex(/^[1-5]$/, { message: 'la categoría tiene que ser un número del 1 al 5' })
    .nullable().optional(),
  montoNeto: z.number({ message: 'la tarifa no es un número válido' })
    .positive({ message: 'la tarifa debe ser mayor a cero' })
    .max(MONTO_MAXIMO, { message: 'la tarifa supera el máximo admitido' }),
  moneda: z.enum(MONEDAS, { message: 'moneda no soportada' }),
  baseOcupacion: z.number({ message: 'base de ocupación inválida' })
    .int({ message: 'base de ocupación inválida' })
    .min(1, { message: 'base de ocupación inválida' })
    .max(4, { message: 'base de ocupación inválida' }),
  vigenciaDesde: z.coerce.date({ message: 'fecha de inicio de vigencia inválida' }),
  vigenciaHasta: z.coerce.date({ message: 'fecha de fin de vigencia inválida' }),
};

const vigenciaValida = (f) => f.vigenciaHasta >= f.vigenciaDesde;
const mensajeVigencia = {
  message: 'el fin de vigencia es anterior al inicio',
  path: ['vigenciaHasta'],
};

// Una fila del CSV ya transformada (el destino viene por nombre)
export const filaComun = z
  .object({
    ...camposServicio,
    destino: z.string({ message: 'falta el destino' }).min(1, { message: 'falta el destino' })
      .max(100, { message: 'el destino no puede superar los 100 caracteres' }),
    provincia: z.string().max(100, { message: 'la provincia no puede superar los 100 caracteres' }).nullish(),
    // Si viene, tiene que ser un país de la lista; se guarda como está escrito ahí ("mexico" → "México")
    pais: z.string().nullish()
      .refine((p) => !p || paisDeLaLista(p), { message: 'el país no está en la lista de países' })
      .transform((p) => (p ? paisDeLaLista(p) : p)),
  })
  .refine(vigenciaValida, mensajeVigencia);

// HU-08, criterio 1: un servicio cargado a mano desde el formulario
export const esquemaCargaManual = z
  .object({
    ...camposServicio,
    idProveedor: z.number({ message: 'Seleccione un proveedor' }).int().positive(),
    idDestino: z.number({ message: 'Seleccione un destino' }).int().positive(),
  })
  .refine(vigenciaValida, mensajeVigencia);

// Alta de un proveedor desde la carga manual o la importación
export const esquemaProveedor = z.object({
  nombre: z.string({ message: 'Ingrese el nombre del proveedor' }).trim()
    .min(2, { message: 'Ingrese el nombre del proveedor' })
    .max(100, { message: 'El nombre no puede superar los 100 caracteres' }),
  monedaOperacion: z.enum(MONEDAS, { message: 'Moneda no soportada' }),
});

// Alta de un destino desde la carga manual
const textoDestino = (campo) => z.string({ message: `Ingrese ${campo}` }).trim()
  .min(2, { message: `Ingrese ${campo}` })
  .max(100, { message: 'No puede superar los 100 caracteres' });

export const esquemaDestino = z.object({
  nombre: textoDestino('el nombre del destino'),
  provincia: textoDestino('la provincia'),
  pais: z.enum(PAISES, { message: 'Seleccione un país de la lista' }),
});

// Importación de un archivo con la plantilla estándar
export const esquemaImportacion = z.object({
  idProveedor: z.number({ message: 'Seleccione un proveedor' }).int().positive(),
  contenido: z.string({ message: 'Falta el contenido del archivo' })
    .min(1, { message: 'El archivo está vacío' }),
});

// ---------- HU-09: mantenimiento del catálogo ----------

export const parametroId = z.object({
  id: z.coerce.number().int().positive({ message: 'Identificador inválido' }),
});

// Filtros del listado de mantenimiento (los dos son opcionales)
export const filtroMantenimiento = z.object({
  idProveedor: z.coerce.number().int().positive().optional(),
  idDestino: z.coerce.number().int().positive().optional(),
});

// Criterio 1: edición de la tarifa y de su vigencia (mismas reglas que en la carga)
export const esquemaEdicionTarifa = z
  .object({
    montoNeto: camposServicio.montoNeto,
    vigenciaDesde: camposServicio.vigenciaDesde,
    vigenciaHasta: camposServicio.vigenciaHasta,
  })
  .refine(vigenciaValida, mensajeVigencia);

// Criterio 3: dar de baja un servicio (activo: false) o reactivarlo (activo: true)
export const esquemaEstadoServicio = z.object({
  activo: z.boolean({ message: 'Indique si el servicio queda activo' }),
});
