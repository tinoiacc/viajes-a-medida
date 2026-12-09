import { readFileSync } from 'node:fs';
import { normalizar } from '../../lib/formato.js';

// Ciudades con aeropuertos comerciales para el pedido de aéreo. La lista se armó a mano (nombres en
// español y alias) y los códigos IATA y el país de cada aeropuerto se verificaron con OurAirports
// (dominio público). Ver README, "Lista de ciudades"
const CIUDADES = JSON.parse(readFileSync(new URL('./ciudades.json', import.meta.url), 'utf8'));

const PAIS_NACIONAL = 'Argentina';

// Viajar a estos países (o hacer escala) les exige la visa de EE.UU. a los argentinos
export const PAISES_VISA_EEUU = ['Estados Unidos', 'Puerto Rico'];

// Para una ciudad que no está en la lista, el cliente elige el país de esta lista
// (los países de la lista de ciudades y "Otro país")
export const OTRO_PAIS = 'Otro país';
const PAISES = [...new Set(CIUDADES.map((c) => c.pais))].sort((a, b) => a.localeCompare(b, 'es'));

const porCodigo = new Map(CIUDADES.map((c) => [c.codigo, c]));

export const ciudadPorCodigo = (codigo) => porCodigo.get(codigo) ?? null;

export const esPaisValido = (pais) => PAISES.includes(pais) || pais === OTRO_PAIS;

// Lo que necesita la web para el formulario (GET /api/ciudades): las ciudades, los países y las
// reglas que dependen del país, así no se escriben dos veces
export function datosCiudades() {
  return {
    ciudades: CIUDADES,
    paises: [...PAISES, OTRO_PAIS],
    paisNacional: PAIS_NACIONAL,
    paisesVisaEeuu: PAISES_VISA_EEUU,
  };
}

// Dos lugares son el mismo si tienen el mismo código o, si alguno es "otra ciudad", el mismo nombre y país
export const mismoLugar = (a, b) =>
  a.codigo && b.codigo
    ? a.codigo === b.codigo
    : normalizar(a.nombre) === normalizar(b.nombre) && a.pais === b.pais;

const lugaresDe = (tramos) => tramos.flatMap((t) => [t.origen, t.destino]);

// Un viaje es nacional si todos los tramos son dentro de Argentina: se cotiza en pesos.
// Si toca otro país (aunque sea un tramo), en dólares
export const esNacional = (tramos) => lugaresDe(tramos).every((l) => l.pais === PAIS_NACIONAL);
export const monedaDelViaje = (tramos) => (esNacional(tramos) ? 'ARS' : 'USD');

export const pasaPorEEUU = (tramos) => lugaresDe(tramos).some((l) => PAISES_VISA_EEUU.includes(l.pais));
