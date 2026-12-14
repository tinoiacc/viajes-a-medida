import { prisma } from '../../lib/prisma.js';
import { aNumero } from '../../lib/formato.js';
import { ErrorHttp } from '../../middlewares/errores.js';

// El tipo de cambio que usa el motor de precios para pasar a dólares las tarifas en pesos.
// Lo carga el agente en la pestaña Márgenes; se guarda cada cambio y vale el último.
// Cambiarlo no modifica las opciones ya armadas: rige para las que se armen o se recalculen después

const vista = (t) => ({ pesosPorDolar: aNumero(t.pesosPorDolar), fecha: t.fecha });

// El vigente, o null si todavía no se cargó ninguno. db: la transacción en curso, si la hay
export async function tipoCambioVigente(db = prisma) {
  const ultimo = await db.tipoCambio.findFirst({ orderBy: { id: 'desc' } });
  return ultimo ? vista(ultimo) : null;
}

export async function cargarTipoCambio({ pesosPorDolar }) {
  return vista(await prisma.tipoCambio.create({ data: { pesosPorDolar } }));
}

// Los tipos de cambio en el formato del motor de precios: { ARS: pesos por dólar }
export async function tiposDeCambio(db = prisma) {
  const vigente = await tipoCambioVigente(db);
  if (!vigente) throw new ErrorHttp(409, 'Falta cargar el tipo de cambio del dólar en la pestaña Márgenes');
  return { ARS: vigente.pesosPorDolar };
}
