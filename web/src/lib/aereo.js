import { useEffect, useState } from 'react';
import { api } from './api.js';
import { plural, sinAcentos } from './formato.js';
import { FLEXIBILIDAD } from './preferencias.js';

// Pedí tu aéreo: el valor que se guarda y el texto que se muestra.
// Son las mismas opciones que acepta la API (aereo.esquemas.js)
export const MODALIDADES = {
  IDA_VUELTA: 'Ida y vuelta',
  SOLO_IDA: 'Solo ida',
  VARIOS_DESTINOS: 'Varios destinos',
};

export const CLASES = {
  ECONOMICA: 'Económica',
  PREMIUM: 'Premium economy',
  EJECUTIVA: 'Ejecutiva (business)',
  PRIMERA: 'Primera',
};

export const EQUIPAJES = {
  MOCHILA: 'Solo mochila o cartera',
  CARRY_ON: 'Valija de mano (carry-on)',
  BODEGA: 'Valija despachada',
};

export const ESCALAS = {
  DIRECTO: 'Solo vuelos directos',
  UNA: 'Hasta una escala',
};

export const HORARIOS = {
  MANANA: 'Mañana',
  TARDE: 'Tarde',
  NOCHE: 'Noche',
};

export const SERVICIOS_ADICIONALES = {
  HOTEL: 'Hotel',
  ASISTENCIA: 'Asistencia al viajero',
  TRASLADOS: 'Traslados',
  AUTO: 'Alquiler de auto',
  VISA_EEUU: 'Trámite de la visa de EE.UU.',
};

export const MAX_PASAJEROS_AEREO = 9;
export const MAX_TRAMOS = 6;
export const MAX_OPCIONES_AEREO = 5;

// Los pasajeros por categoría de tarifa: "2 adultos, 1 niño y 1 bebé"
export function textoPasajerosAereo({ adultos, ninos, bebes }) {
  const partes = [plural(adultos, 'adulto', 'adultos')];
  if (ninos > 0) partes.push(plural(ninos, 'niño', 'niños'));
  if (bebes > 0) partes.push(plural(bebes, 'bebé', 'bebés'));
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0];
}

// La lista de ciudades y las reglas por país (GET /api/ciudades). Se pide una vez por visita
let pedido = null;
export function useCiudades() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    pedido ??= api.ciudades().catch((e) => {
      pedido = null; // sin conexión: se vuelve a intentar la próxima vez
      throw e;
    });
    pedido.then((d) => vigente && setDatos(d)).catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, []);

  return { datos, error };
}

// Las ciudades para el selector con buscador: "Nueva York (JFK, LGA, EWR) · Estados Unidos",
// que también se encuentra por "New York", "NYC" o "Kennedy". El país va al final: si el recuadro
// es angosto, lo que se corta es el país y no el nombre
export const opcionesDeCiudades = (ciudades) =>
  ciudades.map((c) => ({
    valor: c.codigo,
    texto: `${c.nombre} (${c.aeropuertos.join(', ')}) · ${c.pais}`,
    alias: [c.codigo, ...c.alias].join(' '),
  }));

// Un lugar del formulario sin elegir todavía
export const lugarVacio = () => ({ codigo: '', otra: false, nombre: '', pais: '' });

// Un lugar del formulario: { codigo } si es de la lista, o { otra: true, nombre, pais } si lo escribió el cliente.
// Devuelve { nombre, pais } para mostrarlo y aplicar las reglas
export function lugarElegido(lugar, ciudades) {
  if (lugar.otra) return lugar.nombre.trim() ? { nombre: lugar.nombre.trim(), pais: lugar.pais } : null;
  const ciudad = ciudades.find((c) => c.codigo === lugar.codigo);
  return ciudad ? { nombre: ciudad.nombre, pais: ciudad.pais } : null;
}

// Dos lugares del formulario son el mismo (para completar el origen del tramo siguiente y avisar errores)
export const mismoLugar = (a, b) =>
  a.otra || b.otra
    ? Boolean(a.otra && b.otra && a.nombre.trim() && sinAcentos(a.nombre.trim()) === sinAcentos(b.nombre.trim()) && a.pais === b.pais)
    : Boolean(a.codigo && a.codigo === b.codigo);

// "Córdoba → Miami → Los Ángeles → Córdoba". Si un tramo no sale de donde terminó el anterior, se agrega su origen
export function recorrido(tramos) {
  const lugares = [];
  for (const t of tramos) {
    if (lugares.at(-1) !== t.origen) lugares.push(t.origen);
    lugares.push(t.destino);
  }
  return lugares.join(' → ');
}

// Lo que pidió el cliente sobre cómo viajar, como pares [etiqueta, texto] (las que no eligió no aparecen)
export function preferenciasDeVuelo(a) {
  const si = (v) => (v === true ? 'Sí' : v === false ? 'No' : null);
  return [
    ['Fechas', FLEXIBILIDAD[a.flexibilidadFechas]],
    ['Clase', CLASES[a.clase]],
    ['Equipaje', EQUIPAJES[a.equipaje]],
    ['Escalas', ESCALAS[a.escalas]],
    ['Horario', HORARIOS[a.horario]],
    ['Aerolínea', a.aerolineaPreferida],
    ['Pasaporte vigente', si(a.pasaporteVigente)],
    ['Visa de EE.UU. vigente', si(a.visaEeuuVigente)],
    ['También necesita', (a.serviciosAdicionales ?? []).map((s) => SERVICIOS_ADICIONALES[s]).join(', ')],
  ].filter(([, texto]) => texto);
}

// Los vuelos de una opción, agrupados por tramo: [{ tramo: 1, vuelos: [...] }, ...]
export function vuelosPorTramo(segmentos) {
  const grupos = [];
  for (const s of segmentos) {
    if (grupos.at(-1)?.tramo !== s.tramo) grupos.push({ tramo: s.tramo, vuelos: [] });
    grupos.at(-1).vuelos.push(s);
  }
  return grupos;
}
