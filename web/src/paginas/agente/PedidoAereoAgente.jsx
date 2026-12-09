import { Fragment, useState } from 'react';
import { useSesion } from '../../lib/contextoSesion.js';
import { formatearFecha, formatearMomento, formatearMonto, noches, plural, textoPasajeros } from '../../lib/formato.js';
import { EQUIPAJES, MAX_OPCIONES_AEREO, MODALIDADES, preferenciasDeVuelo } from '../../lib/aereo.js';
import { ItinerarioAereo } from '../../componentes/ItinerarioAereo.jsx';
import { CotizacionAereo } from './CotizacionAereo.jsx';

// Pedí tu aéreo: lo que pidió el cliente, como lo ve el agente en el detalle de la solicitud
export function DatosPedidoAereo({ detalle }) {
  const a = detalle.aereo;
  const preferencias = preferenciasDeVuelo(a);

  return (
    <div className="tarjeta">
      <dl className="detalle grilla-datos">
        <div className="ancho-completo">
          <dt>Vuelos · {MODALIDADES[a.modalidad]}</dt>
          <dd>
            {a.tramos.map((t, i) => {
              const anterior = a.tramos[i - 1];
              // Cuántas noches se queda entre un vuelo y el siguiente (si sale de donde llegó)
              const estadia = anterior && anterior.destino === t.origen
                ? ` (después de ${plural(noches(anterior.fecha, t.fecha), 'noche', 'noches')} en ${t.origen})`
                : '';
              return (
                <div key={t.orden}>
                  {t.orden}. {t.origen} <span className="texto-suave">({t.paisOrigen})</span> → {t.destino}{' '}
                  <span className="texto-suave">({t.paisDestino})</span>: {formatearFecha(t.fecha)}{estadia}
                </div>
              );
            })}
          </dd>
        </div>
        <div>
          <dt>Pasajeros</dt>
          <dd>
            {textoPasajeros(detalle.cantidadAdultos, detalle.cantidadMenores)}
            {detalle.edadesMenores.length > 0 && ` (edades: ${detalle.edadesMenores.join(', ')})`}
          </dd>
        </div>
        <div>
          <dt>Presupuesto</dt>
          <dd>{detalle.presupuestoMax ? `hasta ${formatearMonto(detalle.presupuestoMax, a.moneda)}` : 'Sin indicar'}</dd>
        </div>
        <div>
          <dt>Se cotiza en</dt>
          <dd>{a.moneda === 'USD' ? 'Dólares (viaje internacional)' : 'Pesos (viaje nacional)'}</dd>
        </div>
        <div>
          <dt>Contacto</dt>
          <dd>{detalle.email}</dd>
        </div>
      </dl>

      {preferencias.length > 0 && (
        <>
          <h3 className="titulo-preferencias">Lo que pidió el cliente</h3>
          <dl className="detalle grilla-datos">
            {preferencias.map(([etiqueta, texto]) => (
              <div key={etiqueta}>
                <dt>{etiqueta}</dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {detalle.comentarios && (
        <div className="comentarios">
          <strong>Comentarios del cliente</strong>
          <p>{detalle.comentarios}</p>
        </div>
      )}
    </div>
  );
}

// Una opción de vuelo como la ve el agente: además de lo que ve el cliente, el costo, la ganancia y la nota interna
function OpcionAereoAgente({ opcion, tramos, editable, ocupado, alEditar, alDescartar }) {
  return (
    <article className={`tarjeta opcion-agente${opcion.descartada ? ' descartada' : ''}`}>
      <div className="cabecera-opcion">
        <div>
          <span className="opcion-numero">Opción {opcion.orden}{opcion.descartada && ' · descartada'}</span>
          {opcion.etiqueta && <h3>{opcion.etiqueta}</h3>}
        </div>
        {editable && (
          <div className="cambio-estado">
            {!opcion.descartada && (
              <button type="button" className="boton boton-secundario boton-chico" disabled={ocupado} onClick={alEditar}>
                Editar
              </button>
            )}
            <button type="button" className="boton boton-secundario boton-chico" disabled={ocupado} onClick={alDescartar}>
              {opcion.descartada ? 'Recuperar' : 'Descartar opción'}
            </button>
          </div>
        )}
      </div>

      <ItinerarioAereo segmentos={opcion.segmentos} tramos={tramos} />

      <dl className="desglose">
        <dt>Equipaje incluido</dt><dd>{EQUIPAJES[opcion.equipaje]}</dd>
        <dt>Costo para la agencia</dt>
        <dd>{opcion.costoNeto ? formatearMonto(opcion.costoNeto, opcion.moneda) : 'sin cargar'}</dd>
        {opcion.ganancia !== null && (
          <>
            <dt>Ganancia</dt>
            <dd className={opcion.ganancia < 0 ? 'negativo' : undefined}>{formatearMonto(opcion.ganancia, opcion.moneda)}</dd>
          </>
        )}
        <dt>Válida hasta</dt>
        <dd className={opcion.vencida ? 'negativo' : undefined}>
          {formatearMomento(opcion.validaHasta)}{opcion.vencida && ' (vencida)'}
        </dd>
        <dt className="total">Precio para el cliente</dt>
        <dd className="total">{formatearMonto(opcion.precioFinal, opcion.moneda)}</dd>
      </dl>

      {opcion.vencida && !opcion.descartada && (
        <p className="alerta alerta-aviso">La tarifa venció: actualizá el precio y la validez, o descartala, antes de enviar la propuesta.</p>
      )}
      {opcion.comentarios && (
        <div className="comentarios">
          <strong>Comentario para el cliente</strong>
          <p>{opcion.comentarios}</p>
        </div>
      )}
      {opcion.notaInterna && (
        <div className="comentarios nota-interna">
          <strong>Nota interna (el cliente no la ve)</strong>
          <p>{opcion.notaInterna}</p>
        </div>
      )}
    </article>
  );
}

// Las opciones de vuelo del pedido: el agente las carga, las corrige y las descarta.
// alActualizar recibe el detalle actualizado que devuelve la API
export function OpcionesAereo({ detalle, editable, ocupado, ejecutar, alActualizar }) {
  const { agente } = useSesion();
  const [editando, setEditando] = useState(null); // null, 'nueva' o el id de la opción que se edita
  const vigentes = detalle.opciones.filter((o) => !o.descartada).length;
  const { tramos } = detalle.aereo;

  function guardado(nuevo) {
    alActualizar(nuevo);
    setEditando(null);
  }

  const formulario = (opcion) => (
    <CotizacionAereo detalle={detalle} opcion={opcion} alGuardar={guardado} alCancelar={() => setEditando(null)} />
  );

  return (
    <>
      <div className="cabecera-solicitud seccion-opciones">
        <h2>Opciones de vuelo</h2>
        {editable && editando === null && vigentes < MAX_OPCIONES_AEREO && (
          <button type="button" className="boton" disabled={ocupado} onClick={() => setEditando('nueva')}>
            + Agregar opción
          </button>
        )}
      </div>
      {editable && vigentes >= MAX_OPCIONES_AEREO && editando === null && (
        <p className="texto-suave">Ya hay {MAX_OPCIONES_AEREO} opciones vigentes: descartá alguna para cargar otra.</p>
      )}

      {editando === 'nueva' && formulario(null)}

      {detalle.opciones.length === 0 ? (
        editable && editando === null && (
          <p className="texto-suave">
            Todavía no hay opciones. Buscá los vuelos en tus portales y cargá cada opción con su precio y su validez.
          </p>
        )
      ) : (
        <div className="opciones-agente">
          {detalle.opciones.map((o) => (
            <Fragment key={o.id}>
              {editando === o.id ? formulario(o) : (
                <OpcionAereoAgente opcion={o} tramos={tramos} editable={editable && editando === null} ocupado={ocupado}
                  alEditar={() => setEditando(o.id)}
                  alDescartar={() => ejecutar(() => agente.descartar(o.id, !o.descartada))} />
              )}
            </Fragment>
          ))}
        </div>
      )}
    </>
  );
}
