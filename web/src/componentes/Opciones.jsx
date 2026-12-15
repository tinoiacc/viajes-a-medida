import { Campo } from './Campo.jsx';

// Un grupo de botones de opción o de casillas, con su título (el lector de pantalla lo lee como grupo)
export function GrupoOpciones({ etiqueta, ayuda, error, children }) {
  return (
    <fieldset className="campo campo-grupo">
      <legend className="campo-etiqueta">{etiqueta}</legend>
      {ayuda && !error && <span className="campo-ayuda">{ayuda}</span>}
      <div className="grupo-opciones">{children}</div>
      {error && <span className="campo-error">{error}</span>}
    </fieldset>
  );
}

// Una lista de opciones cerradas ({ CLAVE: 'Texto' }), con una primera opción vacía ("Sin preferencia")
export function Desplegable({ etiqueta, opciones, valor, alCambiar, textoVacio = 'Sin preferencia', error }) {
  return (
    <Campo etiqueta={etiqueta} error={error}>
      <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
        <option value="">{textoVacio}</option>
        {Object.entries(opciones).map(([clave, texto]) => <option key={clave} value={clave}>{texto}</option>)}
      </select>
    </Campo>
  );
}

// El consentimiento para usar y guardar los datos (Ley 25.326 y Decreto 1558/2001). Lo piden los dos formularios
export function Consentimiento({ marcado, alCambiar, error }) {
  return (
    <>
      <label className="casilla">
        <input type="checkbox" checked={marcado} onChange={(e) => alCambiar(e.target.checked)} />
        <span>
          {/* El consentimiento que pide la Ley 25.326: la política explica para qué se usan los datos
              y que se guardan en servidores fuera del país. Se abre en otra pestaña, para no perder
              lo que ya se cargó en el formulario */}
          Leí y acepto la <a href="/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>.
        </span>
      </label>
      {error && <p className="campo-error">{error}</p>}
    </>
  );
}
