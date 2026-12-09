import { Fragment, useState } from 'react';
import { useSesion } from '../../lib/contextoSesion.js';
import { aFechaHoraLocal, duracion, formatearFecha, formatearMonto } from '../../lib/formato.js';
import { EQUIPAJES } from '../../lib/aereo.js';
import { Campo } from '../../componentes/Campo.jsx';
import { SelectorBuscable } from '../../componentes/SelectorBuscable.jsx';

// Aerolíneas habituales, para completar más rápido (se puede escribir cualquier otra).
// Van en la lista desplegable de la página (SelectorBuscable en modo libre), no en la del navegador
const AEROLINEAS = [
  'Aerolíneas Argentinas', 'Flybondi', 'JetSMART', 'LATAM', 'GOL', 'Azul', 'Copa Airlines', 'Avianca',
  'American Airlines', 'United Airlines', 'Delta', 'Aeroméxico', 'Sky Airline', 'Arajet', 'Paranair', 'Boliviana de Aviación',
  'Iberia', 'Air Europa', 'Air France', 'KLM', 'Lufthansa', 'ITA Airways', 'Turkish Airlines', 'Emirates', 'Qatar Airways',
].map((a) => ({ valor: a, texto: a }));

const MAX_VUELOS_POR_TRAMO = 4; // hasta tres escalas, como en la API

// Un vuelo en el formulario: fecha y hora por separado (la fecha ya viene con la del tramo)
const vueloVacio = (tramo, origen, destino, fecha) => ({
  tramo, aerolinea: '', numeroVuelo: '', origen, destino,
  salidaFecha: fecha, salidaHora: '', llegadaFecha: fecha, llegadaHora: '',
});

// Un vuelo guardado, para editarlo. Los horarios llegan "como UTC" (son locales del aeropuerto): se toman tal cual
const vueloGuardado = (s) => ({
  tramo: s.tramo, aerolinea: s.aerolinea, numeroVuelo: s.numeroVuelo, origen: s.origen, destino: s.destino,
  salidaFecha: s.salida.slice(0, 10), salidaHora: s.salida.slice(11, 16),
  llegadaFecha: s.llegada.slice(0, 10), llegadaHora: s.llegada.slice(11, 16),
});

const fechaDelTramo = (t) => new Date(t.fecha).toISOString().slice(0, 10);

function datosIniciales(opcion, tramos) {
  if (opcion) {
    return {
      etiqueta: opcion.etiqueta ?? '',
      equipaje: opcion.equipaje,
      precio: String(opcion.precioFinal),
      costoNeto: opcion.costoNeto ? String(opcion.costoNeto) : '',
      validaHasta: aFechaHoraLocal(opcion.validaHasta),
      comentarios: opcion.comentarios ?? '',
      notaInterna: opcion.notaInterna ?? '',
      vuelos: opcion.segmentos.map(vueloGuardado),
    };
  }
  return {
    etiqueta: '',
    equipaje: '',
    precio: '',
    costoNeto: '',
    validaHasta: aFechaHoraLocal(Date.now() + 24 * 3600000), // las tarifas suelen valer un día
    comentarios: '',
    notaInterna: '',
    // Un vuelo directo por tramo, ya con las ciudades y la fecha que pidió el cliente
    vuelos: tramos.map((t) => vueloVacio(t.orden, t.origen, t.destino, fechaDelTramo(t))),
  };
}

// Validación en el navegador, con los mismos nombres de campo que usa la API ("segmentos.2.salida")
function validar(c) {
  const errores = {};
  c.vuelos.forEach((v, i) => {
    if (!v.aerolinea.trim()) errores[`segmentos.${i}.aerolinea`] = 'Indicá la aerolínea';
    if (!v.numeroVuelo.trim()) errores[`segmentos.${i}.numeroVuelo`] = 'Indicá el número';
    if (!v.origen.trim()) errores[`segmentos.${i}.origen`] = 'Indicá de dónde sale';
    if (!v.destino.trim()) errores[`segmentos.${i}.destino`] = 'Indicá a dónde llega';
    if (!v.salidaFecha || !v.salidaHora) errores[`segmentos.${i}.salida`] = 'Indicá el día y la hora';
    if (!v.llegadaFecha || !v.llegadaHora) errores[`segmentos.${i}.llegada`] = 'Indicá el día y la hora';
  });
  if (!c.equipaje) errores.equipaje = 'Indicá el equipaje que incluye la tarifa';
  if (!(Number(c.precio) > 0)) errores.precio = 'Ingresá el precio para el cliente';
  if (c.costoNeto !== '' && !(Number(c.costoNeto) > 0)) errores.costoNeto = 'El costo tiene que ser mayor a cero';
  if (!c.validaHasta || new Date(c.validaHasta) <= new Date()) errores.validaHasta = 'La validez tiene que ser una fecha futura';
  return errores;
}

// Pedí tu aéreo: el formulario donde el agente carga (o corrige) una opción de vuelo que cotizó por fuera.
// Por cada tramo del pedido, uno o más vuelos: si son varios, en el medio hay escalas
export function CotizacionAereo({ detalle, opcion, alGuardar, alCancelar }) {
  const { agente } = useSesion();
  const { tramos, moneda } = detalle.aereo;
  const [c, setDatos] = useState(() => datosIniciales(opcion, tramos));
  const [erroresApi, setErroresApi] = useState({}); // los que devolvió la API al guardar
  const [intentado, setIntentado] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Los errores se muestran después del primer intento de guardar y se recalculan con cada cambio
  const errores = intentado ? { ...erroresApi, ...validar(c) } : {};

  // Todo cambio pasa por acá: los errores que había devuelto la API ya no corresponden
  const setC = (cambio) => {
    setDatos(cambio);
    setErroresApi({});
  };
  const cambiar = (campo, valor) => setC((x) => ({ ...x, [campo]: valor }));

  // Cambiar un vuelo. Si cambia a dónde llega, el vuelo siguiente del mismo tramo sale de ahí (es la escala);
  // si cambia el día de salida y la llegada era el mismo día, la llegada lo acompaña
  function cambiarVuelo(i, campo, valor) {
    setC((x) => {
      const vuelos = x.vuelos.map((v, j) => {
        if (j === i) {
          const nuevo = { ...v, [campo]: valor };
          if (campo === 'salidaFecha' && v.llegadaFecha === v.salidaFecha) nuevo.llegadaFecha = valor;
          return nuevo;
        }
        if (campo === 'destino' && j === i + 1 && v.tramo === x.vuelos[i].tramo) return { ...v, origen: valor };
        return v;
      });
      return { ...x, vuelos };
    });
  }

  // Agrega una escala al final del tramo: el último vuelo ahora llega a la escala (a completar)
  // y el nuevo sale de ahí hacia el destino del tramo
  function agregarEscala(tramo) {
    setC((x) => {
      const ultimo = x.vuelos.findLastIndex((v) => v.tramo === tramo);
      const anterior = x.vuelos[ultimo];
      const nuevo = vueloVacio(tramo, '', anterior.destino, anterior.llegadaFecha);
      const vuelos = [...x.vuelos];
      vuelos[ultimo] = { ...anterior, destino: '' };
      vuelos.splice(ultimo + 1, 0, nuevo);
      return { ...x, vuelos };
    });
  }

  // Quita una escala: el vuelo anterior pasa a llegar a donde llegaba el que se quita
  function quitarVuelo(i) {
    setC((x) => {
      const vuelos = [...x.vuelos];
      vuelos[i - 1] = { ...vuelos[i - 1], destino: vuelos[i].destino };
      vuelos.splice(i, 1);
      return { ...x, vuelos };
    });
  }

  async function guardar(evento) {
    evento.preventDefault();
    setIntentado(true);
    setErrorGeneral('');
    if (Object.keys(validar(c)).length > 0) return;

    const datos = {
      etiqueta: c.etiqueta,
      equipaje: c.equipaje,
      precio: Number(c.precio),
      costoNeto: c.costoNeto === '' ? null : Number(c.costoNeto),
      validaHasta: new Date(c.validaHasta).toISOString(), // la validez es un momento: va con la zona horaria
      comentarios: c.comentarios,
      notaInterna: c.notaInterna,
      // Los horarios de los vuelos, en cambio, son los locales de cada aeropuerto: van sin zona horaria
      segmentos: c.vuelos.map((v) => ({
        tramo: v.tramo,
        aerolinea: v.aerolinea,
        numeroVuelo: v.numeroVuelo,
        origen: v.origen,
        destino: v.destino,
        salida: `${v.salidaFecha}T${v.salidaHora}`,
        llegada: `${v.llegadaFecha}T${v.llegadaHora}`,
      })),
    };

    setGuardando(true);
    try {
      alGuardar(opcion
        ? await agente.editarCotizacion(opcion.id, datos)
        : await agente.crearCotizacion(detalle.id, datos));
    } catch (e) {
      // Los errores por campo se marcan en su lugar; el resto, arriba del botón
      if (e.detalles?.length) setErroresApi(Object.fromEntries(e.detalles.map((d) => [d.campo, d.mensaje])));
      setErrorGeneral(e.detalles?.[0]?.mensaje ?? e.message);
    } finally {
      setGuardando(false);
    }
  }

  const ganancia = c.precio !== '' && c.costoNeto !== '' ? Number(c.precio) - Number(c.costoNeto) : null;

  return (
    <form className="tarjeta cotizacion-aereo" onSubmit={guardar} noValidate>
      <h3>{opcion ? `Editar la opción ${opcion.orden}` : 'Nueva opción de vuelo'}</h3>

      {tramos.map((t) => {
        const indices = c.vuelos.map((v, i) => (v.tramo === t.orden ? i : -1)).filter((i) => i >= 0);
        return (
          <fieldset key={t.orden} className="tramo">
            <legend>Tramo {t.orden}: {t.origen} → {t.destino} · {formatearFecha(t.fecha)}</legend>
            {indices.map((i, k) => {
              const v = c.vuelos[i];
              const error = (campo) => errores[`segmentos.${i}.${campo}`];
              const anterior = k > 0 ? c.vuelos[indices[k - 1]] : null;
              const espera = anterior && anterior.llegadaFecha && anterior.llegadaHora && v.salidaFecha && v.salidaHora
                ? duracion(`${anterior.llegadaFecha}T${anterior.llegadaHora}Z`, `${v.salidaFecha}T${v.salidaHora}Z`)
                : null;
              return (
                <Fragment key={i}>
                  {k > 0 && (
                    <p className="escala">Escala en {v.origen || '…'}{espera && !espera.startsWith('-') ? `: ${espera}` : ''}</p>
                  )}
                  <div className="vuelo-carga">
                    <div className="fila">
                      <Campo etiqueta="Aerolínea" error={error('aerolinea')}>
                        <SelectorBuscable libre opciones={AEROLINEAS} valor={v.aerolinea} maxLength={60}
                          placeholder="Elegí o escribí la aerolínea" alCambiar={(a) => cambiarVuelo(i, 'aerolinea', a)} />
                      </Campo>
                      <Campo etiqueta="N.º de vuelo" error={error('numeroVuelo')}>
                        <input value={v.numeroVuelo} maxLength={10} placeholder="AR 1302"
                          onChange={(e) => cambiarVuelo(i, 'numeroVuelo', e.target.value)} />
                      </Campo>
                      <Campo etiqueta="Sale de" error={error('origen')}>
                        {/* Después de una escala, sale de donde llegó el vuelo anterior: no se escribe dos veces */}
                        <input value={v.origen} maxLength={100} readOnly={k > 0}
                          onChange={(e) => cambiarVuelo(i, 'origen', e.target.value)} />
                      </Campo>
                      <Campo etiqueta={k < indices.length - 1 ? 'Llega a (escala)' : 'Llega a'} error={error('destino')}>
                        <input value={v.destino} maxLength={100}
                          onChange={(e) => cambiarVuelo(i, 'destino', e.target.value)} />
                      </Campo>
                    </div>
                    <div className="fila">
                      <Campo etiqueta="Salida (hora local)" error={error('salida')}>
                        <div className="fecha-hora">
                          <input type="date" aria-label="Día de salida" value={v.salidaFecha}
                            onChange={(e) => cambiarVuelo(i, 'salidaFecha', e.target.value)} />
                          <input type="time" aria-label="Hora de salida" value={v.salidaHora}
                            onChange={(e) => cambiarVuelo(i, 'salidaHora', e.target.value)} />
                        </div>
                      </Campo>
                      <Campo etiqueta="Llegada (hora local)" error={error('llegada')}>
                        <div className="fecha-hora">
                          <input type="date" aria-label="Día de llegada" value={v.llegadaFecha}
                            onChange={(e) => cambiarVuelo(i, 'llegadaFecha', e.target.value)} />
                          <input type="time" aria-label="Hora de llegada" value={v.llegadaHora}
                            onChange={(e) => cambiarVuelo(i, 'llegadaHora', e.target.value)} />
                        </div>
                      </Campo>
                    </div>
                    {k > 0 && (
                      <button type="button" className="boton-enlace" onClick={() => quitarVuelo(i)}>Quitar esta escala</button>
                    )}
                  </div>
                </Fragment>
              );
            })}
            {indices.length < MAX_VUELOS_POR_TRAMO && (
              <button type="button" className="boton boton-secundario boton-chico" onClick={() => agregarEscala(t.orden)}>
                + Agregar escala
              </button>
            )}
          </fieldset>
        );
      })}

      <div className="fila">
        <Campo etiqueta="Etiqueta (opcional)" ayuda="Por ejemplo: Más económica, Sin escalas" error={errores.etiqueta}>
          <input value={c.etiqueta} maxLength={40} onChange={(e) => cambiar('etiqueta', e.target.value)} />
        </Campo>
        <Campo etiqueta="Equipaje que incluye" error={errores.equipaje}>
          <select value={c.equipaje} onChange={(e) => cambiar('equipaje', e.target.value)}>
            <option value="">Elegí</option>
            {Object.entries(EQUIPAJES).map(([clave, texto]) => <option key={clave} value={clave}>{texto}</option>)}
          </select>
        </Campo>
      </div>
      <div className="fila">
        <Campo etiqueta={`Precio para el cliente (${moneda})`} ayuda="Total para todos los pasajeros, con impuestos" error={errores.precio}>
          <input type="number" min="1" step="0.01" value={c.precio} onChange={(e) => cambiar('precio', e.target.value)} />
        </Campo>
        <Campo etiqueta={`Costo para la agencia (${moneda}, opcional)`} error={errores.costoNeto}
          ayuda={ganancia === null ? 'Solo lo ven los agentes' : `Ganancia: ${formatearMonto(ganancia, moneda)}`}>
          <input type="number" min="1" step="0.01" value={c.costoNeto} onChange={(e) => cambiar('costoNeto', e.target.value)} />
        </Campo>
        <Campo etiqueta="Tarifa válida hasta" ayuda="Pasada esta fecha, el cliente ve la opción como vencida" error={errores.validaHasta}>
          <input type="datetime-local" value={c.validaHasta} onChange={(e) => cambiar('validaHasta', e.target.value)} />
        </Campo>
      </div>
      <Campo etiqueta="Comentarios para el cliente (opcional)" ayuda={`Los ve el cliente con la opción. ${c.comentarios.length}/500`}
        error={errores.comentarios}>
        <textarea rows="2" maxLength={500} value={c.comentarios} onChange={(e) => cambiar('comentarios', e.target.value)} />
      </Campo>
      <Campo etiqueta="Nota interna (opcional)" ayuda={`Solo la ven los agentes: dónde se cotizó, condiciones de la tarifa… ${c.notaInterna.length}/500`}
        error={errores.notaInterna}>
        <textarea rows="2" maxLength={500} value={c.notaInterna} onChange={(e) => cambiar('notaInterna', e.target.value)} />
      </Campo>

      {errorGeneral && <p className="alerta alerta-error">{errorGeneral}</p>}
      <div className="acciones">
        <button type="button" className="boton boton-secundario" onClick={alCancelar} disabled={guardando}>Cancelar</button>
        <button className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar opción'}</button>
      </div>
    </form>
  );
}
