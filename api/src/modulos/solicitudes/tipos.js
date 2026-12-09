// Tipos de solicitud: el viaje armado con el motor (el del documento) o solo el pasaje aéreo,
// que el agente cotiza por sus propios medios
export const TIPOS = {
  VIAJE_COMPLETO: 'VIAJE_COMPLETO',
  SOLO_AEREO: 'SOLO_AEREO',
};

// Cómo se muestra cada tipo en pantalla
export const ETIQUETAS_TIPO = {
  VIAJE_COMPLETO: 'Viaje completo',
  SOLO_AEREO: 'Solo aéreo',
};

// De dónde salió una opción de la propuesta: armada por el motor o cargada por el agente (aéreo)
export const ORIGENES_OPCION = {
  ARMADA: 'Armada',
  AEREO: 'Aereo',
};
