// Un "perfil" describe cómo leer el archivo de un proveedor y cómo
// transformar cada fila al formato común del catálogo.
// Los proveedores sin perfil propio usan el FORMATO_ESTANDAR.

import { normalizar } from '../../lib/formato.js';
export { normalizar };

const vacioANull = (t) => (t && t.trim() !== '' ? t.trim() : null);

// Un número como lo escribe el archivo. Con comaDecimal (CSV separado por punto y coma, como lo guarda
// Excel en español), la coma separa los decimales y el punto los miles: "169.400,50". Si no, el punto
// separa los decimales: "169400.50"
export function numero(texto, comaDecimal) {
  const t = (texto ?? '').replace(/\s/g, '');
  if (t === '') return NaN;
  return Number(comaDecimal ? t.replace(/\./g, '').replace(',', '.') : t);
}

// La fecha a medianoche UTC (como se guardan las vigencias); si el día no existe (31/02), inválida
function fechaUTC(anio, mes, dia) {
  const f = new Date(Date.UTC(anio, mes - 1, dia));
  return f.getUTCMonth() === mes - 1 && f.getUTCDate() === dia ? f : new Date(NaN);
}

// Una fecha "2027-01-31" o "31/01/2027" (así la guarda Excel en español; también "31/01/27").
// Otro formato da una fecha inválida, y la fila se rechaza
export function fecha(texto) {
  const t = (texto ?? '').trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (m) return fechaUTC(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/.exec(t);
  if (m) return fechaUTC(m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]), Number(m[2]), Number(m[1]));
  return new Date(NaN);
}

const TIPOS = { alojamiento: 'Alojamiento', traslado: 'Traslado', excursion: 'Excursion', adicional: 'Adicional' };

// Formato estándar de carga de la plataforma. No tiene un separador fijo: sirve el CSV separado por
// comas y el separado por punto y coma que guarda Excel en español (ver extraer, en etl.js)
export const FORMATO_ESTANDAR = {
  transformar: (r, { comaDecimal }) => ({
    tipo: TIPOS[normalizar(r.tipo)],
    destino: r.destino,
    nombre: r.servicio,
    categoria: vacioANull(r.categoria),
    montoNeto: numero(r.tarifa_neta, comaDecimal),
    moneda: r.moneda?.toUpperCase(),
    baseOcupacion: Number(r.base),
    vigenciaDesde: fecha(r.vigencia_desde),
    vigenciaHasta: fecha(r.vigencia_hasta),
    // Opcionales: si el destino no existe, con estos datos se crea
    provincia: vacioANull(r.provincia),
    pais: vacioANull(r.pais),
  }),
};

// Perfiles de proveedores que envían sus tarifas en un formato propio.
// Se completan a partir de los tarifarios reales relevados.
export const perfiles = {};