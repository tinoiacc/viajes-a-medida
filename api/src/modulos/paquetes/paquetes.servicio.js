import { prisma } from '../../lib/prisma.js';
import { aNumero } from '../../lib/formato.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { hoyUTC } from '../catalogo/estadoServicio.js';
import { tipoCambioVigente } from '../parametros/tipoCambio.servicio.js';

// La imagen no viaja en los listados: se pide aparte, con su propia dirección
const SIN_IMAGEN = { omit: { imagen: true } };

// Lo que ve el cliente: publicado y con el viaje sin terminar (o sin fechas). Un paquete vencido
// no se borra: queda en el panel del agente, que puede cambiarle las fechas y volver a mostrarlo
const visibleAlCliente = () => ({
  publicado: true,
  OR: [{ viajeHasta: null }, { viajeHasta: { gte: hoyUTC() } }],
});

// pesosPorDolar: el tipo de cambio vigente (null si todavía no se cargó)
function aRespuesta(p, pesosPorDolar, hoy = hoyUTC()) {
  const precio = aNumero(p.precio);
  let precioUsd = precio;
  if (p.moneda === 'ARS') precioUsd = pesosPorDolar ? precio / pesosPorDolar : null;
  return {
    ...p,
    precio,
    // En dólares, para que el cliente pueda filtrar y ordenar paquetes de distintas monedas
    precioUsd,
    vencido: p.viajeHasta !== null && p.viajeHasta < hoy,
  };
}

const pesosPorDolar = async () => (await tipoCambioVigente())?.pesosPorDolar ?? null;

// Los datos del formulario, como se guardan en la base
function aGuardar({ imagen, aclaracionPrecio, viajeDesde, viajeHasta, ...resto }) {
  return {
    ...resto,
    aclaracionPrecio: aclaracionPrecio || null,
    viajeDesde: viajeDesde ?? null,
    viajeHasta: viajeHasta ?? null,
    ...(imagen ? { imagen: imagen.bytes, imagenTipo: imagen.tipo } : {}),
  };
}

// ---------- Cliente ----------

// Los paquetes visibles, del más nuevo al más viejo
export async function listarPublicados() {
  const paquetes = await prisma.paqueteAgencia.findMany({
    ...SIN_IMAGEN,
    where: visibleAlCliente(),
    orderBy: { fechaAlta: 'desc' },
  });
  const cambio = await pesosPorDolar();
  return paquetes.map((p) => aRespuesta(p, cambio));
}

export async function obtenerPublicado(id) {
  const paquete = await prisma.paqueteAgencia.findFirst({ ...SIN_IMAGEN, where: { id, ...visibleAlCliente() } });
  if (!paquete) throw new ErrorHttp(404, 'El paquete no existe o ya no está disponible');
  return aRespuesta(paquete, await pesosPorDolar());
}

// La imagen de un paquete visible. El agente también ve las de los paquetes ocultos o vencidos
export async function obtenerImagen(id, { delAgente = false } = {}) {
  const paquete = await prisma.paqueteAgencia.findFirst({
    where: { id, ...(delAgente ? {} : visibleAlCliente()) },
    select: { imagen: true, imagenTipo: true },
  });
  if (!paquete) throw new ErrorHttp(404, 'El paquete no existe o ya no está disponible');
  return paquete;
}

// ---------- Agente ----------

// Todos los paquetes: publicados, ocultos y vencidos
export async function listarTodos() {
  const paquetes = await prisma.paqueteAgencia.findMany({ ...SIN_IMAGEN, orderBy: { fechaAlta: 'desc' } });
  const cambio = await pesosPorDolar();
  const hoy = hoyUTC();
  return paquetes.map((p) => aRespuesta(p, cambio, hoy));
}

export async function crearPaquete(datos) {
  const paquete = await prisma.paqueteAgencia.create({ ...SIN_IMAGEN, data: aGuardar(datos) });
  return aRespuesta(paquete, await pesosPorDolar());
}

export async function editarPaquete(id, datos) {
  const existe = await prisma.paqueteAgencia.count({ where: { id } });
  if (!existe) throw new ErrorHttp(404, 'El paquete no existe');
  const paquete = await prisma.paqueteAgencia.update({ ...SIN_IMAGEN, where: { id }, data: aGuardar(datos) });
  return aRespuesta(paquete, await pesosPorDolar());
}
