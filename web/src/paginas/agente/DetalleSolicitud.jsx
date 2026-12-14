import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useSesion } from '../../lib/contextoSesion.js';
import { formatearDolares, formatearMomento, plural } from '../../lib/formato.js';
import { preferenciasElegidas } from '../../lib/preferencias.js';
import { Confirmacion } from '../../componentes/Confirmacion.jsx';
import { OpcionAgente } from './OpcionAgente.jsx';
import { DatosPedidoAereo, OpcionesAereo } from './PedidoAereoAgente.jsx';
import { EtiquetaTipo } from '../../componentes/EtiquetaTipo.jsx';
import { DestinosPedidos } from './DestinosPedidos.jsx';

// El detalle de una solicitud y el armado de la propuesta (Figura 14 de la tesis).
// En un pedido de aéreo, en lugar del armado con el motor, el agente carga las opciones de vuelo
export function DetalleSolicitud() {
  const { id } = useParams();
  const { agente } = useSesion();
  const [detalle, setDetalle] = useState(null);
  const [avisos, setAvisos] = useState([]);
  const [resumen, setResumen] = useState(null); // lo que hizo el motor en el último armado
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null); // la pregunta antes de una acción importante

  useEffect(() => {
    agente.solicitud(id).then(setDetalle).catch((e) => setError(e.message));
  }, [agente, id]);

  // Ejecuta una acción del agente. Todas devuelven el detalle actualizado, que reemplaza al anterior
  const ejecutar = useCallback(async (accion) => {
    setError('');
    setOcupado(true);
    try {
      const nuevo = await accion();
      setDetalle(nuevo);
      return nuevo;
    } catch (e) {
      setError(e.detalles[0]?.mensaje ?? e.message);
      return null;
    } finally {
      setOcupado(false);
    }
  }, []);

  if (!detalle) {
    return error ? <p className="alerta alerta-error">{error}</p> : <p className="texto-suave">Cargando…</p>;
  }

  const editable = detalle.estado === 'EN_ARMADO';
  const vigentes = detalle.opciones.filter((o) => !o.descartada).length;
  const { aereo } = detalle; // null en un viaje completo
  // "Otro destino": hasta que el agente no le asigna uno del catálogo, el motor no puede armar
  const faltaAsignar = detalle.destinos.some((d) => !d.idDestino);

  // Muestra la pregunta en la página (con <dialog>, no el cartel del navegador) y, si el agente
  // acepta, ejecuta la acción. peligro: el botón de aceptar se ve en rojo
  function confirmar(mensaje, textoAceptar, accion, peligro = false) {
    setConfirmacion({ mensaje, textoAceptar, accion, peligro });
  }

  function aceptarConfirmacion() {
    const { accion } = confirmacion;
    setConfirmacion(null);
    accion();
  }

  // HU-15: cambio de estado, solo a los estados permitidos
  function cambiarEstado(estado) {
    const cambiar = () => ejecutar(() => agente.cambiarEstado(detalle.id, estado));
    if (estado === 'DESESTIMADA') {
      confirmar('¿Desestimar esta solicitud? Es un estado final y al cliente le llega un correo avisándole.',
        'Sí, desestimar', cambiar, true);
    } else {
      cambiar();
    }
  }

  // HU-11: armado automático de las opciones
  function armarOpciones() {
    const armar = async () => {
      const nuevo = await ejecutar(() => agente.armarOpciones(detalle.id));
      setAvisos(nuevo?.avisos ?? []);
      setResumen(nuevo?.resumen ?? null);
    };
    if (detalle.opciones.length > 0) {
      confirmar('Las opciones actuales, con sus ajustes, se reemplazan por las nuevas. ¿Continuar?',
        'Sí, volver a armar', armar);
    } else {
      armar();
    }
  }

  // HU-14, crit. 3: validar y enviar la propuesta
  function validar() {
    confirmar('¿Enviar la propuesta? El cliente va a poder ver las opciones y recibe un aviso por correo.',
      'Sí, enviar', async () => {
        const nuevo = await ejecutar(() => agente.cambiarEstado(detalle.id, 'PROPUESTA_ENVIADA'));
        // Si falló, los avisos del armado siguen a la vista
        if (nuevo) {
          setAvisos([]);
          setResumen(null);
        }
      });
  }

  return (
    <section>
      {confirmacion && (
        <Confirmacion mensaje={confirmacion.mensaje} textoAceptar={confirmacion.textoAceptar}
          peligro={confirmacion.peligro} alAceptar={aceptarConfirmacion} alCancelar={() => setConfirmacion(null)} />
      )}
      <Link to="/agente" className="volver" viewTransition>← Volver a las solicitudes</Link>

      <div className="cabecera-solicitud">
        <div>
          <h1>Solicitud {detalle.codigoSeguimiento} · {detalle.nombreCliente} {detalle.apellidoCliente}</h1>
          <EtiquetaTipo tipo={detalle.tipo} etiqueta={detalle.tipoEtiqueta} />
          <p className="texto-suave">
            Ingresó el {formatearMomento(detalle.fechaIngreso)} · último cambio {formatearMomento(detalle.fechaUltimoCambio)}
            {detalle.agente && ` · atiende ${detalle.agente.nombre}`}
          </p>
        </div>
        {/* HU-15, crit. 1 y 2: el estado actual y los estados a los que puede pasar */}
        <div className="cambio-estado">
          <span className={`estado estado-${detalle.estado}`}>{detalle.estadoEtiqueta}</span>
          {detalle.estadosPosibles
            .filter((e) => e.estado !== 'PROPUESTA_ENVIADA') // se envía con "Validar y enviar propuesta"
            .map((e) => (
              <button key={e.estado} type="button" disabled={ocupado} onClick={() => cambiarEstado(e.estado)}
                className={e.estado === 'DESESTIMADA' ? 'boton boton-peligro boton-chico' : 'boton boton-secundario boton-chico'}>
                {e.estado === 'DESESTIMADA' ? 'Desestimar' : `Pasar a ${e.etiqueta}`}
              </button>
            ))}
        </div>
      </div>

      {error && <p className="alerta alerta-error">{error}</p>}

      {/* HU-10 crit. 3 y HU-02 crit. 3: todos los datos del cliente, con sus prioridades */}
      {aereo
        ? <DatosPedidoAereo detalle={detalle} />
        : <DatosViaje detalle={detalle} editable={editable} agente={agente} ejecutar={ejecutar} />}

      {aereo ? (
        <OpcionesAereo detalle={detalle} editable={editable} ocupado={ocupado} ejecutar={ejecutar} alActualizar={setDetalle} />
      ) : (
        <div className="cabecera-solicitud seccion-opciones">
          <h2>Opciones</h2>
          {editable && (
            <button type="button" className="boton" disabled={ocupado || faltaAsignar} onClick={armarOpciones}>
              {detalle.opciones.length ? 'Volver a armar opciones' : 'Armar opciones'}
            </button>
          )}
        </div>
      )}

      {editable && faltaAsignar && (
        <p className="alerta alerta-aviso">
          El cliente pidió un destino que no está en la lista: asignale uno del catálogo (arriba, en Destinos) para armar las opciones.
        </p>
      )}

      {detalle.estado === 'RECIBIDA' && (
        <p className="alerta alerta-info">
          {aereo ? 'Pasá la solicitud a En armado para cargar las opciones de vuelo.' : 'Pasá la solicitud a En armado para armar las opciones.'}
        </p>
      )}
      {detalle.estado === 'PROPUESTA_ENVIADA' && (
        <p className="alerta alerta-info">La propuesta ya se envió al cliente. Para modificarla, pasala a En armado.</p>
      )}
      {detalle.estado === 'DESESTIMADA' && <p className="alerta alerta-info">La solicitud fue desestimada.</p>}

      {resumen && (
        <p className="alerta alerta-info">
          El motor comparó {plural(resumen.combinaciones, 'combinación', 'combinaciones')} de alojamientos
          ({resumen.dentroDelPresupuesto} dentro del presupuesto) y ordenó las opciones según las prioridades del cliente.
        </p>
      )}
      {avisos.map((aviso) => <p key={aviso} className="alerta alerta-aviso">{aviso}</p>)}

      {/* Las opciones de vuelo ya se muestran en OpcionesAereo */}
      {!aereo && (detalle.opciones.length === 0 ? (
        editable && <p className="texto-suave">Todavía no hay opciones armadas.</p>
      ) : (
        <div className="opciones-agente">
          {detalle.opciones.map((o) => (
            <OpcionAgente key={o.id} opcion={o} presupuesto={detalle.presupuestoMax}
              editable={editable} ocupado={ocupado} ejecutar={ejecutar} />
          ))}
        </div>
      ))}

      {editable && detalle.opciones.length > 0 && (
        <div className="validar">
          <p className="texto-suave">
            {vigentes === 0
              ? 'Todas las opciones están descartadas: recuperá al menos una para enviar la propuesta.'
              : `Se van a enviar ${plural(vigentes, 'opción', 'opciones')} al cliente.`}
          </p>
          <button type="button" className="boton" disabled={ocupado || vigentes === 0} onClick={validar}>
            Validar y enviar propuesta
          </button>
        </div>
      )}
    </section>
  );
}

// Viaje completo: los datos del cliente, con sus prioridades y preferencias
function DatosViaje({ detalle, editable, agente, ejecutar }) {
  const preferencias = preferenciasElegidas(detalle);
  return (
    <div className="tarjeta">
      <dl className="detalle grilla-datos">
        <div className="ancho-completo">
          <dt>Destinos</dt>
          <dd>
            <DestinosPedidos detalle={detalle} editable={editable} agente={agente} ejecutar={ejecutar} />
          </dd>
        </div>
        <div>
          <dt>Pasajeros</dt>
          <dd>
            {plural(detalle.cantidadAdultos, 'adulto', 'adultos')}
            {detalle.cantidadMenores > 0 && ` y ${plural(detalle.cantidadMenores, 'menor', 'menores')}`}
            {detalle.edadesMenores.length > 0 && ` (edades: ${detalle.edadesMenores.join(', ')})`}
          </dd>
        </div>
        <div>
          <dt>Presupuesto</dt>
          <dd>hasta {formatearDolares(detalle.presupuestoMax)}</dd>
        </div>
        <div>
          <dt>Prioridades del cliente</dt>
          <dd>Precio y categoría: {detalle.prioridadPrecioConfort} de 5 · Ritmo: {detalle.prioridadRitmo} de 5</dd>
        </div>
        <div>
          <dt>Contacto</dt>
          <dd>{detalle.email}</dd>
        </div>
      </dl>
      {/* Las preferencias no las usa el motor: el agente las tiene en cuenta al ajustar las opciones */}
      {preferencias.length > 0 && (
        <>
          <h3 className="titulo-preferencias">Preferencias del viaje</h3>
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
