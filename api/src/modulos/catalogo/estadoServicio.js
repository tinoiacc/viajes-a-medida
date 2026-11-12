// HU-09: estado de un servicio del catálogo. Son funciones puras (no tocan la base),
// así se prueban solas, igual que los motores.

export const ESTADOS_SERVICIO = { VIGENTE: 'Vigente', VENCIDO: 'Vencido', BAJA: 'Baja' };

// La fecha de hoy a medianoche UTC, que es como se guardan las vigencias (tipo Date)
export function hoyUTC(ahora = new Date()) {
  return new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()));
}

// Una tarifa está vencida cuando su vigencia terminó antes de hoy
export function tarifaVencida(tarifa, hoy) {
  return new Date(tarifa.vigenciaHasta) < hoy;
}

// Baja: el agente lo dio de baja (criterio 3).
// Vencido: no le queda ninguna tarifa sin vencer (criterio 2).
// Vigente: tiene al menos una tarifa que todavía no venció.
export function estadoServicio(servicio, hoy) {
  if (!servicio.activo) return ESTADOS_SERVICIO.BAJA;
  const algunaSinVencer = servicio.tarifas.some((t) => !tarifaVencida(t, hoy));
  return algunaSinVencer ? ESTADOS_SERVICIO.VIGENTE : ESTADOS_SERVICIO.VENCIDO;
}
