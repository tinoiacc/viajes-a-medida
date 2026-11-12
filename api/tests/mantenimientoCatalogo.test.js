import { describe, it, expect } from 'vitest';
import { estadoServicio, tarifaVencida, hoyUTC } from '../src/modulos/catalogo/estadoServicio.js';
import { esquemaEdicionTarifa } from '../src/modulos/catalogo/catalogo.esquemas.js';

const fecha = (texto) => new Date(`${texto}T00:00:00Z`);
const HOY = fecha('2026-11-12');

const tarifa = (desde, hasta) => ({ vigenciaDesde: fecha(desde), vigenciaHasta: fecha(hasta) });
const VIGENTE = tarifa('2026-11-01', '2027-03-31');
const VENCIDA = tarifa('2026-01-01', '2026-10-31');

describe('Mantenimiento del catálogo (HU-09)', () => {
  describe('Edición de la tarifa y la vigencia (criterio 1)', () => {
    const cambio = { montoNeto: 180, vigenciaDesde: '2026-11-01', vigenciaHasta: '2027-03-31' };

    it('acepta un monto y una vigencia válidos', () => {
      const resultado = esquemaEdicionTarifa.safeParse(cambio);
      expect(resultado.success).toBe(true);
      expect(resultado.data.vigenciaHasta).toEqual(fecha('2027-03-31'));
    });

    it('rechaza una tarifa en cero o negativa', () => {
      expect(esquemaEdicionTarifa.safeParse({ ...cambio, montoNeto: 0 }).success).toBe(false);
      expect(esquemaEdicionTarifa.safeParse({ ...cambio, montoNeto: -50 }).success).toBe(false);
    });

    it('rechaza un fin de vigencia anterior al inicio', () => {
      const resultado = esquemaEdicionTarifa.safeParse({ ...cambio, vigenciaHasta: '2026-10-01' });
      expect(resultado.success).toBe(false);
      expect(resultado.error.issues[0].message).toBe('el fin de vigencia es anterior al inicio');
    });

    it('rechaza una fecha que no existe', () => {
      expect(esquemaEdicionTarifa.safeParse({ ...cambio, vigenciaDesde: 'ayer' }).success).toBe(false);
    });
  });

  describe('Servicios vencidos (criterio 2)', () => {
    it('una tarifa que terminó ayer está vencida', () => {
      expect(tarifaVencida(tarifa('2026-01-01', '2026-11-11'), HOY)).toBe(true);
    });

    it('una tarifa que termina hoy todavía no está vencida', () => {
      expect(tarifaVencida(tarifa('2026-01-01', '2026-11-12'), HOY)).toBe(false);
    });

    it('el servicio figura Vencido cuando todas sus tarifas vencieron', () => {
      expect(estadoServicio({ activo: true, tarifas: [VENCIDA] }, HOY)).toBe('Vencido');
    });

    it('el servicio sigue Vigente si le queda alguna tarifa sin vencer', () => {
      expect(estadoServicio({ activo: true, tarifas: [VENCIDA, VIGENTE] }, HOY)).toBe('Vigente');
    });

    it('al extender la vigencia de la tarifa, el servicio vuelve a estar Vigente', () => {
      const extendida = { ...VENCIDA, vigenciaHasta: fecha('2027-03-31') };
      expect(estadoServicio({ activo: true, tarifas: [extendida] }, HOY)).toBe('Vigente');
    });

    it('la fecha de hoy se toma a medianoche UTC, como se guardan las vigencias', () => {
      expect(hoyUTC(new Date(2026, 10, 12, 18, 30))).toEqual(HOY);
    });
  });

  describe('Baja de servicios (criterio 3)', () => {
    it('un servicio dado de baja figura como Baja aunque tenga tarifas vigentes', () => {
      expect(estadoServicio({ activo: false, tarifas: [VIGENTE] }, HOY)).toBe('Baja');
    });

    it('al reactivarlo recupera el estado que le corresponde por sus tarifas', () => {
      expect(estadoServicio({ activo: true, tarifas: [VIGENTE] }, HOY)).toBe('Vigente');
    });
  });
});
