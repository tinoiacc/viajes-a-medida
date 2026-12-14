import { useState } from 'react';
import { api } from '../../lib/api.js';
import { formatearFecha, noches, plural } from '../../lib/formato.js';
import { SelectorDestino } from '../../componentes/SelectorDestino.jsx';

// Los destinos del viaje en el detalle de la solicitud. Los que el cliente pidió fuera de la lista
// ("otro destino") se marcan, y con la solicitud En armado el agente les asigna un destino del catálogo:
// uno que ya existe o uno que crea en el momento. El motor arma las opciones con ese destino
export function DestinosPedidos({ detalle, editable, agente, ejecutar }) {
  const [asignando, setAsignando] = useState(null); // el destino pedido al que se le está eligiendo uno
  const [listas, setListas] = useState(null); // los destinos del catálogo y los países, al asignar el primero
  const [error, setError] = useState('');

  async function abrir(idTramo) {
    setError('');
    try {
      if (!listas) {
        const [destinos, paises] = await Promise.all([api.destinos(), api.paises()]);
        setListas({ destinos, paises });
      }
      setAsignando(idTramo);
    } catch (e) {
      setError(e.message);
    }
  }

  async function asignar(idTramo, idDestino) {
    const nuevo = await ejecutar(() => agente.asignarDestino(detalle.id, idTramo, Number(idDestino)));
    if (nuevo) setAsignando(null);
  }

  // Un destino recién creado se suma a la lista, por si hay que asignárselo también a otro
  const agregarDestino = (destino) => setListas((l) => ({ ...l, destinos: [...l.destinos, destino] }));

  return (
    <>
      {detalle.destinos.map((d) => (
        <div key={d.id} className="destino-pedido">
          <span>
            {d.destino}: {formatearFecha(d.fechaDesde)} al {formatearFecha(d.fechaHasta)}{' '}
            ({plural(noches(d.fechaDesde, d.fechaHasta), 'noche', 'noches')})
          </span>
          {d.otroDestino && !d.idDestino && <span className="etiqueta-otro">Otro destino: falta asignarlo</span>}
          {/* Ya asignado: si el destino del catálogo tiene otro nombre, se ve también lo que escribió el cliente */}
          {d.otroDestino && d.idDestino && d.destino !== d.otroDestino.ciudad && (
            <span className="texto-suave"> · el cliente escribió «{d.otroDestino.ciudad}»</span>
          )}
          {d.otroDestino && editable && asignando !== d.id && (
            <button type="button" className="boton-enlace enlace" onClick={() => abrir(d.id)}>
              {d.idDestino ? 'Cambiar' : 'Asignar destino'}
            </button>
          )}
          {asignando === d.id && (
            <div className="asignar-destino">
              <SelectorDestino agente={agente} destinos={listas.destinos} paises={listas.paises}
                etiqueta={`Destino del catálogo para «${d.otroDestino.ciudad}»`} valor={d.idDestino ?? ''}
                inicial={{ nombre: d.otroDestino.ciudad, provincia: '', pais: d.otroDestino.pais }}
                alElegir={(idDestino) => asignar(d.id, idDestino)} alCrear={agregarDestino}
                alCancelar={() => setAsignando(null)} />
            </div>
          )}
        </div>
      ))}
      {error && <p className="campo-error">{error}</p>}
    </>
  );
}
