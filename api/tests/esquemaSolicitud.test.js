import { describe, expect, it } from 'vitest';
import { esquemaAltaSolicitud } from '../src/modulos/solicitudes/solicitudes.esquemas.js';

// Una fecha a N días de hoy, como la manda el navegador ("2027-01-10")
const enDias = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const base = {
  nombreCliente: 'Ana',
  apellidoCliente: 'Paz',
  email: 'ana@ejemplo.com',
  cantidadAdultos: 2,
  presupuestoMax: 3000,
  consentimientoDatos: true,
  destinos: [{ idDestino: 1, fechaDesde: enDias(30), fechaHasta: enDias(35) }],
};

// Los campos con error, como "destinos.1.fechaDesde"
const camposConError = (datos) => {
  const r = esquemaAltaSolicitud.safeParse(datos);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('Alta de una solicitud (HU-01)', () => {
  it('una solicitud completa es válida', () => {
    expect(camposConError(base)).toEqual([]);
  });

  it('el presupuesto tiene un tope (si no, la base lo rechaza con un error 500)', () => {
    expect(camposConError({ ...base, presupuestoMax: 1e15 })).toEqual(['presupuestoMax']);
    expect(camposConError({ ...base, presupuestoMax: 9999999999.99 })).toEqual([]);
  });

  it('el presupuesto tiene que ser mayor a cero', () => {
    expect(camposConError({ ...base, presupuestoMax: 0 })).toEqual(['presupuestoMax']);
  });

  it('varios destinos en orden son válidos (el siguiente puede empezar el día que termina el anterior)', () => {
    const destinos = [
      { idDestino: 1, fechaDesde: enDias(30), fechaHasta: enDias(35) },
      { idDestino: 2, fechaDesde: enDias(35), fechaHasta: enDias(40) },
    ];
    expect(camposConError({ ...base, destinos })).toEqual([]);
  });

  it('un destino que empieza antes de que termine el anterior no es válido', () => {
    const destinos = [
      { idDestino: 1, fechaDesde: enDias(30), fechaHasta: enDias(35) },
      { idDestino: 2, fechaDesde: enDias(33), fechaHasta: enDias(40) },
    ];
    expect(camposConError({ ...base, destinos })).toEqual(['destinos.1.fechaDesde']);
  });

  it('destinos desordenados no son válidos', () => {
    const destinos = [
      { idDestino: 1, fechaDesde: enDias(40), fechaHasta: enDias(45) },
      { idDestino: 2, fechaDesde: enDias(30), fechaHasta: enDias(35) },
    ];
    expect(camposConError({ ...base, destinos })).toEqual(['destinos.1.fechaDesde']);
  });

  it('la fecha de regreso tiene que ser posterior a la de partida (crit. 2)', () => {
    const destinos = [{ idDestino: 1, fechaDesde: enDias(30), fechaHasta: enDias(30) }];
    expect(camposConError({ ...base, destinos })).toEqual(['destinos.0.fechaHasta']);
  });
});
