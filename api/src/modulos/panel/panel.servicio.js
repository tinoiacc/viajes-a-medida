import { prisma } from '../../lib/prisma.js';
import { aNumero } from '../../lib/formato.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { ESTADOS, ETIQUETAS, estadosPosibles, verificarTransicion } from '../estados/maquinaEstados.js';
import { redondear } from '../precios/motorPrecios.js';
import { enviarAvisoPropuesta, enviarAvisoDesestimada } from '../notificaciones/correo.js';
import { conSolicitudBloqueada } from '../estados/bloqueo.js';
import { TIPOS, ETIQUETAS_TIPO } from '../solicitudes/tipos.js';
import { nombreDestinoPedido } from '../solicitudes/destinoPedido.js';
import { pesoConfort } from '../ensamblaje/motorEnsamblaje.js';
import {
  INCLUIR_PEDIDO_AEREO, INCLUIR_COTIZACION, recorrido, vistaPedidoAereo, vistaOpcionAereo,
} from '../aereo/aereo.vista.js';

// HU-10, criterios 1 y 2: listado de solicitudes, con filtro por estado y por tipo
export async function listarSolicitudes({ estado, tipo }) {
  const solicitudes = await prisma.solicitud.findMany({
    where: { ...(estado ? { estado } : {}), ...(tipo ? { tipo } : {}) },
    orderBy: { fechaIngreso: 'asc' }, // las más antiguas primero: el orden para atenderlas
    include: {
      destinos: { include: { destino: true }, orderBy: { fechaDesde: 'asc' } },
      tramosAereos: { orderBy: { orden: 'asc' } },
    },
  });

  return solicitudes.map((s) => ({
    id: s.id,
    codigoSeguimiento: s.codigoSeguimiento,
    tipo: s.tipo,
    tipoEtiqueta: ETIQUETAS_TIPO[s.tipo],
    cliente: `${s.nombreCliente} ${s.apellidoCliente}`,
    fechaIngreso: s.fechaIngreso,
    estado: s.estado,
    estadoEtiqueta: ETIQUETAS[s.estado],
    // Viaje completo: sus destinos. Pedido de aéreo: el recorrido (Córdoba → Miami → Córdoba)
    destinos: s.tipo === TIPOS.SOLO_AEREO
      ? recorrido(s.tramosAereos)
      : s.destinos.map(nombreDestinoPedido),
  }));
}

// HU-10 criterio 3, HU-12 criterio 3 y HU-15 criterio 1: el detalle completo
export async function obtenerSolicitud(id) {
  const s = await prisma.solicitud.findUnique({
    where: { id },
    include: {
      usuario: { select: { id: true, nombre: true } },
      destinos: { include: { destino: true }, orderBy: { fechaDesde: 'asc' } },
      ...INCLUIR_PEDIDO_AEREO,
      opciones: {
        orderBy: { orden: 'asc' },
        include: {
          servicios: {
            orderBy: { id: 'asc' },
            include: { servicio: { include: { proveedor: true } }, tarifa: true },
          },
          ...INCLUIR_COTIZACION,
        },
      },
    },
  });
  if (!s) throw new ErrorHttp(404, 'La solicitud no existe');

  return {
    id: s.id,
    codigoSeguimiento: s.codigoSeguimiento,
    tipo: s.tipo,
    tipoEtiqueta: ETIQUETAS_TIPO[s.tipo],
    nombreCliente: s.nombreCliente,
    apellidoCliente: s.apellidoCliente,
    email: s.email,
    comentarios: s.comentarios,
    cantidadAdultos: s.cantidadAdultos,
    cantidadMenores: s.cantidadMenores,
    presupuestoMax: aNumero(s.presupuestoMax),
    prioridadPrecioConfort: s.prioridadPrecioConfort,
    prioridadRitmo: s.prioridadRitmo,
    // Preferencias del cliente: el agente las tiene en cuenta al ajustar las opciones
    edadesMenores: s.edadesMenores,
    ciudadSalida: s.ciudadSalida,
    necesitaAereo: s.necesitaAereo,
    flexibilidadFechas: s.flexibilidadFechas,
    motivoViaje: s.motivoViaje,
    regimenComidas: s.regimenComidas,
    tiposAlojamiento: s.tiposAlojamiento,
    movilidadReducida: s.movilidadReducida,
    dietaEspecial: s.dietaEspecial,
    viajaConMascota: s.viajaConMascota,
    fechaIngreso: s.fechaIngreso,
    fechaUltimoCambio: s.fechaUltimoCambio,
    estado: s.estado,
    estadoEtiqueta: ETIQUETAS[s.estado],
    estadosPosibles: estadosPosibles(s.estado).map((e) => ({ estado: e, etiqueta: ETIQUETAS[e] })),
    agente: s.usuario,
    destinos: s.destinos.map((d) => ({
      id: d.id,
      idDestino: d.idDestino, // null: un "otro destino" que falta asignar
      destino: nombreDestinoPedido(d),
      // "Otro destino": lo que escribió el cliente (null si lo eligió de la lista)
      otroDestino: d.ciudad ? { ciudad: d.ciudad, pais: d.pais } : null,
      fechaDesde: d.fechaDesde,
      fechaHasta: d.fechaHasta,
    })),
    // Pedí tu aéreo: los tramos y lo que pidió el cliente (null en un viaje completo)
    aereo: s.tipo === TIPOS.SOLO_AEREO ? vistaPedidoAereo(s) : null,
    // El agente ve todas las opciones, incluidas las descartadas, con su desglose
    opciones: s.opciones.map((o) => {
      if (o.cotizacionAereo) return vistaOpcionAereo(o, { paraAgente: true });
      const costoNeto = aNumero(o.costoNetoTotal);
      const margen = aNumero(o.margenAplicado);
      const aereo = aNumero(o.importeAereo);
      const precioFinal = aNumero(o.precioFinal);
      return {
        id: o.id,
        origen: o.origen,
        orden: o.orden,
        descartada: o.descartada,
        moneda: o.moneda,
        costoNetoTotal: costoNeto,
        margenAplicado: margen,
        tasasEImpuestos: redondear(precioFinal - costoNeto - margen - aereo), // HU-12, crit. 3
        importeAereo: aereo,
        precioFinal,
        // Por qué el motor la puso en ese lugar: S = (1 − w)·precio + w·confort.
        // null si el agente cambió sus servicios después de armarla
        puntaje: o.puntaje === null ? null : {
          total: aNumero(o.puntaje),
          precio: aNumero(o.puntajePrecio),
          confort: aNumero(o.puntajeConfort),
          pesoConfort: pesoConfort(s.prioridadPrecioConfort),
        },
        servicios: o.servicios.map((os) => ({
          id: os.id,
          idServicio: os.idServicio,
          tipo: os.servicio.tipo,
          nombre: os.servicio.nombre,
          categoria: os.servicio.categoria,
          proveedor: os.servicio.proveedor.nombre,
          fechaDesde: os.fechaDesde,
          fechaHasta: os.fechaHasta,
          cantidad: os.cantidad,
          montoNeto: aNumero(os.tarifa.montoNeto),
          monedaTarifa: os.tarifa.moneda,
        })),
      };
    }),
  };
}

// HU-15, criterios 2 y 3, y HU-14 criterio 3: cambio de estado validado
export async function cambiarEstado(id, estadoNuevo, idAgente) {
  // Verificación y cambio en una transacción, con la solicitud bloqueada: si dos agentes (o dos
  // pestañas) cambian el estado a la vez, el segundo verifica sobre lo que dejó guardado el primero
  const s = await conSolicitudBloqueada(id, async (tx) => {
    const actual = await tx.solicitud.findUnique({
      where: { id },
      include: {
        opciones: {
          where: { descartada: false },
          select: { id: true, cotizacionAereo: { select: { validaHasta: true } } },
        },
      },
    });

    verificarTransicion(actual.estado, estadoNuevo);

    // Condición de la transición: no se envía una propuesta vacía (HU-14, criterio 3)
    if (estadoNuevo === ESTADOS.PROPUESTA_ENVIADA && actual.opciones.length === 0) {
      throw new ErrorHttp(409, 'La propuesta necesita al menos una opción vigente para enviarse');
    }
    // Pedí tu aéreo: no se le manda al cliente un precio que ya venció
    if (estadoNuevo === ESTADOS.PROPUESTA_ENVIADA
      && actual.opciones.some((o) => o.cotizacionAereo && o.cotizacionAereo.validaHasta <= new Date())) {
      throw new ErrorHttp(409, 'Hay opciones de vuelo vencidas: actualizá su precio y su validez, o descartalas, antes de enviar');
    }

    await tx.solicitud.update({
      where: { id },
      data: {
        estado: estadoNuevo,
        fechaUltimoCambio: new Date(),
        // Al tomarla para armar, la solicitud queda asignada al agente (relación "atiende" del DER)
        ...(estadoNuevo === ESTADOS.EN_ARMADO ? { idUsuario: idAgente } : {}),
      },
    });
    return actual;
  });

  // Los correos salen recién con el cambio ya guardado.
  const cliente = { email: s.email, nombre: s.nombreCliente, codigo: s.codigoSeguimiento, tipo: s.tipo };
  // Al validar la propuesta, se avisa al cliente que ya puede ver sus opciones. En el aéreo, el correo
  // dice hasta cuándo valen las tarifas: la validez más próxima de las opciones enviadas
  if (estadoNuevo === ESTADOS.PROPUESTA_ENVIADA) {
    const validez = s.opciones.map((o) => o.cotizacionAereo?.validaHasta).filter(Boolean);
    await enviarAvisoPropuesta({
      ...cliente,
      cantidadOpciones: s.opciones.length,
      validaHasta: validez.length > 0 ? new Date(Math.min(...validez)) : null,
    });
  }
  // Al desestimarla, también se le avisa: si no, el cliente esperaría una propuesta que no va a llegar
  if (estadoNuevo === ESTADOS.DESESTIMADA) await enviarAvisoDesestimada(cliente);

  return obtenerSolicitud(id);
}

// "Otro destino": el agente le asigna al destino que pidió el cliente uno del catálogo (uno que ya existía
// o uno que acaba de crear), así el motor puede armar las opciones. Mientras arma, lo puede cambiar
export async function asignarDestino(idSolicitud, idTramo, idDestino) {
  await conSolicitudBloqueada(idSolicitud, async (tx) => {
    const tramo = await tx.destinoSolicitado.findUnique({
      where: { id: idTramo },
      include: { solicitud: { select: { estado: true } } },
    });
    if (!tramo || tramo.idSolicitud !== idSolicitud) throw new ErrorHttp(404, 'El destino no es de esta solicitud');
    if (tramo.solicitud.estado !== ESTADOS.EN_ARMADO) {
      throw new ErrorHttp(409, 'Para asignar un destino, la solicitud tiene que estar En armado');
    }
    if (!tramo.ciudad) throw new ErrorHttp(409, 'Solo se asignan los destinos que el cliente pidió fuera de la lista');
    if (!(await tx.destino.findUnique({ where: { id: idDestino } }))) throw new ErrorHttp(400, 'El destino no existe');

    await tx.destinoSolicitado.update({ where: { id: idTramo }, data: { idDestino } });
  });
  return obtenerSolicitud(idSolicitud);
}
