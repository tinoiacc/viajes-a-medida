import { useEffect, useState } from 'react';
import { useSesion } from '../../lib/contextoSesion.js';
import { formatearMomento } from '../../lib/formato.js';
import { Campo } from '../../componentes/Campo.jsx';

const pesos = (valor) => `$ ${valor.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;

// El tipo de cambio con el que el motor de precios pasa a dólares las tarifas en pesos.
// Cada carga queda guardada y vale la última; rige para las opciones que se armen o se recalculen después
export function TipoCambio() {
  const { agente } = useSesion();
  const [vigente, setVigente] = useState(undefined); // undefined: cargando; null: todavía no se cargó
  const [valor, setValor] = useState('');
  const [errorCampo, setErrorCampo] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    agente.tipoCambio().then(setVigente).catch((e) => setError(e.message));
  }, [agente]);

  async function guardar(evento) {
    evento.preventDefault();
    setErrorCampo('');
    setError('');
    setMensaje('');
    setGuardando(true);
    try {
      const nuevo = await agente.cargarTipoCambio(valor === '' ? undefined : Number(valor));
      setVigente(nuevo);
      setValor('');
      setMensaje(`Listo: 1 dólar = ${pesos(nuevo.pesosPorDolar)}. Rige para las opciones que se armen o se recalculen desde ahora.`);
    } catch (err) {
      if (err.detalles.length > 0) setErrorCampo(err.detalles[0].mensaje);
      else setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="tarjeta" onSubmit={guardar}>
      <h2>Tipo de cambio</h2>
      {vigente === null && (
        <p className="alerta alerta-aviso">
          Todavía no se cargó: sin él, el motor no puede pasar a dólares las tarifas en pesos ni armar opciones.
        </p>
      )}
      {vigente && (
        <p>
          1 dólar = <strong>{pesos(vigente.pesosPorDolar)}</strong>
          <span className="texto-suave"> · cargado el {formatearMomento(vigente.fecha)}</span>
        </p>
      )}
      <div className="fila fila-abajo">
        <Campo etiqueta="Pesos por dólar" error={errorCampo} angosto>
          <input type="number" min="0.01" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
        </Campo>
        <button type="submit" className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Actualizar'}</button>
      </div>
      {error && <p className="alerta alerta-error">{error}</p>}
      {mensaje && <p className="alerta alerta-exito">{mensaje}</p>}
    </form>
  );
}
