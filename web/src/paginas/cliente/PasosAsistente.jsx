import { Fragment, useState } from 'react';
import { Campo } from '../../componentes/Campo.jsx';
import { SelectorBuscable } from '../../componentes/SelectorBuscable.jsx';
import { formatearFecha, formatearDolares, hoyISO, noches, plural } from '../../lib/formato.js';
import {
  TRANSPORTE, FLEXIBILIDAD, MOTIVOS, REGIMENES, ALOJAMIENTOS, NECESIDADES, CAMPOS_PREFERENCIAS,
  edadesCargadas, preferenciasElegidas,
} from '../../lib/preferencias.js';

const nombreDestino = (destinos, id) => destinos.find((d) => String(d.id) === String(id))?.nombre ?? '';

const alfabetico = (a, b) => a.localeCompare(b, 'es');

// Paso 1: destinos, fechas y presupuesto
export function PasoViaje({ solicitud, cambiar, errores, destinos }) {
  const tramos = solicitud.destinos;
  const paises = [...new Set(destinos.map((d) => d.pais))].sort(alfabetico);
  // Si hay un solo país, ya viene elegido
  const paisDe = (t) => t.pais || (paises.length === 1 ? paises[0] : '');
  const localidadesDe = (pais) =>
    destinos.filter((d) => d.pais === pais).sort((a, b) => alfabetico(a.nombre, b.nombre));

  const cambiarTramo = (i, campo, valor) =>
    cambiar('destinos', tramos.map((t, j) => (j === i ? { ...t, [campo]: valor } : t)));
  // Al cambiar de país, la localidad elegida deja de valer
  const cambiarPais = (i, pais) =>
    cambiar('destinos', tramos.map((t, j) => (j === i ? { ...t, pais, idDestino: '' } : t)));
  // El destino nuevo arranca en el mismo país que el anterior
  const agregarTramo = () => cambiar('destinos', [...tramos,
    { pais: paisDe(tramos.at(-1)), idDestino: '', fechaDesde: tramos.at(-1).fechaHasta, fechaHasta: '' }]);
  const quitarTramo = (i) => cambiar('destinos', tramos.filter((_, j) => j !== i));

  return (
    <>
      <h2>¿A dónde querés viajar?</h2>
      <p className="texto-suave">Podés armar un viaje con uno o varios destinos.</p>

      {tramos.map((t, i) => (
        <fieldset key={i} className="tramo">
          <legend>Destino {i + 1}</legend>
          <div className="fila">
            <Campo etiqueta="País">
              <SelectorBuscable placeholder="Elegí un país" valor={paisDe(t)}
                opciones={paises.map((pais) => ({ valor: pais, texto: pais }))}
                alCambiar={(pais) => cambiarPais(i, pais)} />
            </Campo>
            <Campo etiqueta="Localidad" error={errores[`destinos.${i}.idDestino`]}>
              <SelectorBuscable disabled={!paisDe(t)} valor={t.idDestino}
                placeholder={paisDe(t) ? 'Elegí una localidad' : 'Primero elegí el país'}
                opciones={localidadesDe(paisDe(t)).map((d) => ({ valor: d.id, texto: `${d.nombre} (${d.provincia})` }))}
                alCambiar={(id) => cambiarTramo(i, 'idDestino', id)} />
            </Campo>
          </div>
          <div className="fila">
            <Campo etiqueta="Desde" error={errores[`destinos.${i}.fechaDesde`]}>
              <input type="date" min={hoyISO()} value={t.fechaDesde}
                onChange={(e) => cambiarTramo(i, 'fechaDesde', e.target.value)} />
            </Campo>
            <Campo etiqueta="Hasta" error={errores[`destinos.${i}.fechaHasta`]}>
              <input type="date" min={t.fechaDesde || hoyISO()} value={t.fechaHasta}
                onChange={(e) => cambiarTramo(i, 'fechaHasta', e.target.value)} />
            </Campo>
          </div>
          {tramos.length > 1 && (
            <button type="button" className="boton-enlace" onClick={() => quitarTramo(i)}>
              Quitar este destino
            </button>
          )}
        </fieldset>
      ))}

      {tramos.length < 5 && (
        <button type="button" className="boton boton-secundario" onClick={agregarTramo}>
          + Agregar otro destino
        </button>
      )}

      <h2>Presupuesto</h2>
      <Campo etiqueta="Presupuesto máximo (USD)" ayuda="Para todo el viaje, sin contar el pasaje aéreo"
        error={errores.presupuestoMax}>
        <input type="number" min="1" step="50" value={solicitud.presupuestoMax}
          onChange={(e) => cambiar('presupuestoMax', e.target.value)} />
      </Campo>
    </>
  );
}

// Paso 2: pasajeros y datos de contacto
export function PasoPasajeros({ solicitud, cambiar, errores }) {
  // Un campo de edad por menor, hasta el máximo que acepta la API
  const cantidadMenores = Math.min(Math.max(Math.trunc(Number(solicitud.cantidadMenores)) || 0, 0), 20);
  const cambiarEdad = (i, edad) => {
    const edades = [...solicitud.edadesMenores];
    edades[i] = edad;
    cambiar('edadesMenores', edades);
  };

  return (
    <>
      <h2>¿Quiénes viajan?</h2>
      <div className="fila">
        <Campo etiqueta="Adultos" error={errores.cantidadAdultos}>
          <input type="number" min="1" max="20" value={solicitud.cantidadAdultos}
            onChange={(e) => cambiar('cantidadAdultos', e.target.value)} />
        </Campo>
        <Campo etiqueta="Menores" ayuda="Menores de 18 años" error={errores.cantidadMenores}>
          <input type="number" min="0" max="20" value={solicitud.cantidadMenores}
            onChange={(e) => cambiar('cantidadMenores', e.target.value)} />
        </Campo>
      </div>

      {/* Una edad por cada menor (opcional): la usa el agente para tarifas y actividades */}
      {cantidadMenores > 0 && (
        <fieldset className="campo-grupo">
          <legend className="campo-etiqueta">Edades de los menores (opcional)</legend>
          <div className="fila">
            {Array.from({ length: cantidadMenores }, (_, i) => (
              <Campo key={i} etiqueta={`Menor ${i + 1}`} error={errores[`edadesMenores.${i}`]}>
                <input type="number" min="0" max="17" step="1" inputMode="numeric" placeholder="Años"
                  value={solicitud.edadesMenores[i] ?? ''} onChange={(e) => cambiarEdad(i, e.target.value)} />
              </Campo>
            ))}
          </div>
        </fieldset>
      )}

      <h2>Tus datos de contacto</h2>
      <div className="fila">
        <Campo etiqueta="Nombre" error={errores.nombreCliente}>
          <input value={solicitud.nombreCliente} autoComplete="given-name"
            onChange={(e) => cambiar('nombreCliente', e.target.value)} />
        </Campo>
        <Campo etiqueta="Apellido" error={errores.apellidoCliente}>
          <input value={solicitud.apellidoCliente} autoComplete="family-name"
            onChange={(e) => cambiar('apellidoCliente', e.target.value)} />
        </Campo>
      </div>
      <Campo etiqueta="Correo electrónico" ayuda="Te enviamos ahí el código de seguimiento" error={errores.email}>
        <input type="email" value={solicitud.email} autoComplete="email"
          onChange={(e) => cambiar('email', e.target.value)} />
      </Campo>
    </>
  );
}

// Un control deslizante de 1 a 5 que muestra el valor elegido (HU-02, crit. 1)
function Deslizador({ etiqueta, izquierda, derecha, valor, alCambiar }) {
  return (
    <div className="deslizador">
      <span className="campo-etiqueta">{etiqueta}</span>
      <input type="range" min="1" max="5" step="1" value={valor} aria-label={etiqueta}
        onChange={(e) => alCambiar(Number(e.target.value))} />
      <div className="deslizador-extremos">
        <span>{izquierda}</span>
        <strong>{valor} de 5</strong>
        <span>{derecha}</span>
      </div>
    </div>
  );
}

// Un grupo de botones de opción o de casillas, con su título (el lector de pantalla lo lee como grupo)
function GrupoOpciones({ etiqueta, ayuda, children }) {
  return (
    <fieldset className="campo campo-grupo">
      <legend className="campo-etiqueta">{etiqueta}</legend>
      {ayuda && <span className="campo-ayuda">{ayuda}</span>}
      <div className="grupo-opciones">{children}</div>
    </fieldset>
  );
}

// Una lista de opciones cerradas, con "Sin preferencia" como primera opción
function Desplegable({ etiqueta, opciones, valor, alCambiar }) {
  return (
    <Campo etiqueta={etiqueta}>
      <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
        <option value="">Sin preferencia</option>
        {Object.entries(opciones).map(([clave, texto]) => <option key={clave} value={clave}>{texto}</option>)}
      </select>
    </Campo>
  );
}

// Preferencias del viaje: todas opcionales y plegadas, para no alargar el paso.
// No las usa el motor de ensamblaje: son para que el agente ajuste la propuesta.
function Preferencias({ solicitud, cambiar, errores }) {
  // El primer error de una preferencia que haya devuelto la API (la ciudad lo muestra en su campo)
  const errorPreferencia = Object.entries(errores)
    .find(([campo]) => campo !== 'ciudadSalida' && CAMPOS_PREFERENCIAS.some((c) => campo.startsWith(c)))?.[1];
  // Se abre sola si el cliente ya eligió algo (volvió con "Atrás") o si hay un error adentro
  const [abierta] = useState(() =>
    preferenciasElegidas(solicitud).length > 0 || Boolean(errorPreferencia || errores.ciudadSalida));

  const alternarAlojamiento = (tipo) => cambiar('tiposAlojamiento', solicitud.tiposAlojamiento.includes(tipo)
    ? solicitud.tiposAlojamiento.filter((t) => t !== tipo)
    : [...solicitud.tiposAlojamiento, tipo]);

  return (
    <details className="seccion-opcional" open={abierta}>
      <summary>
        Contanos más de tu viaje <span className="texto-suave">(opcional)</span>
        <span className="campo-ayuda">Ciudad de salida, pasaje aéreo, comidas, alojamiento y necesidades especiales</span>
      </summary>
      {errorPreferencia && <p className="campo-error">{errorPreferencia}</p>}

      <div className="fila">
        <Campo etiqueta="¿Desde qué ciudad salís?" error={errores.ciudadSalida}>
          <input value={solicitud.ciudadSalida} maxLength={100} autoComplete="address-level2"
            onChange={(e) => cambiar('ciudadSalida', e.target.value)} />
        </Campo>
        <Desplegable etiqueta="Motivo del viaje" opciones={MOTIVOS} valor={solicitud.motivoViaje}
          alCambiar={(v) => cambiar('motivoViaje', v)} />
      </div>

      <GrupoOpciones etiqueta="¿Necesitás pasaje aéreo?">
        {Object.entries(TRANSPORTE).map(([clave, texto]) => (
          <label key={clave} className="casilla">
            <input type="radio" name="necesitaAereo" value={clave} checked={solicitud.necesitaAereo === clave}
              onChange={() => cambiar('necesitaAereo', clave)} />
            <span>{texto}</span>
          </label>
        ))}
      </GrupoOpciones>

      <div className="fila">
        <Desplegable etiqueta="¿Qué tan flexibles son tus fechas?" opciones={FLEXIBILIDAD}
          valor={solicitud.flexibilidadFechas} alCambiar={(v) => cambiar('flexibilidadFechas', v)} />
        <Desplegable etiqueta="Comidas" opciones={REGIMENES} valor={solicitud.regimenComidas}
          alCambiar={(v) => cambiar('regimenComidas', v)} />
      </div>

      <GrupoOpciones etiqueta="Tipo de alojamiento que preferís">
        {Object.entries(ALOJAMIENTOS).map(([clave, texto]) => (
          <label key={clave} className="casilla">
            <input type="checkbox" checked={solicitud.tiposAlojamiento.includes(clave)}
              onChange={() => alternarAlojamiento(clave)} />
            <span>{texto}</span>
          </label>
        ))}
      </GrupoOpciones>

      <GrupoOpciones etiqueta="¿Hay algo que tengamos que tener en cuenta?"
        ayuda="Solo lo usa el agente para armar tu propuesta.">
        {Object.entries(NECESIDADES).map(([campo, texto]) => (
          <label key={campo} className="casilla">
            <input type="checkbox" checked={solicitud[campo]} onChange={(e) => cambiar(campo, e.target.checked)} />
            <span>{texto}</span>
          </label>
        ))}
      </GrupoOpciones>
    </details>
  );
}

// Paso 3: prioridades del cliente, preferencias opcionales y pedidos especiales
export function PasoPrioridades({ solicitud, cambiar, errores }) {
  return (
    <>
      <h2>¿Qué te importa más?</h2>
      <p className="texto-suave">Contanos qué preferís. Con esto ordenamos las opciones que te vamos a proponer.</p>
      <Deslizador
        etiqueta="Precio y categoría del alojamiento"
        izquierda="Prefiero gastar menos"
        derecha="Prefiero mejor categoría"
        valor={solicitud.prioridadPrecioConfort}
        alCambiar={(v) => cambiar('prioridadPrecioConfort', v)}
      />
      <Deslizador
        etiqueta="Ritmo del viaje"
        izquierda="Pocas actividades por día"
        derecha="Muchas actividades por día"
        valor={solicitud.prioridadRitmo}
        alCambiar={(v) => cambiar('prioridadRitmo', v)}
      />
      <Preferencias solicitud={solicitud} cambiar={cambiar} errores={errores} />
      <Campo
        etiqueta="¿Algo más que tengamos que saber? (opcional)"
        ayuda={`Por ejemplo: hotel con pileta, viajamos con un bebé. ${solicitud.comentarios.length}/500`}
        error={errores.comentarios}
      >
        <textarea rows="4" maxLength={500} value={solicitud.comentarios}
          onChange={(e) => cambiar('comentarios', e.target.value)} />
      </Campo>
    </>
  );
}

// Paso 4: resumen completo y consentimiento
export function PasoConfirmacion({ solicitud, cambiar, errores, destinos }) {
  const edades = edadesCargadas(solicitud);

  return (
    <>
      <h2>Revisá tu pedido</h2>
      <dl className="detalle">
        <dt>Destinos</dt>
        <dd>
          {solicitud.destinos.map((t, i) => (
            <div key={i}>
              {nombreDestino(destinos, t.idDestino)}: {formatearFecha(t.fechaDesde)} al {formatearFecha(t.fechaHasta)}{' '}
              ({plural(noches(t.fechaDesde, t.fechaHasta), 'noche', 'noches')})
            </div>
          ))}
        </dd>
        <dt>Pasajeros</dt>
        <dd>
          {plural(solicitud.cantidadAdultos, 'adulto', 'adultos')}
          {Number(solicitud.cantidadMenores) > 0 && ` y ${plural(solicitud.cantidadMenores, 'menor', 'menores')}`}
          {edades.length > 0 && ` (edades: ${edades.join(', ')})`}
        </dd>
        <dt>Presupuesto</dt>
        <dd>hasta {formatearDolares(Number(solicitud.presupuestoMax))}</dd>
        {/* Dentro de un <dl> van solo pares dt/dd: el Fragment no agrega nada al HTML */}
        {preferenciasElegidas(solicitud).map(([etiqueta, texto]) => (
          <Fragment key={etiqueta}>
            <dt>{etiqueta}</dt>
            <dd>{texto}</dd>
          </Fragment>
        ))}
        <dt>Prioridades</dt>
        <dd>Precio y categoría: {solicitud.prioridadPrecioConfort} de 5 · Ritmo: {solicitud.prioridadRitmo} de 5</dd>
        <dt>Contacto</dt>
        <dd>{solicitud.nombreCliente} {solicitud.apellidoCliente} · {solicitud.email}</dd>
        {solicitud.comentarios.trim() && (
          <>
            <dt>Comentarios</dt>
            <dd className="texto-con-saltos">{solicitud.comentarios}</dd>
          </>
        )}
      </dl>

      <label className="casilla">
        <input type="checkbox" checked={solicitud.consentimientoDatos}
          onChange={(e) => cambiar('consentimientoDatos', e.target.checked)} />
        <span>
          Acepto que mis datos se usen para armar la propuesta y que se almacenen en servidores
          fuera del país (Ley 25.326 y Decreto 1558/2001).
        </span>
      </label>
      {errores.consentimientoDatos && <p className="campo-error">{errores.consentimientoDatos}</p>}
    </>
  );
}

// El recuadro "Tu pedido", que se actualiza mientras el cliente completa los pasos
export function ResumenPedido({ solicitud, destinos }) {
  const tramos = solicitud.destinos.filter((t) => t.idDestino);
  const primero = solicitud.destinos[0];
  const ultimo = solicitud.destinos.at(-1);

  return (
    <aside className="tarjeta resumen">
      <h3>Tu pedido</h3>
      <dl>
        <dt>Destino</dt>
        <dd>{tramos.length ? tramos.map((t) => nombreDestino(destinos, t.idDestino)).join(' → ') : '—'}</dd>
        <dt>Fechas</dt>
        <dd>
          {primero.fechaDesde && ultimo.fechaHasta
            ? `${formatearFecha(primero.fechaDesde)} al ${formatearFecha(ultimo.fechaHasta)}`
            : '—'}
        </dd>
        <dt>Pasajeros</dt>
        <dd>
          {plural(solicitud.cantidadAdultos || 0, 'adulto', 'adultos')}
          {Number(solicitud.cantidadMenores) > 0 && ` y ${plural(solicitud.cantidadMenores, 'menor', 'menores')}`}
        </dd>
        <dt>Presupuesto</dt>
        <dd>{solicitud.presupuestoMax ? `hasta ${formatearDolares(Number(solicitud.presupuestoMax))}` : '—'}</dd>
      </dl>
    </aside>
  );
}