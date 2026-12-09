import { useId, useRef, useState } from 'react';
import { sinAcentos } from '../lib/formato.js';

// Lista desplegable con buscador: se escribe en el mismo recuadro para filtrar las opciones.
// opciones: [{ valor, texto, alias }]. alias (opcional) son otras palabras con las que se encuentra la
// opción sin mostrarlas (por ejemplo, "New York" o "JFK" para Nueva York).
// "fija" es una opción que siempre aparece arriba de todo (por ejemplo, "+ Crear…").
// libre: el valor es el texto escrito y las opciones son solo sugerencias (por ejemplo, las aerolíneas:
// se elige una de la lista o se escribe otra). En ese modo alCambiar recibe el texto
export function SelectorBuscable({
  opciones, valor, alCambiar, placeholder = 'Elegí una opción', disabled, fija, libre = false, maxLength,
}) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [resaltada, setResaltada] = useState(null); // la opción marcada con las flechas del teclado
  const id = useId();
  const lista = useRef(null);

  const elegida = opciones.find((o) => (libre ? o.texto === valor : String(o.valor) === String(valor)));
  // En modo libre se filtra por lo que hay escrito en el campo, que es el valor mismo
  const buscado = sinAcentos((libre ? valor ?? '' : busqueda).trim());
  const coincidencias = opciones.filter((o) => sinAcentos(o.alias ? `${o.texto} ${o.alias}` : o.texto).includes(buscado));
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
    alCambiar(libre ? opcion.texto : String(opcion.valor));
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
    if (e.key === 'Enter') { e.preventDefault(); if (visibles[actual]) elegir(visibles[actual]); else setAbierto(false); }
    if (e.key === 'Escape') setAbierto(false);
  }

  return (
    <div className="selector-buscable">
      {/* Un valor de autoComplete que el navegador no reconoce evita las sugerencias de autocompletar de Chrome */}
      {/* aria-controls y aria-activedescendant le dicen al lector de pantalla qué opción está marcada */}
      <input role="combobox" aria-expanded={abierto} aria-controls={`${id}-lista`} aria-autocomplete="list"
        aria-activedescendant={abierto && visibles[actual] ? `${id}-${actual}` : undefined}
        autoComplete="sin-autocompletar" disabled={disabled} maxLength={maxLength}
        // Abierto muestra lo que se va escribiendo; cerrado, la opción elegida (en modo libre, siempre lo escrito)
        value={libre ? valor ?? '' : abierto ? busqueda : elegida?.texto ?? ''}
        placeholder={abierto && !libre ? 'Escribí para buscar…' : placeholder}
        onFocus={abrir} onClick={() => !abierto && abrir()} onBlur={() => setAbierto(false)}
        onChange={(e) => {
          if (libre) alCambiar(e.target.value);
          else setBusqueda(e.target.value);
          setResaltada(null);
          setAbierto(true);
        }}
        onKeyDown={alPresionar} />
      {/* En modo libre, si nada coincide no se muestra la lista: vale lo que se escribió */}
      {abierto && (!libre || visibles.length > 0) && (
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
          {coincidencias.length === 0 && !libre && <li className="sin-coincidencias">No hay coincidencias</li>}
        </ul>
      )}
    </div>
  );
}
