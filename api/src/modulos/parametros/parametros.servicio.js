import { prisma } from '../../lib/prisma.js';
import { aNumero } from '../../lib/formato.js';
import { ErrorHttp } from '../../middlewares/errores.js';

// Parámetros comerciales: los porcentajes que el motor de precios suma al costo neto de los servicios.
// Cambiarlos no modifica las opciones ya armadas: rigen para las que se armen o se recalculen después

const vista = (p) => ({ ...p, valorPorcentual: aNumero(p.valorPorcentual) });

async function verificarQueExista(id) {
  const parametro = await prisma.parametroComercial.findUnique({ where: { id } });
  if (!parametro) throw new ErrorHttp(404, 'El parámetro no existe');
}

// Los más nuevos primero
export async function listarParametros() {
  const parametros = await prisma.parametroComercial.findMany({ orderBy: [{ vigenciaDesde: 'desc' }, { id: 'desc' }] });
  return parametros.map(vista);
}

export async function crearParametro(datos) {
  return vista(await prisma.parametroComercial.create({ data: datos }));
}

export async function editarParametro(id, datos) {
  await verificarQueExista(id);
  return vista(await prisma.parametroComercial.update({ where: { id }, data: datos }));
}

export async function quitarParametro(id) {
  await verificarQueExista(id);
  await prisma.parametroComercial.delete({ where: { id } });
}
