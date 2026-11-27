import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { aNumero } from '../../lib/formato.js';
import { estadoServicio, hoyUTC, tarifaVencida } from './estadoServicio.js';
import { normalizar } from './perfiles.js';

// Guarda un servicio y su tarifa. Si el servicio ya existe para ese proveedor
// y destino, solo le agrega la tarifa nueva (por ejemplo, la de otra temporada).
// db: la transacción en la que se guarda (la importación entera, o este servicio solo)
export async function guardarServicio(idProveedor, idDestino, d, db) {
  let servicio = await db.servicio.findFirst({
    where: { idProveedor, idDestino, tipo: d.tipo, nombre: d.nombre },
  });
  const servicioNuevo = !servicio;

  if (servicioNuevo) {
    servicio = await db.servicio.create({
      data: {
        idProveedor,
        idDestino,
        tipo: d.tipo,
        nombre: d.nombre,
        // La categoría solo tiene sentido en los alojamientos
        categoria: d.tipo === 'Alojamiento' ? d.categoria ?? null : null,
      },
    });
  } else if (!servicio.activo) {
    // Si estaba dado de baja y se lo vuelve a cargar, queda activo otra vez
    servicio = await db.servicio.update({ where: { id: servicio.id }, data: { activo: true } });
  }

  const tarifa = await db.tarifa.create({
    data: {
      idServicio: servicio.id,
      montoNeto: d.montoNeto,
      moneda: d.moneda,
      baseOcupacion: d.baseOcupacion,
      vigenciaDesde: d.vigenciaDesde,
      vigenciaHasta: d.vigenciaHasta,
    },
  });

  return { servicio, tarifa, servicioNuevo };
}

// Crea un proveedor, si no hay otro con el mismo nombre (sin importar mayúsculas)
export async function crearProveedor({ nombre, monedaOperacion }) {
  const repetido = await prisma.proveedor.findFirst({ where: { nombre: { equals: nombre, mode: 'insensitive' } } });
  if (repetido) throw new ErrorHttp(409, `Ya existe el proveedor "${repetido.nombre}"`);
  return prisma.proveedor.create({ data: { nombre, monedaOperacion } });
}

// Si ya hay un país (o una provincia) escrito casi igual, se usa ese: "Mexico" pasa a ser "México"
// si ya existía así. Evita que el mismo país aparezca dos veces por un acento o una mayúscula
export const unificar = (texto, existentes) =>
  existentes.find((e) => normalizar(e) === normalizar(texto)) ?? texto;

// Crea un destino, si no hay otro con el mismo nombre. Se compara igual que en la importación
// (sin mayúsculas ni acentos), porque el archivo CSV identifica el destino por su nombre
export async function crearDestino({ nombre, provincia, pais }) {
  const destinos = await prisma.destino.findMany({ select: { nombre: true, provincia: true, pais: true } });
  const repetido = destinos.find((d) => normalizar(d.nombre) === normalizar(nombre));
  if (repetido) throw new ErrorHttp(409, `Ya existe el destino "${repetido.nombre}"`);
  return prisma.destino.create({
    data: {
      nombre,
      provincia: unificar(provincia, destinos.map((d) => d.provincia)),
      pais: unificar(pais, destinos.map((d) => d.pais)),
    },
    select: { id: true, nombre: true, provincia: true, pais: true },
  });
}

// HU-08, criterio 1: carga manual de un servicio desde el formulario del agente
export async function cargarServicioManual(datos) {
  const [proveedor, destino] = await Promise.all([
    prisma.proveedor.findUnique({ where: { id: datos.idProveedor } }),
    prisma.destino.findUnique({ where: { id: datos.idDestino } }),
  ]);
  if (!proveedor) throw new ErrorHttp(400, 'El proveedor no existe');
  if (!destino) throw new ErrorHttp(400, 'El destino no existe');

  // El servicio y su tarifa se guardan juntos: o los dos, o ninguno
  const r = await prisma.$transaction((tx) => guardarServicio(proveedor.id, destino.id, datos, tx));
  return { idServicio: r.servicio.id, idTarifa: r.tarifa.id, servicioNuevo: r.servicioNuevo };
}

// Servicios activos de un proveedor en un destino (para autocompletar)
export function listarServicios({ idProveedor, idDestino }) {
  return prisma.servicio.findMany({
    where: { idProveedor, idDestino, activo: true },
    orderBy: { nombre: 'asc' },
    select: { id: true, tipo: true, nombre: true, categoria: true },
  });
}

// ---------- HU-09: mantenimiento del catálogo ----------

// Arma la fila que muestra la pantalla de mantenimiento
function filaMantenimiento(s, hoy) {
  return {
    id: s.id,
    tipo: s.tipo,
    nombre: s.nombre,
    categoria: s.categoria,
    proveedor: s.proveedor.nombre,
    destino: s.destino.nombre,
    activo: s.activo,
    estado: estadoServicio(s, hoy), // Vigente | Vencido | Baja
    tarifas: s.tarifas.map((t) => ({
      id: t.id,
      montoNeto: aNumero(t.montoNeto),
      moneda: t.moneda,
      baseOcupacion: t.baseOcupacion,
      vigenciaDesde: t.vigenciaDesde,
      vigenciaHasta: t.vigenciaHasta,
      vencida: tarifaVencida(t, hoy),
    })),
  };
}

const conDetalle = {
  proveedor: true,
  destino: true,
  tarifas: { orderBy: { id: 'desc' } }, // la última cargada primero: es la que usa el armado
};

// Criterio 2: todos los servicios con sus tarifas y su estado (los vencidos se ven como tales)
export async function listarMantenimiento({ idProveedor, idDestino }) {
  const servicios = await prisma.servicio.findMany({
    where: { idProveedor, idDestino }, // un filtro sin valor (undefined) no se aplica
    include: conDetalle,
    orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
  });
  const hoy = hoyUTC();
  return servicios.map((s) => filaMantenimiento(s, hoy));
}

async function servicioDeMantenimiento(id) {
  const servicio = await prisma.servicio.findUnique({ where: { id }, include: conDetalle });
  return filaMantenimiento(servicio, hoyUTC());
}

// Criterio 1: modifica el monto y la vigencia de una tarifa.
// Los próximos armados ya usan el valor nuevo. Las propuestas que ya se calcularon
// conservan su precio final, porque ese total queda guardado en la opción.
export async function editarTarifa(idTarifa, datos) {
  const tarifa = await prisma.tarifa.findUnique({ where: { id: idTarifa } });
  if (!tarifa) throw new ErrorHttp(404, 'La tarifa no existe');

  await prisma.tarifa.update({
    where: { id: idTarifa },
    data: {
      montoNeto: datos.montoNeto,
      vigenciaDesde: datos.vigenciaDesde,
      vigenciaHasta: datos.vigenciaHasta,
    },
  });
  return servicioDeMantenimiento(tarifa.idServicio);
}

// Criterio 3: baja lógica. El servicio no se borra porque puede figurar en opciones
// ya armadas; solo deja de ofrecerse en el armado y en los ajustes de la propuesta.
export async function cambiarEstadoServicio(idServicio, activo) {
  const servicio = await prisma.servicio.findUnique({ where: { id: idServicio } });
  if (!servicio) throw new ErrorHttp(404, 'El servicio no existe');

  await prisma.servicio.update({ where: { id: idServicio }, data: { activo } });
  return servicioDeMantenimiento(idServicio);
}
