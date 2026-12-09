// Un campo de formulario con su etiqueta, una ayuda opcional y el mensaje de error.
// angosto: para un dato corto (una fecha) en una fila con otros más largos
export function Campo({ etiqueta, ayuda, error, angosto = false, children }) {
  return (
    <label className={angosto ? 'campo campo-angosto' : 'campo'}>
      <span className="campo-etiqueta">{etiqueta}</span>
      {children}
      {ayuda && !error && <span className="campo-ayuda">{ayuda}</span>}
      {error && <span className="campo-error">{error}</span>}
    </label>
  );
}