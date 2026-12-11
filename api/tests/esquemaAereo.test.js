import { describe, expect, it } from 'vitest';
import { esquemaAltaAereo, esquemaCotizacion } from '../src/modulos/aereo/aereo.esquemas.js';

// Una fecha a N días de hoy, como la manda el navegador ("2027-01-10")
const enDias = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const tramo = (origen, destino, dias) => ({ origen: { codigo: origen }, destino: { codigo: destino }, fecha: enDias(dias) });

// Córdoba → Miami, tres noches, Miami → Los Ángeles, y vuelta a Córdoba
const base = {
  nombreCliente: 'Juan',
  apellidoCliente: 'Pérez',
  email: 'juan@ejemplo.com',
  cantidadAdultos: 2,
  consentimientoDatos: true,
  modalidad: 'VARIOS_DESTINOS',
  tramos: [tramo('COR', 'MIA', 30), tramo('MIA', 'LAX', 33), tramo('LAX', 'COR', 40)],
};

const camposConError = (esquema, datos) => {
  const r = esquema.safeParse(datos);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('Pedí tu aéreo: el pedido del cliente', () => {
  it('un viaje con varios destinos (Miami y Los Ángeles) es válido', () => {
    expect(camposConError(esquemaAltaAereo, base)).toEqual([]);
  });

  it('las ciudades de la lista salen con su nombre y su país de la lista, no del navegador', () => {
    const r = esquemaAltaAereo.parse({
      ...base,
      tramos: [{ origen: { codigo: 'cor', nombre: 'Otra cosa', pais: 'Chile' }, destino: { codigo: 'NYC' }, fecha: enDias(30) },
        tramo('NYC', 'COR', 40)],
    });
    expect(r.tramos[0].origen).toEqual({ codigo: 'COR', nombre: 'Córdoba', pais: 'Argentina' });
    expect(r.tramos[0].destino).toEqual({ codigo: 'NYC', nombre: 'Nueva York', pais: 'Estados Unidos' });
  });

  it('acepta otra ciudad con su nombre y un país de la lista', () => {
    const tramos = [{ origen: { codigo: 'COR' }, destino: { nombre: 'Villa Gesell', pais: 'Argentina' }, fecha: enDias(20) }];
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'SOLO_IDA', tramos })).toEqual([]);
  });

  it('rechaza un código que no está en la lista y otra ciudad sin nombre o sin país', () => {
    const tramos = [{ origen: { codigo: 'XYZ' }, destino: { nombre: '', pais: 'Narnia' }, fecha: enDias(20) }];
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'SOLO_IDA', tramos }))
      .toEqual(['tramos.0.origen', 'tramos.0.destino.nombre', 'tramos.0.destino.pais']);
  });

  it('el origen y el destino de un tramo tienen que ser distintos', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'SOLO_IDA', tramos: [tramo('COR', 'COR', 20)] }))
      .toEqual(['tramos.0.destino']);
  });

  it('los tramos van en orden (el mismo día vale)', () => {
    const tramos = [tramo('COR', 'MIA', 30), tramo('MIA', 'LAX', 30), tramo('LAX', 'COR', 28)];
    expect(camposConError(esquemaAltaAereo, { ...base, tramos })).toEqual(['tramos.2.fecha']);
  });

  it('no acepta fechas pasadas', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'SOLO_IDA', tramos: [tramo('COR', 'MIA', -1)] }))
      .toEqual(['tramos.0.fecha']);
  });

  it('cada tipo de viaje tiene su cantidad de tramos', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'SOLO_IDA' })).toEqual(['tramos']);
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'IDA_VUELTA' })).toEqual(['tramos']);
    expect(camposConError(esquemaAltaAereo, { ...base, tramos: [tramo('COR', 'MIA', 30)] })).toEqual(['tramos']);
  });

  it('en ida y vuelta, la vuelta es del destino al origen de la ida', () => {
    const ida = tramo('COR', 'MIA', 30);
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'IDA_VUELTA', tramos: [ida, tramo('MIA', 'COR', 40)] })).toEqual([]);
    expect(camposConError(esquemaAltaAereo, { ...base, modalidad: 'IDA_VUELTA', tramos: [ida, tramo('LAX', 'COR', 40)] }))
      .toEqual(['tramos.1']);
  });

  it('los pasajeros van por categoría (adultos, niños y bebés), sin edades', () => {
    const r = esquemaAltaAereo.safeParse({ ...base, cantidadNinos: 1, cantidadBebes: 1 });
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ cantidadAdultos: 2, cantidadNinos: 1, cantidadBebes: 1 });
    // Si no se indican, no viajan niños ni bebés
    expect(esquemaAltaAereo.parse(base)).toMatchObject({ cantidadNinos: 0, cantidadBebes: 0 });
    expect(camposConError(esquemaAltaAereo, { ...base, cantidadNinos: -1, cantidadBebes: 1.5 }))
      .toEqual(['cantidadNinos', 'cantidadBebes']);
  });

  it('no puede haber más bebés que adultos (viajan en brazos)', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, cantidadAdultos: 1, cantidadBebes: 1 })).toEqual([]);
    expect(camposConError(esquemaAltaAereo, { ...base, cantidadAdultos: 1, cantidadBebes: 2 })).toEqual(['cantidadBebes']);
  });

  it('se admiten hasta 9 pasajeros por pedido, bebés incluidos', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, cantidadAdultos: 4, cantidadNinos: 3, cantidadBebes: 2 })).toEqual([]);
    expect(camposConError(esquemaAltaAereo, { ...base, cantidadAdultos: 4, cantidadNinos: 4, cantidadBebes: 2 }))
      .toEqual(['pasajeros']);
  });

  it('el pasaporte se indica solo en viajes internacionales y la visa, solo si pasa por EE.UU.', () => {
    const nacional = { ...base, modalidad: 'SOLO_IDA', tramos: [tramo('COR', 'USH', 20)] };
    expect(camposConError(esquemaAltaAereo, { ...nacional, pasaporteVigente: true })).toEqual(['pasaporteVigente']);
    const europa = { ...base, modalidad: 'SOLO_IDA', tramos: [tramo('COR', 'MAD', 20)] };
    expect(camposConError(esquemaAltaAereo, { ...europa, pasaporteVigente: true })).toEqual([]);
    expect(camposConError(esquemaAltaAereo, { ...europa, visaEeuuVigente: false })).toEqual(['visaEeuuVigente']);
    expect(camposConError(esquemaAltaAereo, { ...base, pasaporteVigente: true, visaEeuuVigente: false })).toEqual([]);
  });

  it('el trámite de visa de EE.UU. solo se puede pedir si el viaje pasa por EE.UU.', () => {
    const europa = { ...base, modalidad: 'SOLO_IDA', tramos: [tramo('COR', 'MAD', 20)] };
    expect(camposConError(esquemaAltaAereo, { ...europa, serviciosAdicionales: ['VISA_EEUU'] })).toEqual(['serviciosAdicionales']);
    const r = esquemaAltaAereo.parse({ ...base, serviciosAdicionales: ['VISA_EEUU', 'HOTEL', 'VISA_EEUU'] });
    expect(r.serviciosAdicionales).toEqual(['VISA_EEUU', 'HOTEL']); // repetido: una sola vez
  });

  it('las preferencias son opcionales y de una lista cerrada', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, clase: '', equipaje: 'BODEGA', horario: 'NOCHE' })).toEqual([]);
    expect(camposConError(esquemaAltaAereo, { ...base, clase: 'TURISTA_PLUS' })).toEqual(['clase']);
  });

  it('el presupuesto es opcional, pero si viene tiene tope', () => {
    expect(camposConError(esquemaAltaAereo, { ...base, presupuestoMax: null })).toEqual([]);
    expect(camposConError(esquemaAltaAereo, { ...base, presupuestoMax: 1e15 })).toEqual(['presupuestoMax']);
  });
});

// ---------- Cotización del agente ----------

const vuelo = (tramoN, origen, destino, salida, llegada) => ({
  tramo: tramoN, aerolinea: 'Copa Airlines', numeroVuelo: 'cm 123', origen, destino, salida, llegada,
});

const cotizacion = {
  equipaje: 'BODEGA',
  precio: 4200,
  costoNeto: 3900,
  validaHasta: new Date(Date.now() + 86400000).toISOString(),
  segmentos: [
    vuelo(1, 'Córdoba', 'Panamá', '2027-03-10T06:00', '2027-03-10T11:30'),
    vuelo(1, 'Panamá', 'Miami', '2027-03-10T13:10', '2027-03-10T17:20'),
  ],
};

describe('Pedí tu aéreo: la cotización del agente', () => {
  it('una opción con una escala es válida y guarda la hora local sin correrla', () => {
    const r = esquemaCotizacion.parse(cotizacion);
    expect(r.segmentos[0].salida.toISOString()).toBe('2027-03-10T06:00:00.000Z');
    expect(r.segmentos[0].numeroVuelo).toBe('CM 123');
  });

  it('después de una escala, el vuelo sale de donde llegó el anterior (sin importar acentos)', () => {
    const segmentos = [cotizacion.segmentos[0], { ...cotizacion.segmentos[1], origen: 'panama' }];
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos })).toEqual([]);
    const otro = [cotizacion.segmentos[0], { ...cotizacion.segmentos[1], origen: 'Lima' }];
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos: otro })).toEqual(['segmentos.1.origen']);
  });

  it('el vuelo de la conexión sale después de que llega el anterior', () => {
    const segmentos = [cotizacion.segmentos[0], { ...cotizacion.segmentos[1], salida: '2027-03-10T11:00' }];
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos })).toEqual(['segmentos.1.salida']);
  });

  it('la llegada puede "ser antes" en hora local (husos horarios), pero no un disparate', () => {
    const cruzandoElPacifico = [vuelo(1, 'Sídney', 'Santiago de Chile', '2027-03-10T11:00', '2027-03-10T10:00')];
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos: cruzandoElPacifico })).toEqual([]);
    const error = [vuelo(1, 'Córdoba', 'Miami', '2027-03-10T06:00', '2027-03-15T06:00')];
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos: error })).toEqual(['segmentos.0.llegada']);
  });

  it('rechaza fechas que no existen', () => {
    const segmentos = [vuelo(1, 'Córdoba', 'Miami', '2027-02-31T06:00', '2027-02-31T18:00')];
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos }))
      .toEqual(['segmentos.0.salida', 'segmentos.0.llegada']);
  });

  it('la validez es futura y de 30 días como máximo', () => {
    expect(camposConError(esquemaCotizacion, { ...cotizacion, validaHasta: new Date(Date.now() - 1000).toISOString() }))
      .toEqual(['validaHasta']);
    expect(camposConError(esquemaCotizacion, { ...cotizacion, validaHasta: new Date(Date.now() + 31 * 86400000).toISOString() }))
      .toEqual(['validaHasta']);
  });

  it('el precio es obligatorio y con tope; el costo es opcional', () => {
    expect(camposConError(esquemaCotizacion, { ...cotizacion, precio: 0 })).toEqual(['precio']);
    expect(camposConError(esquemaCotizacion, { ...cotizacion, precio: 1e15 })).toEqual(['precio']);
    expect(camposConError(esquemaCotizacion, { ...cotizacion, costoNeto: null })).toEqual([]);
  });

  it('hasta tres escalas por tramo', () => {
    const lugares = ['A', 'B', 'C', 'D', 'E', 'F'];
    const segmentos = lugares.slice(0, 5).map((l, i) =>
      vuelo(1, l, lugares[i + 1], `2027-03-10T0${i * 2}:00`, `2027-03-10T0${i * 2 + 1}:00`));
    expect(camposConError(esquemaCotizacion, { ...cotizacion, segmentos })).toEqual(['segmentos.4']);
  });
});
