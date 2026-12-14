import { describe, expect, it } from 'vitest';
import { esquemaParametro } from '../src/modulos/parametros/parametros.esquemas.js';

const base = { concepto: 'Margen', aplicaA: 'Todos', valorPorcentual: 15, vigenciaDesde: '2027-01-01' };

// Los campos con error, como "vigenciaHasta"
const camposConError = (datos) => {
  const r = esquemaParametro.safeParse(datos);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('Parámetros comerciales del panel', () => {
  it('un margen para todos los servicios, sin fecha de fin, es válido', () => {
    expect(camposConError(base)).toEqual([]);
    expect(esquemaParametro.parse(base).vigenciaHasta).toBeNull();
  });

  it('el concepto y el tipo de servicio son de una lista cerrada', () => {
    expect(camposConError({ ...base, concepto: 'Descuento' })).toEqual(['concepto']);
    expect(camposConError({ ...base, aplicaA: 'Vuelo' })).toEqual(['aplicaA']);
    expect(camposConError({ ...base, concepto: 'Impuesto', aplicaA: 'Alojamiento' })).toEqual([]);
  });

  it('el porcentaje va de 0 a 100', () => {
    expect(camposConError({ ...base, valorPorcentual: -1 })).toEqual(['valorPorcentual']);
    expect(camposConError({ ...base, valorPorcentual: 100.01 })).toEqual(['valorPorcentual']);
    expect(camposConError({ ...base, valorPorcentual: 2.5 })).toEqual([]);
  });

  it('la vigencia no puede terminar antes de empezar', () => {
    expect(camposConError({ ...base, vigenciaHasta: '2026-12-31' })).toEqual(['vigenciaHasta']);
    expect(camposConError({ ...base, vigenciaHasta: '2027-01-01' })).toEqual([]);
  });
});
