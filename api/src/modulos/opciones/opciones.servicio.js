import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { ESTADOS } from '../estados/maquinaEstados.js';
import { obtenerSolicitud } from '../panel/panel.servicio.js';
import { conSolicitudBloqueada } from '../estados/bloqueo.js';
import { calcularPrecio, calcularCantidad, convertir, noches, redondear, ultimaNoche } from '../precios/motorPrecios.js';
import { ORIGENES_OPCION } from '../solicitudes/tipos.js';
import { MAX_OPCIONES_AEREO } from '../aereo/aereo.esquemas.js';
import { tiposDeCambio } from '../parametros/tipoCambio.servicio.js';

// Solo estos tipos se agregan o se quitan; el alojamiento y el traslado se reemplazan
const AGREGABLES = ['Excursion', 'Adicional'];

const pasajerosDe = (solicitud) => solicitud.cantidadAdultos + solicitud.cantidadMenores;

// Hasta qué fecha tiene que valer la tarifa: a un alojamiento le alcanza con cubrir la última noche
// (se cobra por noche); un traslado o una excursión tiene que cubrir hasta el último día
const hastaParaTarifa = (tipo, hasta) => (tipo === 'Alojamiento' ? ultimaNoche(hasta) : hasta);

// Tarifa del servicio vigente durante todo el período (si hay varias, la última cargada).
// db: la transacción en curso, si la hay
export function tarifaVigente(idServicio, desde, hasta, db = prisma) {
  return db.tarifa.findFirst({
    where: { idServicio, vigenciaDesde: { lte: desde }, vigenciaHasta: { gte: hasta } },
    orderBy: { id: 'desc' },
  });
}

// HU-12: recalcula con el motor de precios y guarda el resultado en la opción.
// db: la transacción en curso, para ver los cambios que todavía no se confirmaron
export async function recalcularOpcion(idOpcion, db = prisma) {
  const [opcion, parametros, cambio] = await Promise.all([
    db.opcion.findUnique({
      where: { id: idOpcion },
      include: { servicios: { include: { servicio: true, tarifa: true } } },
    }),
    db.parametroComercial.findMany(),
    tiposDeCambio(db),
  ]);

  const precio = calcularPrecio({
    servicios: opcion.servicios.map((os) => ({
      tipo: os.servicio.tipo,
      montoNeto: os.tarifa.montoNeto,
      moneda: os.tarifa.moneda,
      cantidad: os.cantidad,
    })),
    parametros,
    tiposDeCambio: cambio,
    importeAereo: opcion.importeAereo,
  });

  await db.opcion.update({
    where: { id: idOpcion },
    data: {
      costoNetoTotal: precio.costoNeto,
      margenAplicado: precio.margen,
      precioFinal: precio.precioFinal,
      moneda: precio.moneda,
    },
  });
  return precio;
}

// Crea una opción con sus servicios y calcula su precio (la usa el motor de ensamblaje).
// Guarda también su puntaje: por qué el motor la puso en ese lugar
export async function crearOpcion(idSolicitud, { items, puntaje, puntajePrecio, puntajeConfort }, orden, db = prisma) {
  const opcion = await db.opcion.create({
    data: {
      idSolicitud,
      origen: 'Armada',
      orden,
      puntaje,
      puntajePrecio,
      puntajeConfort,
      costoNetoTotal: 0,
      margenAplicado: 0,
      precioFinal: 0,
      servicios: { create: items },
    },
  });
  const precio = await recalcularOpcion(opcion.id, db);
  return { id: opcion.id, ...precio };
}

const esDeAereo = (opcion) => opcion.origen === ORIGENES_OPCION.AEREO;

// El puntaje lo calculó el motor para los servicios que eligió: si el agente los cambia,
// deja de corresponderle y se borra
const olvidarPuntaje = (tx, idOpcion) =>
  tx.opcion.update({ where: { id: idOpcion }, data: { puntaje: null, puntajePrecio: null, puntajeConfort: null } });

// Busca la opción y verifica que se pueda modificar.
// Una opción de aéreo no tiene servicios del catálogo: solo se descarta o se recupera desde acá
// (sus vuelos y su precio se corrigen con su cotización, en el módulo aereo)
async function opcionEditable(idOpcion, db = prisma, { permiteAereo = false } = {}) {
  const opcion = await db.opcion.findUnique({
    where: { id: idOpcion },
    include: {
      solicitud: { include: { destinos: true } },
      servicios: { include: { servicio: true } },
    },
  });
  if (!opcion) throw new ErrorHttp(404, 'La opción no existe');
  if (esDeAereo(opcion) && !permiteAereo) {
    throw new ErrorHttp(409, 'Las opciones de vuelo se modifican desde su cotización');
  }
  if (opcion.solicitud.estado !== ESTADOS.EN_ARMADO) {
    throw new ErrorHttp(409, 'Solo se pueden modificar las opciones de una solicitud En armado');
  }
  return opcion;
}

// Modifica una opción con la solicitud bloqueada (ver conSolicitudBloqueada): el estado se verifica
// y el cambio se guarda en la misma transacción, y al final se recalcula el precio.
// El precio de una opción de aéreo lo carga el agente: el motor no lo recalcula (lo dejaría en 0)
async function editarOpcion(idOpcion, cambio, opciones) {
  const ref = await prisma.opcion.findUnique({ where: { id: idOpcion }, select: { idSolicitud: true } });
  if (!ref) throw new ErrorHttp(404, 'La opción no existe');

  await conSolicitudBloqueada(ref.idSolicitud, async (tx) => {
    const opcion = await opcionEditable(idOpcion, tx, opciones);
    await cambio(tx, opcion);
    if (!esDeAereo(opcion)) await recalcularOpcion(idOpcion, tx);
  });
  return obtenerSolicitud(ref.idSolicitud);
}

function lineaDe(opcion, idLinea) {
  const linea = opcion.servicios.find((os) => os.id === idLinea);
  if (!linea) throw new ErrorHttp(404, 'El servicio no pertenece a esta opción');
  return linea;
}

// HU-13, criterio 1: carga del importe aéreo conseguido por fuera de la plataforma
export function cargarAereo(idOpcion, importe) {
  return editarOpcion(idOpcion, (tx) => tx.opcion.update({ where: { id: idOpcion }, data: { importeAereo: importe } }));
}

// HU-14, criterio 2: descartar (o recuperar) una opción. También vale para las opciones de aéreo,
// que tienen un máximo de opciones vigentes
export function descartarOpcion(idOpcion, descartada) {
  return editarOpcion(idOpcion, async (tx, opcion) => {
    if (!descartada && opcion.descartada && esDeAereo(opcion)) {
      const vigentes = await tx.opcion.count({ where: { idSolicitud: opcion.idSolicitud, descartada: false } });
      if (vigentes >= MAX_OPCIONES_AEREO) {
        throw new ErrorHttp(409, `Se admiten hasta ${MAX_OPCIONES_AEREO} opciones vigentes: descartá otra antes de recuperar esta`);
      }
    }
    await tx.opcion.update({ where: { id: idOpcion }, data: { descartada } });
  }, { permiteAereo: true });
}

// Servicios que pueden reemplazar a uno de la opción: mismo tipo, mismo destino,
// con tarifa vigente para esas fechas. Incluye el proveedor para comparar.
export async function listarAlternativas(idOpcion, idLinea) {
  const opcion = await opcionEditable(idOpcion);
  const linea = lineaDe(opcion, idLinea);

  const candidatos = await prisma.servicio.findMany({
    where: {
      tipo: linea.servicio.tipo,
      idDestino: linea.servicio.idDestino,
      id: { not: linea.idServicio },
      activo: true, // HU-09, crit. 3: los dados de baja no se ofrecen
    },
    include: { proveedor: true },
    orderBy: { nombre: 'asc' },
  });

  const cambio = await tiposDeCambio();
  const alternativas = [];
  for (const s of candidatos) {
    const tarifa = await tarifaVigente(s.id, linea.fechaDesde, hastaParaTarifa(s.tipo, linea.fechaHasta));
    if (!tarifa) continue;
    alternativas.push({
      idServicio: s.id,
      nombre: s.nombre,
      categoria: s.categoria,
      proveedor: s.proveedor.nombre,
      montoNeto: Number(tarifa.montoNeto),
      moneda: tarifa.moneda,
      montoUSD: redondear(convertir(Number(tarifa.montoNeto), tarifa.moneda, cambio)),
      baseOcupacion: tarifa.baseOcupacion,
    });
  }
  return alternativas;
}

// HU-14, criterio 1: reemplazar un servicio y recalcular el precio
export function reemplazarServicio(idOpcion, idLinea, idServicioNuevo) {
  return editarOpcion(idOpcion, async (tx, opcion) => {
    const linea = lineaDe(opcion, idLinea);

    const nuevo = await tx.servicio.findUnique({ where: { id: idServicioNuevo } });
    if (!nuevo) throw new ErrorHttp(404, 'El servicio no existe');
    if (!nuevo.activo) throw new ErrorHttp(409, 'El servicio fue dado de baja');
    if (nuevo.tipo !== linea.servicio.tipo || nuevo.idDestino !== linea.servicio.idDestino) {
      throw new ErrorHttp(409, 'El reemplazo debe ser del mismo tipo y del mismo destino');
    }

    const tarifa = await tarifaVigente(nuevo.id, linea.fechaDesde, hastaParaTarifa(nuevo.tipo, linea.fechaHasta), tx);
    if (!tarifa) throw new ErrorHttp(409, 'El servicio no tiene una tarifa vigente para esas fechas');

    // La cantidad se recalcula: el servicio nuevo puede tener otra base de ocupación
    const cantidad = nuevo.tipo === 'Adicional'
      ? linea.cantidad
      : calcularCantidad({
          tipo: nuevo.tipo,
          baseOcupacion: tarifa.baseOcupacion,
          noches: noches(linea.fechaDesde, linea.fechaHasta),
          pasajeros: pasajerosDe(opcion.solicitud),
        });

    await tx.opcionServicio.update({
      where: { id: idLinea },
      data: { idServicio: nuevo.id, idTarifa: tarifa.id, cantidad },
    });
    await olvidarPuntaje(tx, idOpcion);
  });
}

// HU-14, criterio 1: agregar una excursión o un adicional a la opción
export function agregarServicio(idOpcion, { idServicio, cantidad }) {
  return editarOpcion(idOpcion, async (tx, opcion) => {
    const servicio = await tx.servicio.findUnique({ where: { id: idServicio } });
    if (!servicio) throw new ErrorHttp(404, 'El servicio no existe');
    if (!servicio.activo) throw new ErrorHttp(409, 'El servicio fue dado de baja');
    if (!AGREGABLES.includes(servicio.tipo)) {
      throw new ErrorHttp(409, 'Solo se agregan excursiones y adicionales; el alojamiento y el traslado se reemplazan');
    }

    // El servicio tiene que ser de uno de los destinos pedidos; toma las fechas de ese tramo
    const tramo = opcion.solicitud.destinos.find((d) => d.idDestino === servicio.idDestino);
    if (!tramo) throw new ErrorHttp(409, 'El servicio no corresponde a ningún destino de la solicitud');

    const tarifa = await tarifaVigente(servicio.id, tramo.fechaDesde, tramo.fechaHasta, tx);
    if (!tarifa) throw new ErrorHttp(409, 'El servicio no tiene una tarifa vigente para esas fechas');

    const unidades = servicio.tipo === 'Adicional'
      ? cantidad
      : calcularCantidad({
          tipo: servicio.tipo,
          baseOcupacion: tarifa.baseOcupacion,
          noches: noches(tramo.fechaDesde, tramo.fechaHasta),
          pasajeros: pasajerosDe(opcion.solicitud),
        });

    await tx.opcionServicio.create({
      data: {
        idOpcion,
        idServicio: servicio.id,
        idTarifa: tarifa.id,
        fechaDesde: tramo.fechaDesde,
        fechaHasta: tramo.fechaHasta,
        cantidad: unidades,
      },
    });
    await olvidarPuntaje(tx, idOpcion);
  });
}

// HU-14, criterio 1: quitar una excursión o un adicional
export function quitarServicio(idOpcion, idLinea) {
  return editarOpcion(idOpcion, async (tx, opcion) => {
    const linea = lineaDe(opcion, idLinea);
    if (!AGREGABLES.includes(linea.servicio.tipo)) {
      throw new ErrorHttp(409, 'El alojamiento y el traslado no se quitan: se reemplazan');
    }
    await tx.opcionServicio.delete({ where: { id: idLinea } });
    await olvidarPuntaje(tx, idOpcion);
  });
}
// Excursiones y adicionales que se pueden sumar a la opción: de los destinos pedidos,
// con tarifa vigente para su tramo y que la opción todavía no tenga
export async function listarAgregables(idOpcion) {
  const opcion = await opcionEditable(idOpcion);
  const yaIncluidos = new Set(opcion.servicios.map((os) => os.idServicio));
  const cambio = await tiposDeCambio();
  const resultado = [];

  for (const tramo of opcion.solicitud.destinos) {
    const servicios = await prisma.servicio.findMany({
      where: { idDestino: tramo.idDestino, tipo: { in: AGREGABLES }, activo: true },
      include: { proveedor: true, destino: true },
      orderBy: [{ tipo: 'asc' }, { nombre: 'asc' }],
    });
    for (const s of servicios) {
      if (yaIncluidos.has(s.id)) continue;
      const tarifa = await tarifaVigente(s.id, tramo.fechaDesde, tramo.fechaHasta);
      if (!tarifa) continue;
      resultado.push({
        idServicio: s.id,
        tipo: s.tipo,
        nombre: s.nombre,
        destino: s.destino.nombre,
        proveedor: s.proveedor.nombre,
        montoNeto: Number(tarifa.montoNeto),
        moneda: tarifa.moneda,
        montoUSD: redondear(convertir(Number(tarifa.montoNeto), tarifa.moneda, cambio)),
      });
    }
  }
  return resultado;
}
