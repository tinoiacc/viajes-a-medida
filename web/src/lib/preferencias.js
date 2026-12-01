// Preferencias del viaje (opcionales): el valor que se guarda y el texto que se muestra.
// Son las mismas opciones que acepta la API (solicitudes.esquemas.js)
export const TRANSPORTE = {
  SI: 'Sí',
  NO: 'No',
  OTRO_TRANSPORTE: 'Prefiero otro transporte',
};

export const FLEXIBILIDAD = {
  EXACTAS: 'Fechas exactas',
  POCOS_DIAS: '2 o 3 días antes o después',
  FLEXIBLES: 'Soy flexible',
};

export const MOTIVOS = {
  VACACIONES: 'Vacaciones',
  LUNA_DE_MIEL: 'Luna de miel',
  ANIVERSARIO: 'Aniversario',
  FAMILIA: 'Viaje en familia',
  AMIGOS: 'Viaje con amigos',
  TRABAJO: 'Trabajo',
};

export const REGIMENES = {
  SOLO_ALOJAMIENTO: 'Solo alojamiento',
  DESAYUNO: 'Con desayuno',
  MEDIA_PENSION: 'Media pensión',
  ALL_INCLUSIVE: 'All inclusive',
};

export const ALOJAMIENTOS = {
  HOTEL: 'Hotel',
  CABANA: 'Cabaña',
  APART: 'Apart',
  HOSTERIA: 'Hostería',
};

export const NECESIDADES = {
  movilidadReducida: 'Movilidad reducida',
  dietaEspecial: 'Dieta especial o celiaquía',
  viajaConMascota: 'Viaja con mascota',
};

// Los campos de las preferencias, para saber en qué paso del asistente marcar un error de la API
export const CAMPOS_PREFERENCIAS = [
  'ciudadSalida', 'necesitaAereo', 'flexibilidadFechas', 'motivoViaje', 'regimenComidas', 'tiposAlojamiento',
  ...Object.keys(NECESIDADES),
];

// Las edades que el cliente completó, solo de los menores que indicó (las que dejó vacías no se mandan)
export const edadesCargadas = (s) =>
  s.edadesMenores.slice(0, Number(s.cantidadMenores) || 0).filter((e) => e !== '').map(Number);

// Las preferencias que el cliente eligió, como pares [etiqueta, texto]: para el resumen del asistente
// y para el detalle que ve el agente. Las que no eligió no aparecen.
export function preferenciasElegidas(s) {
  return [
    ['Ciudad de salida', s.ciudadSalida?.trim()],
    ['Pasaje aéreo', TRANSPORTE[s.necesitaAereo]],
    ['Fechas', FLEXIBILIDAD[s.flexibilidadFechas]],
    ['Motivo del viaje', MOTIVOS[s.motivoViaje]],
    ['Comidas', REGIMENES[s.regimenComidas]],
    ['Alojamiento', (s.tiposAlojamiento ?? []).map((t) => ALOJAMIENTOS[t]).join(', ')],
    ['A tener en cuenta', Object.keys(NECESIDADES).filter((c) => s[c]).map((c) => NECESIDADES[c]).join(', ')],
  ].filter(([, texto]) => texto);
}
