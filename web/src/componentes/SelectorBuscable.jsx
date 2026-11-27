import { useId, useRef, useState } from 'react';
import { sinAcentos } from '../lib/formato.js';

// Lista desplegable con buscador: se escribe en el mismo recuadro para filtrar las opciones.
// opciones: [{ valor, texto }]. "fija" es una opción que siempre aparece arriba de todo (por ejemplo, "+ Crear…")
export function SelectorBuscable({ opciones, valor, alCambiar, placeholder = 'Elegí una opción', disabled, fija }) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [resaltada, setResaltada] = useState(null); // la opción marcada con las flechas del teclado
  const id = useId();
  const lista = useRef(null);

  const elegida = opciones.find((o) => String(o.valor) === String(valor));
  const coincidencias = opciones.filter((o) => sinAcentos(o.texto).includes(sinAcentos(busqueda.trim())));
  const visibles = fija ? [fija, ...coincidencias] : coincidencias;
  // Sin moverse con las flechas, queda marcada la primera coincidencia (no la opción fija),
  // así Enter elige lo que se buscó
  const actual = resaltada ?? (fija && coincidencias.length > 0 ? 1 : 0);

  function abrir() {
    setBusqueda('');
    setResaltada(null);
    setAbierto(true);
  }

  // Marca una opción con las flechas; si quedó fuera de la parte visible, la lista se desplaza hasta ella
  function marcar(i) {
    setResaltada(i);
    lista.current?.children[i]?.scrollIntoView({ block: 'nearest' });
  }

  function elegir(opcion) {
    setAbierto(false);
    alCambiar(String(opcion.valor));
  }

  // Flechas para moverse, Enter para elegir (sin enviar el formulario) y Escape para cerrar
  function alPresionar(e) {
    // Teclas que llegan mientras se compone un carácter (acentos, teclados asiáticos): son del sistema
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (!abierto) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); abrir(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); marcar(Math.min(actual + 1, visibles.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(actual - 1, 0)); }
    if (e.key === 'Enter') { e.preventDefault(); if (visibles[actual]) elegir(visibles[actual]); }
    if (e.key === 'Escape') setAbierto(false);
  }

  return (
    <div className="selector-buscable">
      {/* Un valor de autoComplete que el navegador no reconoce evita las sugerencias de autocompletar de Chrome */}
      {/* aria-controls y aria-activedescendant le dicen al lector de pantalla qué opción está marcada */}
      <input role="combobox" aria-expanded={abierto} aria-controls={`${id}-lista`} aria-autocomplete="list"
        aria-activedescendant={abierto && visibles[actual] ? `${id}-${actual}` : undefined}
        autoComplete="sin-autocompletar" disabled={disabled}
        // Abierto muestra lo que se va escribiendo; cerrado, la opción elegida
        value={abierto ? busqueda : elegida?.texto ?? ''}
        placeholder={abierto ? 'Escribí para buscar…' : placeholder}
        onFocus={abrir} onClick={() => !abierto && abrir()} onBlur={() => setAbierto(false)}
        onChange={(e) => { setBusqueda(e.target.value); setResaltada(null); setAbierto(true); }}
        onKeyDown={alPresionar} />
      {abierto && (
        // mousedown en la lista no le saca el foco al recuadro: así se puede arrastrar la barra de
        // desplazamiento (en Windows se ve siempre) sin que la lista se cierre
        <ul ref={lista} id={`${id}-lista`} className="opciones-buscables" role="listbox"
          onMouseDown={(e) => e.preventDefault()}>
          {visibles.map((o, i) => (
            <li key={o.valor} id={`${id}-${i}`} role="option" aria-selected={String(o.valor) === String(valor)}
              className={[i === actual && 'resaltada', o === fija && 'opcion-fija'].filter(Boolean).join(' ')}
              // mousedown (y no click) para elegir antes de que el recuadro pierda el foco
              onMouseDown={(e) => { e.preventDefault(); elegir(o); }}
              onMouseEnter={() => setResaltada(i)}>
              {o.texto}
            </li>
          ))}
          {coincidencias.length === 0 && <li className="sin-coincidencias">No hay coincidencias</li>}
        </ul>
      )}
    </div>
  );
}
