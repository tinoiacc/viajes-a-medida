import { useEffect, useState } from 'react';
import { estrellas, formatearFecha } from '../../lib/formato.js';
import { Campo } from '../../componentes/Campo.jsx';

const ETIQUETA_TIPO = { Alojamiento: 'Alojamiento', Traslado: 'Traslado', Excursion: 'Excursión', Adicional: 'Adicional' };
const ESTADOS = ['Vigente', 'Vencido', 'Baja'];

// Las fechas llegan como "2026-11-01T00:00:00.000Z"; el campo de fecha usa "2026-11-01"
const aCampoFecha = (fecha) => String(fecha).slice(0, 10);

// HU-09: mantenimiento del catálogo. Lista los servicios con su estado,
// permite editar la tarifa y la vigencia, y dar de baja o reactivar un servicio.
export function Mantenimiento({ agente, proveedores, destinos }) {
  const [idProveedor, setIdProveedor] = useState('');
  const [idDestino, setIdDestino] = useState('');
  const [estado, setEstado] = useState('');
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [enEdicion, setEnEdicion] = useState(null); // id de la tarifa que se está editando

  // Trae el listado cada vez que cambia el proveedor o el destino elegido
  useEffect(() => {
    let vigente = true;
    agente.mantenimiento(idProveedor, idDestino)
      .then((lista) => { if (vigente) { setServicios(lista); setError(''); } })
      .catch((e) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [agente, idProveedor, idDestino]);

  // La API devuelve el servicio ya actualizado: se reemplaza en la lista
  const actualizar = (servicio) => setServicios((lista) => lista.map((s) => (s.id === servicio.id ? servicio : s)));

  async function guardarTarifa(idTarifa, datos) {
    const servicio = await agente.editarTarifa(idTarifa, datos);
    actualizar(servicio);
    setEnEdicion(null);
    setMensaje(`Se actualizó la tarifa de "${servicio.nombre}".`);
  }

  async function cambiarEstado(servicio, activo) {
    setError('');
    setMensaje('');
    try {
      actualizar(await agente.cambiarEstadoServicio(servicio.id, activo));
      setMensaje(activo
        ? `"${servicio.nombre}" volvió a estar activo.`
        : `"${servicio.nombre}" se dio de baja: ya no se usa en los armados.`);
    } catch (e) {
      setError(e.message);
    }
  }

  // El filtro por estado se aplica sobre lo que ya se trajo
  const visibles = estado ? servicios.filter((s) => s.estado === estado) : servicios;

  return (
    <>
      <div className="tarjeta fila">
        <Campo etiqueta="Proveedor">
          <select value={idProveedor} onChange={(e) => setIdProveedor(e.target.value)}>
            <option value="">Todos</option>
            {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Destino">
          <select value={idDestino} onChange={(e) => setIdDestino(e.target.value)}>
            <option value="">Todos</option>
            {destinos.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Estado">
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </Campo>
      </div>

      {error && <p className="alerta alerta-error">{error}</p>}
      {mensaje && <p className="alerta alerta-exito">{mensaje}</p>}

      {cargando && <p className="texto-suave">Cargando el catálogo…</p>}
      {!cargando && visibles.length === 0 && (
        <p className="tarjeta centrada">No hay servicios para mostrar con esos filtros.</p>
      )}

      {visibles.length > 0 && (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr><th>Servicio</th><th>Tarifa neta y vigencia</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              {visibles.map((s) => (
                <tr key={s.id} className={s.activo ? '' : 'fila-baja'}>
                  <td>
                    <strong>{s.nombre}</strong> {estrellas(s.categoria)}
                    <br />
                    <span className="texto-suave">{ETIQUETA_TIPO[s.tipo]} · {s.proveedor} · {s.destino}</span>
                  </td>
                  <td>
                    <ul className="lista-tarifas">
                      {s.tarifas.map((t) => (
                        <li key={t.id}>
                          {enEdicion === t.id
                            ? <EdicionTarifa tarifa={t} alGuardar={guardarTarifa} alCancelar={() => setEnEdicion(null)} />
                            : (
                              <span className={t.vencida ? 'tarifa-vencida' : ''}>
                                {t.moneda} {t.montoNeto.toLocaleString('es-AR')}
                                {s.tipo === 'Alojamiento' && ` · base ${t.baseOcupacion}`}
                                {' · '}{formatearFecha(t.vigenciaDesde)} al {formatearFecha(t.vigenciaHasta)}
                                {t.vencida && ' (vencida)'}{' '}
                                <button type="button" className="boton-enlace enlace"
                                  onClick={() => { setMensaje(''); setEnEdicion(t.id); }}>Editar</button>
                              </span>
                            )}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td><span className={`estado estado-${s.estado}`}>{s.estado}</span></td>
                  <td className="acciones-fila">
                    {s.activo
                      ? <button type="button" className="boton-enlace" onClick={() => cambiarEstado(s, false)}>Dar de baja</button>
                      : <button type="button" className="boton-enlace enlace" onClick={() => cambiarEstado(s, true)}>Reactivar</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// Criterio 1 de HU-09: edición del monto y de la vigencia de una tarifa, en la misma fila
function EdicionTarifa({ tarifa, alGuardar, alCancelar }) {
  const [datos, setDatos] = useState({
    montoNeto: tarifa.montoNeto,
    vigenciaDesde: aCampoFecha(tarifa.vigenciaDesde),
    vigenciaHasta: aCampoFecha(tarifa.vigenciaHasta),
  });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));

  async function guardar(evento) {
    evento.preventDefault();
    setErrores({});
    setGuardando(true);
    try {
      await alGuardar(tarifa.id, {
        montoNeto: datos.montoNeto === '' ? undefined : Number(datos.montoNeto),
        vigenciaDesde: datos.vigenciaDesde,
        vigenciaHasta: datos.vigenciaHasta,
      });
    } catch (err) {
      // Los errores de validación vienen por campo, igual que en la carga manual
      setErrores(err.detalles?.length
        ? Object.fromEntries(err.detalles.map((d) => [d.campo, d.mensaje]))
        : { general: err.message });
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar}>
      <div className="edicion-tarifa">
        <Campo etiqueta={`Tarifa neta (${tarifa.moneda})`} error={errores.montoNeto}>
          <input type="number" min="0" step="0.01" value={datos.montoNeto}
            onChange={(e) => cambiar('montoNeto', e.target.value)} />
        </Campo>
        <Campo etiqueta="Vigente desde" error={errores.vigenciaDesde}>
          <input type="date" value={datos.vigenciaDesde} onChange={(e) => cambiar('vigenciaDesde', e.target.value)} />
        </Campo>
        <Campo etiqueta="Vigente hasta" error={errores.vigenciaHasta}>
          <input type="date" value={datos.vigenciaHasta} onChange={(e) => cambiar('vigenciaHasta', e.target.value)} />
        </Campo>
        <button className="boton boton-chico" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="boton boton-secundario boton-chico" onClick={alCancelar}>Cancelar</button>
      </div>
      {errores.general && <p className="campo-error">{errores.general}</p>}
    </form>
  );
}
