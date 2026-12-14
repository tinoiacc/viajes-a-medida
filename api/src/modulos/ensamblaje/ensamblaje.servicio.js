import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { ESTADOS } from '../estados/maquinaEstados.js';
import { obtenerSolicitud } from '../panel/panel.servicio.js';
import { crearOpcion } from '../opciones/opciones.servicio.js';
import { ensamblar, ErrorEnsamblaje } from './motorEnsamblaje.js';
import { conSolicitudBloqueada } from '../estados/bloqueo.js';
import { TIPOS } from '../solicitudes/tipos.js';
import { tiposDeCambio } from '../parametros/tipoCambio.servicio.js';

// Los adicionales no se ensamblan: los agrega el agente al ajustar la propuesta
const TIPOS_ENSAMBLADOS = ['Alojamiento', 'Traslado', 'Excursion'];

// Servicios activos de un destino con sus tarifas que tocan alguna fecha del tramo, la más nueva primero.
// Qué tarifa usa cada uno lo decide el motor (un alojamiento, noche por noche).
// HU-09: los vencidos quedan afuera por la vigencia y los dados de baja, por el campo activo.
// db: la transacción en curso (todas las lecturas van por la misma conexión que tiene el bloqueo)
async function catalogoDelTramo(tramo, db = prisma) {
  const servicios = await db.servicio.findMany({
    where: { idDestino: tramo.idDestino, tipo: { in: TIPOS_ENSAMBLADOS }, activo: true },
    include: {
      tarifas: {
        where: { vigenciaDesde: { lte: tramo.fechaHasta }, vigenciaHasta: { gte: tramo.fechaDesde } },
        orderBy: { id: 'desc' },
      },
    },
  });

  return servicios
    .filter((s) => s.tarifas.length > 0)
    .map((s) => ({
      idServicio: s.id,
      tipo: s.tipo,
      nombre: s.nombre,
      categoria: s.categoria,
      tarifas: s.tarifas,
    }));
}

// HU-11: arma y guarda las opciones de viaje de una solicitud
export async function generarOpciones(idSolicitud) {
  // Todo en una transacción: si otro pedido cambia la solicitud a la vez, espera; si algo falla,
  // las opciones anteriores quedan como estaban
  const { avisos, resumen } = await conSolicitudBloqueada(idSolicitud, async (tx) => {
    const solicitud = await tx.solicitud.findUnique({
      where: { id: idSolicitud },
      include: { destinos: { include: { destino: true }, orderBy: { fechaDesde: 'asc' } } },
    });
    // Pedí tu aéreo: los vuelos no están en el catálogo, el agente carga las opciones a mano
    if (solicitud.tipo !== TIPOS.VIAJE_COMPLETO) {
      throw new ErrorHttp(409, 'Un pedido de aéreo no se arma con el motor: cargá las opciones de vuelo');
    }
    if (solicitud.estado !== ESTADOS.EN_ARMADO) {
      throw new ErrorHttp(409, 'Para armar opciones, la solicitud tiene que estar En armado');
    }
    // "Otro destino": el motor busca los servicios por el destino del catálogo
    if (solicitud.destinos.some((d) => !d.idDestino)) {
      throw new ErrorHttp(409, 'Asigná los destinos que el cliente pidió fuera de la lista antes de armar las opciones');
    }

    // El catálogo vigente de cada destino pedido
    const tramos = [];
    for (const d of solicitud.destinos) {
      tramos.push({
        idDestino: d.idDestino,
        destino: d.destino.nombre,
        fechaDesde: d.fechaDesde,
        fechaHasta: d.fechaHasta,
        servicios: await catalogoDelTramo(d, tx),
      });
    }

    let resultado;
    try {
      resultado = ensamblar({
        tramos,
        pasajeros: solicitud.cantidadAdultos + solicitud.cantidadMenores,
        prioridadPrecioConfort: solicitud.prioridadPrecioConfort,
        prioridadRitmo: solicitud.prioridadRitmo,
        presupuestoMax: Number(solicitud.presupuestoMax),
        parametros: await tx.parametroComercial.findMany(),
        tiposDeCambio: await tiposDeCambio(tx),
      });
    } catch (e) {
      // Los errores del motor (destino sin servicios) se informan al agente con un 409
      if (e instanceof ErrorEnsamblaje) throw new ErrorHttp(409, e.message);
      throw e;
    }

    // Las opciones nuevas reemplazan a las anteriores de la solicitud
    await tx.opcion.deleteMany({ where: { idSolicitud } });
    for (const [i, opcion] of resultado.opciones.entries()) {
      await crearOpcion(idSolicitud, opcion, i + 1, tx);
    }
    return resultado;
  });

  return { ...(await obtenerSolicitud(idSolicitud)), avisos, resumen };
}
