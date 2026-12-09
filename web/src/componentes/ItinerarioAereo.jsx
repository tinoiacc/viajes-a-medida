import { Fragment } from 'react';
import { duracion, formatearDiaHora, formatearHora, plural } from '../lib/formato.js';
import { vuelosPorTramo } from '../lib/aereo.js';

// La llegada lleva el día solo si no es el mismo de la salida (vuelos nocturnos)
const mismoDia = (a, b) => new Date(a).toISOString().slice(0, 10) === new Date(b).toISOString().slice(0, 10);

// Los vuelos de una opción, tramo por tramo, con cada escala y cuánto se espera en ella.
// Lo usan el cliente (seguimiento) y el agente (panel). tramos: los del pedido, para el título de cada tramo
export function ItinerarioAereo({ segmentos, tramos = [] }) {
  return (
    <ol className="itinerario">
      {vuelosPorTramo(segmentos).map(({ tramo, vuelos }) => {
        const pedido = tramos.find((t) => t.orden === tramo);
        const escalas = vuelos.length - 1;
        return (
          <li key={tramo} className="itinerario-tramo">
            <div className="itinerario-cabecera">
              <strong>{pedido ? `${pedido.origen} → ${pedido.destino}` : `Tramo ${tramo}`}</strong>
              <span className="etiqueta-escalas">{escalas === 0 ? 'Directo' : plural(escalas, 'escala', 'escalas')}</span>
            </div>
            <ul className="vuelos">
              {vuelos.map((v, i) => (
                <Fragment key={i}>
                  {i > 0 && (
                    <li className="escala">Escala en {v.origen}: {duracion(vuelos[i - 1].llegada, v.salida)}</li>
                  )}
                  <li className="vuelo">
                    <span className="vuelo-numero">{v.aerolinea} · {v.numeroVuelo}</span>
                    <span>
                      <strong>{formatearDiaHora(v.salida)}</strong> {v.origen}
                      {' → '}
                      <strong>{mismoDia(v.salida, v.llegada) ? formatearHora(v.llegada) : formatearDiaHora(v.llegada)}</strong> {v.destino}
                    </span>
                  </li>
                </Fragment>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
