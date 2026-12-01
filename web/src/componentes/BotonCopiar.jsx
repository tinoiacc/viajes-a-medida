import { useEffect, useRef, useState } from 'react';

// Botón para copiar un texto al portapapeles. El aviso sale en un globito arriba del botón, que es
// también una zona role="status": así lo leen los lectores de pantalla. Avisa si no se pudo copiar
// (el navegador puede negar el permiso) y se borra solo a los 2 segundos.
export function BotonCopiar({ texto, className = 'boton boton-secundario', children }) {
  const [aviso, setAviso] = useState('');
  const reloj = useRef(null);

  useEffect(() => () => clearTimeout(reloj.current), []);

  async function copiar() {
    clearTimeout(reloj.current);
    try {
      await navigator.clipboard.writeText(texto);
      setAviso('¡Copiado!');
    } catch {
      setAviso('No se pudo copiar, copialo a mano');
    }
    reloj.current = setTimeout(() => setAviso(''), 2000);
  }

  return (
    <span className="copiar">
      <button type="button" className={className} onClick={copiar}>{children}</button>
      <span className="aviso-copiado" role="status">{aviso}</span>
    </span>
  );
}
