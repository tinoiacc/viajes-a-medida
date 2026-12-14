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

  it('un destino que no está en la lista ("otro destino") va con la ciudad y su país', () => {
    const otro = (datos) => [{ ...datos, fechaDesde: enDias(30), fechaHasta: enDias(35) }];
    expect(camposConError({ ...base, destinos: otro({ ciudad: 'Hội An', pais: 'Vietnam' }) })).toEqual([]);
    expect(camposConError({ ...base, destinos: otro({ ciudad: 'Hội An' }) })).toEqual(['destinos.0.pais']);
    expect(camposConError({ ...base, destinos: otro({ ciudad: 'Hội An', pais: 'Vietnan' }) })).toEqual(['destinos.0.pais']);
    expect(camposConError({ ...base, destinos: otro({ ciudad: ' ', pais: 'Vietnam' }) })).toEqual(['destinos.0.ciudad']);
    expect(camposConError({ ...base, destinos: otro({}) })).toEqual(['destinos.0.idDestino', 'destinos.0.pais']);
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

describe('Preferencias del viaje (opcionales)', () => {
  it('sin preferencias la solicitud es válida y quedan los valores por defecto', () => {
    const r = esquemaAltaSolicitud.parse(base);
    expect(r.edadesMenores).toEqual([]);
    expect(r.tiposAlojamiento).toEqual([]);
    expect(r.movilidadReducida).toBe(false);
    expect(r.dietaEspecial).toBe(false);
    expect(r.viajaConMascota).toBe(false);
  });

  it('acepta preferencias completas', () => {
    const datos = {
      ...base,
      cantidadMenores: 2,
      edadesMenores: [4, 11],
      ciudadSalida: 'Córdoba',
      necesitaAereo: 'SI',
      flexibilidadFechas: 'POCOS_DIAS',
      motivoViaje: 'FAMILIA',
      regimenComidas: 'MEDIA_PENSION',
      tiposAlojamiento: ['HOTEL', 'CABANA'],
      dietaEspecial: true,
    };
    expect(camposConError(datos)).toEqual([]);
  });

  it('una opción vacía significa "sin preferencia"', () => {
    expect(camposConError({ ...base, necesitaAereo: '', motivoViaje: '' })).toEqual([]);
  });

  it('rechaza una opción que no está en la lista', () => {
    expect(camposConError({ ...base, regimenComidas: 'PENSION_COMPLETA' })).toEqual(['regimenComidas']);
    expect(camposConError({ ...base, tiposAlojamiento: ['CAMPING'] })).toEqual(['tiposAlojamiento.0']);
  });

  it('las edades de los menores van de 0 a 17 años, en números enteros', () => {
    const conMenores = { ...base, cantidadMenores: 3 };
    expect(camposConError({ ...conMenores, edadesMenores: [0, 17] })).toEqual([]);
    expect(camposConError({ ...conMenores, edadesMenores: [18] })).toEqual(['edadesMenores.0']);
    expect(camposConError({ ...conMenores, edadesMenores: [5, -1] })).toEqual(['edadesMenores.1']);
    expect(camposConError({ ...conMenores, edadesMenores: [7.5] })).toEqual(['edadesMenores.0']);
  });

  it('no puede haber más edades que menores', () => {
    expect(camposConError({ ...base, cantidadMenores: 1, edadesMenores: [3, 8] })).toEqual(['edadesMenores']);
  });

  it('la ciudad de salida tiene un largo máximo', () => {
    expect(camposConError({ ...base, ciudadSalida: 'x'.repeat(101) })).toEqual(['ciudadSalida']);
  });

  it('un tipo de alojamiento repetido se guarda una sola vez', () => {
    const r = esquemaAltaSolicitud.parse({ ...base, tiposAlojamiento: ['HOTEL', 'HOTEL', 'APART'] });
    expect(r.tiposAlojamiento).toEqual(['HOTEL', 'APART']);
  });
});
