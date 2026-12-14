import { prisma } from '../../lib/prisma.js';
import { normalizar, aNumero } from '../../lib/formato.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { ESTADOS, ETIQUETAS } from '../estados/maquinaEstados.js';
import { conLimite } from './limitador.js';
import { TIPOS, ETIQUETAS_TIPO } from '../solicitudes/tipos.js';
import { nombreDestinoPedido } from '../solicitudes/destinoPedido.js';
import {
  INCLUIR_PEDIDO_AEREO, INCLUIR_COTIZACION, vistaPedidoAereo, vistaOpcionAereo,
} from '../aereo/aereo.vista.js';

const MAX_INTENTOS_POR_CODIGO = 3;  // HU-04, criterio 3
const MAX_INTENTOS_POR_IP = 10;     // frena a quien prueba muchos códigos distintos

const MENSAJES = {
  VIAJE_COMPLETO: {
    RECIBIDA: 'Recibimos tu solicitud. Un agente va a empezar a armar tu viaje.',
    EN_ARMADO: 'Un agente está armando las opciones de tu viaje.',
    DESESTIMADA: 'Tu solicitud fue desestimada. Contactate con la agencia para más información.',
  },
  SOLO_AEREO: {
    RECIBIDA: 'Recibimos tu pedido de aéreo. Un agente va a buscar las mejores opciones de vuelo.',
    EN_ARMADO: 'Un agente está cotizando tu aéreo.',
    DESESTIMADA: 'Tu pedido fue desestimado. Contactate con la agencia para más información.',
  },
};

// HU-04: acceso con código y apellido
export async function consultarSolicitud({ codigo, apellido }, ip) {
  let s;
  const coincide = await conLimite([
    { clave: `codigo:${codigo}`, maximo: MAX_INTENTOS_POR_CODIGO, reiniciaAlAcertar: true },
    { clave: `ip:${ip}`, maximo: MAX_INTENTOS_POR_IP },
  ], async () => {
    s = await prisma.solicitud.findUnique({
      where: { codigoSeguimiento: codigo },
      include: {
        destinos: { include: { destino: true }, orderBy: { fechaDesde: 'asc' } },
        ...INCLUIR_PEDIDO_AEREO,
        opciones: {
          where: { descartada: false }, // HU-14 crit. 2: el cliente no ve las descartadas
          orderBy: { orden: 'asc' },
          include: { servicios: { orderBy: { id: 'asc' }, include: { servicio: true } }, ...INCLUIR_COTIZACION },
        },
      },
    });
    return Boolean(s) && normalizar(s.apellidoCliente) === normalizar(apellido);
  });

  // Mismo mensaje si el código no existe o si el apellido no coincide (HU-04, crit. 2)
  if (!coincide) throw new ErrorHttp(401, 'El código y el apellido no coinciden con ninguna solicitud');
  return vistaCliente(s);
}

// Lo que ve el cliente: nunca costos netos, márgenes ni parámetros (Tabla 26)
function vistaCliente(s) {
  const propuestaVisible = s.estado === ESTADOS.PROPUESTA_ENVIADA; // HU-05, crit. 2

  return {
    codigoSeguimiento: s.codigoSeguimiento,
    tipo: s.tipo,
    tipoEtiqueta: ETIQUETAS_TIPO[s.tipo],
    nombreCliente: s.nombreCliente,
    apellidoCliente: s.apellidoCliente,
    comentarios: s.comentarios,
    estado: s.estado,
    estadoEtiqueta: ETIQUETAS[s.estado],
    fechaUltimoCambio: s.fechaUltimoCambio, // HU-06, crit. 1
    fechaIngreso: s.fechaIngreso,
    cantidadAdultos: s.cantidadAdultos,
    cantidadMenores: s.cantidadMenores,
    presupuestoMax: aNumero(s.presupuestoMax),
    destinos: s.destinos.map((d) => ({
      destino: nombreDestinoPedido(d),
      fechaDesde: d.fechaDesde,
      fechaHasta: d.fechaHasta,
    })),
    // Pedí tu aéreo: los tramos y lo que pidió el cliente (null en un viaje completo)
    aereo: s.tipo === TIPOS.SOLO_AEREO ? vistaPedidoAereo(s) : null,
    mensaje: propuestaVisible ? null : MENSAJES[s.tipo][s.estado],
    // HU-05, criterios 1 y 3: las opciones con su precio y su detalle
    opciones: propuestaVisible
      ? s.opciones.map((o) => (o.cotizacionAereo ? vistaOpcionAereo(o) : vistaOpcionArmada(o)))
      : [],
  };
}

// Un hotel que cambia de temporada a mitad de la estadía está en dos líneas seguidas (una por tarifa):
// el cliente lo ve como una sola estadía
function unirEstadias(lineas) {
  const unidas = [];
  for (const l of lineas) {
    const anterior = unidas.at(-1);
    if (l.servicio.tipo === 'Alojamiento' && anterior?.idServicio === l.idServicio
        && anterior.fechaHasta.getTime() === l.fechaDesde.getTime()) {
      unidas[unidas.length - 1] = { ...anterior, fechaHasta: l.fechaHasta, cantidad: anterior.cantidad + l.cantidad };
    } else {
      unidas.push(l);
    }
  }
  return unidas;
}

// Una opción de viaje completo: su precio y sus servicios
function vistaOpcionArmada(o) {
  return {
    orden: o.orden,
    precioFinal: aNumero(o.precioFinal),
    moneda: o.moneda,
    incluyeAereo: aNumero(o.importeAereo) > 0, // HU-13, crit. 2
    servicios: unirEstadias(o.servicios).map((os) => ({
      tipo: os.servicio.tipo,
      nombre: os.servicio.nombre,
      categoria: os.servicio.categoria,
      fechaDesde: os.fechaDesde,
      fechaHasta: os.fechaHasta,
      cantidad: os.cantidad,
    })),
  };
}
