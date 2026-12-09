import { describe, expect, it } from 'vitest';
import {
  datosCiudades, ciudadPorCodigo, esPaisValido, monedaDelViaje, pasaPorEEUU, mismoLugar,
} from '../src/modulos/aereo/ciudades.js';

const lugar = (codigo) => {
  const c = ciudadPorCodigo(codigo);
  return { codigo: c.codigo, nombre: c.nombre, pais: c.pais };
};
const tramo = (origen, destino) => ({ origen: lugar(origen), destino: lugar(destino) });

describe('Lista de ciudades del pedido de aéreo', () => {
  const { ciudades, paises } = datosCiudades();

  it('cada ciudad tiene un código único, nombre, país y sus aeropuertos (códigos IATA)', () => {
    const codigos = ciudades.map((c) => c.codigo);
    expect(new Set(codigos).size).toBe(codigos.length);
    for (const c of ciudades) {
      expect(c.codigo).toMatch(/^[A-Z]{3}$/);
      expect(c.nombre.length).toBeGreaterThan(1);
      expect(paises).toContain(c.pais);
      expect(c.aeropuertos.length).toBeGreaterThan(0);
      c.aeropuertos.forEach((a) => expect(a).toMatch(/^[A-Z]{3}$/));
    }
  });

  it('Nueva York se encuentra también como New York o por sus aeropuertos', () => {
    const ny = ciudadPorCodigo('NYC');
    expect(ny.nombre).toBe('Nueva York');
    expect(ny.alias).toContain('New York');
    expect(ny.aeropuertos).toEqual(['JFK', 'LGA', 'EWR']);
  });

  it('para otra ciudad se acepta un país de la lista u "Otro país"', () => {
    expect(esPaisValido('Argentina')).toBe(true);
    expect(esPaisValido('Otro país')).toBe(true);
    expect(esPaisValido('Narnia')).toBe(false);
    expect(esPaisValido(undefined)).toBe(false);
  });
});

describe('Reglas que dependen del país', () => {
  it('un viaje dentro de Argentina se cotiza en pesos', () => {
    expect(monedaDelViaje([tramo('COR', 'USH'), tramo('USH', 'COR')])).toBe('ARS');
  });

  it('si algún tramo sale del país, en dólares', () => {
    expect(monedaDelViaje([tramo('COR', 'MIA')])).toBe('USD');
    expect(monedaDelViaje([tramo('COR', 'BUE'), tramo('BUE', 'MAD')])).toBe('USD');
    const otroPais = { origen: lugar('COR'), destino: { codigo: null, nombre: 'Tbilisi', pais: 'Otro país' } };
    expect(monedaDelViaje([otroPais])).toBe('USD');
  });

  it('la visa de EE.UU. corresponde si el viaje pasa por Estados Unidos o Puerto Rico', () => {
    expect(pasaPorEEUU([tramo('COR', 'MIA')])).toBe(true);
    expect(pasaPorEEUU([tramo('COR', 'SJU')])).toBe(true);
    expect(pasaPorEEUU([tramo('COR', 'CUN')])).toBe(false);
  });

  it('otra ciudad se compara por nombre (sin acentos) y país', () => {
    const a = { codigo: null, nombre: 'Villa Gesell', pais: 'Argentina' };
    expect(mismoLugar(a, { codigo: null, nombre: 'villa gesell', pais: 'Argentina' })).toBe(true);
    expect(mismoLugar(a, { codigo: null, nombre: 'Villa Gesell', pais: 'Otro país' })).toBe(false);
  });
});
