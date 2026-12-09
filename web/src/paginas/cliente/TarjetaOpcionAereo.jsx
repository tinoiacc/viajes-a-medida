import { formatearMomento, formatearMonto } from '../../lib/formato.js';
import { EQUIPAJES } from '../../lib/aereo.js';
import { ItinerarioAereo } from '../../componentes/ItinerarioAereo.jsx';

// Una opción de vuelo, como la ve el cliente: los vuelos con sus escalas, lo que incluye, el precio y hasta
// cuándo vale (las tarifas aéreas cambian seguido)
export function TarjetaOpcionAereo({ opcion, tramos, elegida, alElegir }) {
  return (
    <article className={`tarjeta tarjeta-opcion${elegida ? ' elegida' : ''}`}>
      <span className="opcion-numero">Opción {opcion.orden}</span>
      {opcion.etiqueta && <h3>{opcion.etiqueta}</h3>}

      <ItinerarioAereo segmentos={opcion.segmentos} tramos={tramos} />
      <p className="texto-suave">Equipaje incluido: {EQUIPAJES[opcion.equipaje]}</p>

      {opcion.comentarios && (
        <div className="comentarios">
          <strong>Comentario del agente</strong>
          <p>{opcion.comentarios}</p>
        </div>
      )}

      <p className="precio">{formatearMonto(opcion.precioFinal, opcion.moneda)}</p>
      <p className="texto-suave">Precio final para todos los pasajeros, con impuestos</p>
      <p className={`validez${opcion.vencida ? ' vencida' : ''}`}>
        {opcion.vencida
          ? `Esta tarifa venció el ${formatearMomento(opcion.validaHasta)}: escribinos y te la actualizamos`
          : `Tarifa válida hasta el ${formatearMomento(opcion.validaHasta)}`}
      </p>

      <div className="acciones-opcion">
        <button type="button" className="boton" onClick={alElegir} aria-pressed={elegida}>
          {elegida ? 'Opción elegida ✓' : 'Elegir esta opción'}
        </button>
      </div>
    </article>
  );
}
