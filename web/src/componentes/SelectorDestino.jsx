import { useState } from 'react';
import { Campo } from './Campo.jsx';
import { SelectorBuscable } from './SelectorBuscable.jsx';
import { esEnter } from '../lib/teclado.js';

const NUEVO = 'nuevo';
const DESTINO_VACIO = { nombre: '', provincia: '', pais: 'Argentina' };

// Elegir un destino del catálogo o crear uno nuevo en el momento. Se usa en la carga manual del catálogo
// y para asignar un destino que el cliente pidió fuera de la lista.
// inicial: los datos con los que arranca el destino nuevo (por ejemplo, la ciudad y el país que escribió el cliente).
// alCancelar (opcional): muestra "Cancelar" debajo de la lista, para cerrar sin elegir
export function SelectorDestino({
  agente, destinos, paises, valor, error, alElegir, alCrear, alCancelar, etiqueta = 'Destino', inicial = DESTINO_VACIO,
}) {
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState(inicial);
  const [errorNuevo, setErrorNuevo] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo, valor) => setNuevo((n) => ({ ...n, [campo]: valor }));

  async function crear() {
    setErrorNuevo('');
    setGuardando(true);
    try {
      const destino = await agente.crearDestino(nuevo);
      alCrear(destino); // se suma a la lista
      alElegir(String(destino.id)); // y queda elegido
      setCreando(false);
      setNuevo(inicial);
    } catch (err) {
      setErrorNuevo(err.detalles[0]?.mensaje ?? err.message);
    } finally {
      setGuardando(false);
    }
  }

  // Enter crea el destino (y no envía el formulario de afuera)
  const alPresionar = (e) => { if (esEnter(e)) { e.preventDefault(); crear(); } };

  if (creando) {
    return (
      <div className="campo">
        <span className="campo-etiqueta">Nuevo destino</span>
        <div className="fila-agregar">
          <input autoComplete="sin-autocompletar" value={nuevo.nombre} placeholder="Ciudad o lugar" maxLength={100} autoFocus
            aria-label="Ciudad o lugar" onChange={(e) => cambiar('nombre', e.target.value)} onKeyDown={alPresionar} />
          <input autoComplete="sin-autocompletar" value={nuevo.provincia} placeholder="Provincia o región" maxLength={100}
            aria-label="Provincia o región" onChange={(e) => cambiar('provincia', e.target.value)} onKeyDown={alPresionar} />
          <select value={nuevo.pais} aria-label="País" onChange={(e) => cambiar('pais', e.target.value)}>
            <option value="">País</option>
            {paises.map((pais) => <option key={pais} value={pais}>{pais}</option>)}
          </select>
        </div>
        <div className="fila-agregar">
          <button type="button" className="boton boton-chico" disabled={guardando} onClick={crear}>
            {guardando ? 'Creando…' : 'Crear'}
          </button>
          <button type="button" className="boton boton-secundario boton-chico" onClick={() => setCreando(false)}>
            Cancelar
          </button>
        </div>
        {errorNuevo
          ? <span className="campo-error">{errorNuevo}</span>
          : <span className="campo-ayuda">También va a aparecer en el asistente de los clientes</span>}
      </div>
    );
  }

  return (
    <>
      <Campo etiqueta={etiqueta} error={error}>
        <SelectorBuscable placeholder="Elegí un destino" valor={valor}
          opciones={destinos.map((d) => ({ valor: d.id, texto: `${d.nombre} (${d.provincia}, ${d.pais})` }))}
          fija={{ valor: NUEVO, texto: '+ Crear un destino nuevo…' }}
          alCambiar={(v) => (v === NUEVO ? setCreando(true) : alElegir(v))} />
      </Campo>
      {alCancelar && <button type="button" className="boton-enlace enlace" onClick={alCancelar}>Cancelar</button>}
    </>
  );
}
