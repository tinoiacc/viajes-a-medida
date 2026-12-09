// La etiqueta del tipo de solicitud en el panel: "Viaje completo" o "Solo aéreo" (cada una con su color)
export function EtiquetaTipo({ tipo, etiqueta }) {
  return (
    <span className={`etiqueta-tipo tipo-${tipo}`}>
      {tipo === 'SOLO_AEREO' && <span className="icono-avion" aria-hidden="true" />}
      {etiqueta}
    </span>
  );
}
