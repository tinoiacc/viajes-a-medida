import { z } from 'zod';
import { ESTADOS } from '../estados/maquinaEstados.js';
import { TIPOS } from '../solicitudes/tipos.js';

const listaEstados = Object.keys(ESTADOS);

// HU-10, criterio 2: filtro opcional por estado; y por tipo (viaje completo o solo aéreo)
export const filtroSolicitudes = z.object({
  estado: z.enum(listaEstados, { message: 'Estado desconocido' }).optional(),
  tipo: z.enum(Object.keys(TIPOS), { message: 'Tipo desconocido' }).optional(),
});

// El :id de la URL llega como texto; se convierte a número
export const parametroId = z.object({
  id: z.coerce.number().int().positive({ message: 'Identificador inválido' }),
});

export const esquemaCambioEstado = z.object({
  estado: z.enum(listaEstados, { message: 'Estado desconocido' }),
});

// "Otro destino": el destino pedido (:idTramo) y el del catálogo que le asigna el agente
export const parametrosTramo = parametroId.extend({
  idTramo: z.coerce.number().int().positive({ message: 'Identificador inválido' }),
});

export const esquemaAsignacionDestino = z.object({
  idDestino: z.number({ message: 'Seleccione un destino' }).int().positive(),
});
