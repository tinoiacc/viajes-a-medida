import { useMemo } from 'react';
import { Campo } from '../../componentes/Campo.jsx';
import { SelectorBuscable } from '../../componentes/SelectorBuscable.jsx';
import { hoyISO, noches, plural } from '../../lib/formato.js';
import {
  MODALIDADES, MAX_TRAMOS, opcionesDeCiudades, lugarElegido, lugarVacio, mismoLugar,
} from '../../lib/aereo.js';

const OTRA = 'OTRA';

// Un lugar del pedido: una ciudad de la lista (con buscador) o, si no está, otra escrita a mano con su país
function CampoLugar({ etiqueta, lugar, alCambiar, opciones, paises, errores, clave }) {
  if (!lugar.otra) {
    return (
      <Campo etiqueta={etiqueta} error={errores[clave]}>
        <SelectorBuscable opciones={opciones} valor={lugar.codigo} placeholder="Escribí la ciudad o el aeropuerto"
          fija={{ valor: OTRA, texto: '+ Otra ciudad (no está en la lista)' }}
          alCambiar={(v) => alCambiar(v === OTRA ? { ...lugarVacio(), otra: true } : { ...lugarVacio(), codigo: v })} />
      </Campo>
    );
  }
  return (
    <div className="lugar-otra">
      <Campo etiqueta={`${etiqueta} (otra ciudad)`} error={errores[`${clave}.nombre`] ?? errores[clave]}>
        <input value={lugar.nombre} maxLength={100} placeholder="Nombre de la ciudad"
          onChange={(e) => alCambiar({ ...lugar, nombre: e.target.value })} />
      </Campo>
      <Campo etiqueta="País" error={errores[`${clave}.pais`]}>
        <select value={lugar.pais} onChange={(e) => alCambiar({ ...lugar, pais: e.target.value })}>
          <option value="">Elegí el país</option>
          {paises.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </Campo>
      <button type="button" className="boton-enlace enlace" onClick={() => alCambiar(lugarVacio())}>
        Elegir de la lista
      </button>
    </div>
  );
}

// Entre dos tramos: cuántas noches se queda en la ciudad, o que se mueve por su cuenta
function Estadia({ anterior, siguiente, ciudades }) {
  if (!anterior.fecha || !siguiente.fecha) return null;
  const llegada = lugarElegido(anterior.destino, ciudades);
  if (!llegada) return null;
  if (!mismoLugar(anterior.destino, siguiente.origen)) {
    const salida = lugarElegido(siguiente.origen, ciudades);
    return salida && <p className="estadia">De {llegada.nombre} a {salida.nombre} te movés por tu cuenta</p>;
  }
  const n = noches(anterior.fecha, siguiente.fecha);
  return n >= 0 && <p className="estadia">{n === 0 ? `Conexión el mismo día en ${llegada.nombre}` : `${plural(n, 'noche', 'noches')} en ${llegada.nombre}`}</p>;
}

// Tipo de viaje y tramos: ida y vuelta, solo ida o varios destinos (por ejemplo Córdoba → Miami → Los Ángeles → Córdoba)
export function TramosAereo({ pedido, cambiar, errores, ciudades, paises }) {
  const { modalidad, tramos } = pedido;
  const opciones = useMemo(() => opcionesDeCiudades(ciudades), [ciudades]);
  const propiedadesLugar = { opciones, paises, errores };

  // Al cambiar el destino de un tramo, el tramo siguiente sale de ahí (si salía del destino anterior o estaba vacío)
  function cambiarTramo(i, campo, valor) {
    cambiar('tramos', tramos.map((t, j) => {
      if (j === i) return { ...t, [campo]: valor };
      const anterior = tramos[i];
      const sigueDeAhi = campo === 'destino' && j === i + 1
        && (mismoLugar(t.origen, anterior.destino) || (!t.origen.codigo && !t.origen.otra));
      return sigueDeAhi ? { ...t, origen: { ...valor } } : t;
    }));
  }

  // Cada modalidad tiene su cantidad de tramos. En ida y vuelta, el segundo tramo es el primero al revés
  // (acá solo se elige su fecha; se arma al enviar)
  function cambiarModalidad(nueva) {
    const [primero, segundo] = tramos;
    const siguiente = segundo ?? { origen: { ...primero.destino }, destino: lugarVacio(), fecha: '' };
    cambiar('modalidad', nueva);
    cambiar('tramos', nueva === 'SOLO_IDA' ? [primero]
      : nueva === 'IDA_VUELTA' ? [primero, { ...siguiente, origen: lugarVacio(), destino: lugarVacio() }]
        : [primero, { ...siguiente, origen: { ...primero.destino } }]);
  }

  const agregarTramo = () => cambiar('tramos',
    [...tramos, { origen: { ...tramos.at(-1).destino }, destino: lugarVacio(), fecha: '' }]);
  const quitarTramo = (i) => cambiar('tramos', tramos.filter((_, j) => j !== i));

  const [ida, vuelta] = tramos;

  return (
    <>
      <div className="selector-tipo" role="group" aria-label="Tipo de viaje">
        {Object.entries(MODALIDADES).map(([clave, texto]) => (
          <button key={clave} type="button" aria-pressed={modalidad === clave}
            className={`opcion-tipo${modalidad === clave ? ' activa' : ''}`} onClick={() => cambiarModalidad(clave)}>
            {texto}
          </button>
        ))}
      </div>
      {errores.tramos && <p className="campo-error">{errores.tramos}</p>}

      {modalidad !== 'VARIOS_DESTINOS' ? (
        <fieldset className="tramo">
          <legend>{modalidad === 'IDA_VUELTA' ? 'Ida y vuelta' : 'Solo ida'}</legend>
          <div className="fila">
            <CampoLugar etiqueta="Desde" lugar={ida.origen} clave="tramos.0.origen"
              alCambiar={(l) => cambiarTramo(0, 'origen', l)} {...propiedadesLugar} />
            <CampoLugar etiqueta="Hacia" lugar={ida.destino} clave="tramos.0.destino"
              alCambiar={(l) => cambiarTramo(0, 'destino', l)} {...propiedadesLugar} />
          </div>
          <div className="fila">
            <Campo etiqueta="Fecha de ida" error={errores['tramos.0.fecha']}>
              <input type="date" min={hoyISO()} value={ida.fecha} onChange={(e) => cambiarTramo(0, 'fecha', e.target.value)} />
            </Campo>
            {modalidad === 'IDA_VUELTA' && (
              <Campo etiqueta="Fecha de vuelta" error={errores['tramos.1.fecha'] ?? errores['tramos.1']}>
                <input type="date" min={ida.fecha || hoyISO()} value={vuelta.fecha}
                  onChange={(e) => cambiarTramo(1, 'fecha', e.target.value)} />
              </Campo>
            )}
          </div>
          {modalidad === 'IDA_VUELTA' && ida.fecha && vuelta.fecha && vuelta.fecha >= ida.fecha && lugarElegido(ida.destino, ciudades) && (
            <p className="estadia">
              {plural(noches(ida.fecha, vuelta.fecha), 'noche', 'noches')} en {lugarElegido(ida.destino, ciudades).nombre}
            </p>
          )}
        </fieldset>
      ) : (
        <>
          <p className="texto-suave">
            Cargá cada vuelo en orden. Por ejemplo: Córdoba → Miami, a los tres días Miami → Los Ángeles, y la vuelta a Córdoba.
          </p>
          {tramos.map((t, i) => (
            <div key={i}>
              {i > 0 && <Estadia anterior={tramos[i - 1]} siguiente={t} ciudades={ciudades} />}
              <fieldset className="tramo">
                <legend>Tramo {i + 1}</legend>
                <div className="fila">
                  <CampoLugar etiqueta="Desde" lugar={t.origen} clave={`tramos.${i}.origen`}
                    alCambiar={(l) => cambiarTramo(i, 'origen', l)} {...propiedadesLugar} />
                  <CampoLugar etiqueta="Hacia" lugar={t.destino} clave={`tramos.${i}.destino`}
                    alCambiar={(l) => cambiarTramo(i, 'destino', l)} {...propiedadesLugar} />
                  <Campo etiqueta="Fecha" error={errores[`tramos.${i}.fecha`]} angosto>
                    <input type="date" min={tramos[i - 1]?.fecha || hoyISO()} value={t.fecha}
                      onChange={(e) => cambiarTramo(i, 'fecha', e.target.value)} />
                  </Campo>
                </div>
                {tramos.length > 2 && (
                  <button type="button" className="boton-enlace" onClick={() => quitarTramo(i)}>Quitar este tramo</button>
                )}
              </fieldset>
            </div>
          ))}
          {tramos.length < MAX_TRAMOS && (
            <button type="button" className="boton boton-secundario" onClick={agregarTramo}>+ Agregar otro tramo</button>
          )}
        </>
      )}
    </>
  );
}
