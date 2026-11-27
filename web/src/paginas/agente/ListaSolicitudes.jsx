import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useSesion } from '../../lib/contextoSesion.js';
import { formatearMomento } from '../../lib/formato.js';

const FILTROS = [
  ['', 'Todas'],
  ['RECIBIDA', 'Recibidas'],
  ['EN_ARMADO', 'En armado'],
  ['PROPUESTA_ENVIADA', 'Propuesta enviada'],
  ['DESESTIMADA', 'Desestimadas'],
];

// HU-10: las solicitudes, de la más antigua a la más reciente, con filtro por estado
export function ListaSolicitudes() {
  const { agente } = useSesion();
  const navegar = useNavigate();
  const [estado, setEstado] = useState('');
  const [solicitudes, setSolicitudes] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    agente.solicitudes(estado).then(setSolicitudes).catch((e) => setError(e.message));
  }, [agente, estado]);

  const abrir = (id) => navegar(`/agente/solicitudes/${id}`, { viewTransition: true });

  return (
    <>
      <div className="cabecera-solicitud">
        <h1>Solicitudes</h1>
        <search>
          <label className="filtro">
            <span className="campo-etiqueta">Estado</span>
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              {FILTROS.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </label>
        </search>
      </div>

      {error && <p className="alerta alerta-error">{error}</p>}

      {!solicitudes ? (
        <p className="texto-suave">Cargando…</p>
      ) : solicitudes.length === 0 ? (
        <p className="tarjeta texto-suave">No hay solicitudes {estado ? 'en este estado' : 'todavía'}.</p>
      ) : (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr><th>Código</th><th>Cliente</th><th>Destinos</th><th>Ingreso</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {solicitudes.map((s) => (
                // El código es un enlace de verdad (teclado, lector de pantalla, abrir en otra pestaña);
                // con el mouse se puede hacer clic en cualquier parte de la fila
                <tr key={s.id} className="fila-clic" onClick={(e) => !e.target.closest('a') && abrir(s.id)}>
                  <td><Link to={`/agente/solicitudes/${s.id}`} viewTransition><strong>{s.codigoSeguimiento}</strong></Link></td>
                  <td>{s.cliente}</td>
                  <td>{s.destinos.join(' → ')}</td>
                  <td>{formatearMomento(s.fechaIngreso)}</td>
                  <td><span className={`estado estado-${s.estado}`}>{s.estadoEtiqueta}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}