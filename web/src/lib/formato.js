// Fechas del viaje: llegan como medianoche UTC; se muestran en UTC para que no se corra el día
export const formatearFecha = (fecha) =>
  new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(fecha));

// Las fechas de un viaje, cortas y sin repetir el mes ni el año si son los mismos: "28 abr – 6 may 2027"
export const formatearPeriodo = (desde, hasta) =>
  new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .formatRange(new Date(desde), new Date(hasta))
    .replaceAll(' de ', ' ').replace(' al ', ' – ');

// Día y mes de una fecha del viaje, corto: 28/1
export const formatearDiaMes = (fecha) =>
  new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(fecha));

// Momentos (por ejemplo, un cambio de estado): se muestran en la hora local
export const formatearMomento = (fecha) =>
  new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    .format(new Date(fecha));

// Un monto en su moneda: "US$ 1.250,00" o "$ 850.000,00"
export const formatearMonto = (monto, moneda) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: moneda }).format(monto);

export const formatearDolares = (monto) => formatearMonto(monto, 'USD');

// Horarios de los vuelos: son los locales de cada aeropuerto y llegan "como si fueran UTC" (ver la API):
// se muestran en UTC para que la hora no se corra
export const formatearHora = (fecha) =>
  new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(fecha));

export const formatearDiaHora = (fecha) =>
  new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
    .format(new Date(fecha));

// Tiempo entre dos momentos, para las escalas: "2 h 35 min"
export function duracion(desde, hasta) {
  const minutos = Math.round((new Date(hasta) - new Date(desde)) / 60000);
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return [h > 0 && `${h} h`, m > 0 && `${m} min`].filter(Boolean).join(' ') || '0 min';
}

export const noches = (desde, hasta) => Math.round((new Date(hasta) - new Date(desde)) / 86400000);

// Un momento como lo pide un campo datetime-local, en la hora de la computadora ("2026-12-10T18:30")
export const aFechaHoraLocal = (fecha) => {
  const d = new Date(fecha);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

// Fecha de hoy como texto AAAA-MM-DD (el formato de los campos de fecha)
export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const plural = (n, singular, pluralTexto) => `${n} ${Number(n) === 1 ? singular : pluralTexto}`;

// "2 adultos y 1 menor"
export const textoPasajeros = (adultos, menores) =>
  plural(adultos, 'adulto', 'adultos') + (Number(menores) > 0 ? ` y ${plural(menores, 'menor', 'menores')}` : '');

// Estrellas de un alojamiento: de 0 a 5, aunque en la base hubiera quedado un valor raro
export const estrellas = (categoria) => '★'.repeat(Math.min(Math.max(Math.trunc(Number(categoria)) || 0, 0), 5));

// Texto sin acentos y en minúsculas, para buscar sin importar cómo se escribió ("cordoba" encuentra "Córdoba")
export const sinAcentos = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
