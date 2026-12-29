import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { generarCodigo } from './codigo.js';
import { enviarCodigoSeguimiento, detalleDelPedido, INCLUIR_DETALLE } from '../notificaciones/correo.js';
import { TIPOS } from './tipos.js';

// Los datos del cliente que tienen todas las solicitudes (viaje completo y pedido de aéreo)
export const datosDelCliente = (datos) => ({
  nombreCliente: datos.nombreCliente,
  apellidoCliente: datos.apellidoCliente,
  email: datos.email,
  comentarios: datos.comentarios || null,
  cantidadAdultos: datos.cantidadAdultos,
  cantidadMenores: datos.cantidadMenores,
  edadesMenores: datos.edadesMenores,
});

// Lo común a todas las solicitudes: el código de seguimiento, el alta en estado RECIBIDA (con lo
// propio de cada tipo, en la misma operación) y el correo con el código
export async function registrarSolicitud(datos) {
  // HU-03, criterio 1: código único y no secuencial
  let codigo;
  do {
    codigo = generarCodigo();
  } while (await prisma.solicitud.findUnique({ where: { codigoSeguimiento: codigo } }));

  // HU-01, criterio 3: se registra en estado RECIBIDA
  const solicitud = await prisma.solicitud.create({
    data: { ...datos, codigoSeguimiento: codigo, estado: 'RECIBIDA' },
    include: INCLUIR_DETALLE,
  });

  // El correo lleva el código y un resumen de lo que pidió, para que lo confirme. No se espera a que
  // salga: el cliente ya ve el código en pantalla
  enviarCodigoSeguimiento({
    email: solicitud.email,
    nombre: solicitud.nombreCliente,
    codigo,
    tipo: solicitud.tipo,
    detalle: detalleDelPedido(solicitud),
  });

  return {
    codigoSeguimiento: solicitud.codigoSeguimiento,
    estado: solicitud.estado,
    fechaIngreso: solicitud.fechaIngreso,
  };
}

// HU-01: solicitud de un viaje completo (asistente de 4 pasos)
export async function crearSolicitud(datos) {
  // Verifica que los destinos elegidos de la lista existan
  const ids = [...new Set(datos.destinos.filter((d) => d.idDestino).map((d) => d.idDestino))];
  const existentes = await prisma.destino.count({ where: { id: { in: ids } } });
  if (existentes !== ids.length) {
    throw new ErrorHttp(400, 'Alguno de los destinos seleccionados no existe');
  }

  return registrarSolicitud({
    tipo: TIPOS.VIAJE_COMPLETO,
    ...datosDelCliente(datos),
    presupuestoMax: datos.presupuestoMax,
    prioridadPrecioConfort: datos.prioridadPrecioConfort,
    prioridadRitmo: datos.prioridadRitmo,
    // Preferencias (opcionales): lo que no eligió se guarda vacío
    ciudadSalida: datos.ciudadSalida || null,
    necesitaAereo: datos.necesitaAereo || null,
    flexibilidadFechas: datos.flexibilidadFechas || null,
    motivoViaje: datos.motivoViaje || null,
    regimenComidas: datos.regimenComidas || null,
    tiposAlojamiento: datos.tiposAlojamiento,
    movilidadReducida: datos.movilidadReducida,
    dietaEspecial: datos.dietaEspecial,
    viajaConMascota: datos.viajaConMascota,
    destinos: {
      create: datos.destinos.map((d) => ({
        // Un destino de la lista, u "otro destino" con lo que escribió el cliente
        ...(d.idDestino ? { idDestino: d.idDestino } : { ciudad: d.ciudad, pais: d.pais }),
        fechaDesde: d.fechaDesde,
        fechaHasta: d.fechaHasta,
      })),
    },
  });
}
