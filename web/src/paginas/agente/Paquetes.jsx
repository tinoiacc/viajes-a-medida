import { useEffect, useState } from 'react';
import { useSesion } from '../../lib/contextoSesion.js';
import { ACLARACIONES } from '../../lib/paquetes.js';
import { formatearFecha } from '../../lib/formato.js';
import { prepararImagen } from '../../lib/imagen.js';
import { Campo } from '../../componentes/Campo.jsx';
import { PrecioPaquete } from '../../componentes/PrecioPaquete.jsx';

const VACIO = {
  titulo: '', precio: '', moneda: 'USD', aclaracionPrecio: 'DESDE', informacion: '',
  viajeDesde: '', viajeHasta: '', mostrarHasta: '', publicado: true, imagen: '',
};

// Las fechas llegan como "2027-01-10T00:00:00.000Z"; el campo de fecha usa "2027-01-10"
const aCampoFecha = (fecha) => (fecha ? fecha.slice(0, 10) : '');

// Las imágenes de los paquetes ocultos no son públicas: el panel las pide con la sesión del agente
function useImagenPaquete(agente, paquete) {
  const [url, setUrl] = useState(null);
  const id = paquete?.id;
  const version = paquete?.fechaModificacion;

  useEffect(() => {
    if (!id) return undefined;
    let vigente = true;
    let objeto;
    agente.imagenPaquete(id)
      .then((archivo) => {
        if (!vigente) return;
        objeto = URL.createObjectURL(archivo);
        setUrl(objeto);
      })
      .catch(() => {}); // sin imagen: la fila se muestra igual
    return () => {
      vigente = false;
      if (objeto) URL.revokeObjectURL(objeto);
    };
  }, [agente, id, version]);

  return url;
}

// Publicado, oculto, o publicado pero pasado su último día (el cliente no lo ve)
function estadoDe(p) {
  if (!p.publicado) return { texto: 'Oculto', clase: 'estado-Baja' };
  if (p.vencido) return { texto: 'Vencido', clase: 'estado-Vencido' };
  return { texto: 'Publicado', clase: 'estado-Vigente' };
}

function Miniatura({ agente, paquete }) {
  const url = useImagenPaquete(agente, paquete);
  return url ? <img className="miniatura" src={url} alt="" /> : <span className="miniatura" />;
}

// Paquetes de la agencia: el agente los crea, los edita y elige si se publican
export function Paquetes() {
  const { agente } = useSesion();
  const [paquetes, setPaquetes] = useState(null); // null: todavía cargando
  const [enEdicion, setEnEdicion] = useState(null); // null: la lista; 'nuevo' o el paquete que se edita
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    agente.paquetes().then(setPaquetes).catch((e) => {
      setPaquetes([]);
      setError(e.message);
    });
  }, [agente]);

  function abrir(paquete) {
    setMensaje('');
    setEnEdicion(paquete);
    window.scrollTo({ top: 0 }); // el formulario arranca arriba, aunque el paquete estuviera al final de la lista
  }

  // La API devuelve el paquete guardado: se agrega o se reemplaza en la lista
  function alGuardar(paquete, esNuevo) {
    setPaquetes((lista) => (esNuevo ? [paquete, ...lista] : lista.map((p) => (p.id === paquete.id ? paquete : p))));
    setEnEdicion(null);
    setMensaje(esNuevo ? `Se creó el paquete "${paquete.titulo}".` : `Se guardaron los cambios de "${paquete.titulo}".`);
  }

  if (enEdicion) {
    return (
      <FormularioPaquete agente={agente} paquete={enEdicion === 'nuevo' ? null : enEdicion}
        alGuardar={alGuardar} alCancelar={() => setEnEdicion(null)} />
    );
  }

  return (
    <>
      <div className="cabecera-solicitud">
        <h1>Paquetes</h1>
        <button type="button" className="boton" onClick={() => abrir('nuevo')}>Nuevo paquete</button>
      </div>

      {error && <p className="alerta alerta-error">{error}</p>}
      {mensaje && <p className="alerta alerta-exito">{mensaje}</p>}

      {paquetes === null && <p className="texto-suave">Cargando…</p>}
      {paquetes?.length === 0 && !error && (
        <p className="tarjeta centrada">Todavía no hay paquetes cargados.</p>
      )}
      {paquetes?.length > 0 && (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr><th>Foto</th><th>Paquete</th><th>Precio</th><th>Mostrar hasta</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {paquetes.map((p) => {
                const estado = estadoDe(p);
                return (
                  <tr key={p.id} className={estado.texto === 'Publicado' ? '' : 'fila-baja'}>
                    <td><Miniatura agente={agente} paquete={p} /></td>
                    <td><strong>{p.titulo}</strong></td>
                    <td><PrecioPaquete paquete={p} /></td>
                    <td>{formatearFecha(p.mostrarHasta)}</td>
                    <td><span className={`estado ${estado.clase}`}>{estado.texto}</span></td>
                    <td className="acciones-fila">
                      <button type="button" className="boton-enlace enlace" onClick={() => abrir(p)}>Editar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="texto-suave">
        Un paquete <strong>vencido</strong> ya pasó su último día: el cliente no lo ve. Vuelve a mostrarse al
        cambiarle la fecha &quot;Mostrar hasta&quot;.
      </p>
    </>
  );
}

// El mismo formulario sirve para crear un paquete y para editarlo
function FormularioPaquete({ agente, paquete, alGuardar, alCancelar }) {
  const [datos, setDatos] = useState(paquete
    ? {
      ...paquete,
      aclaracionPrecio: paquete.aclaracionPrecio ?? '',
      viajeDesde: aCampoFecha(paquete.viajeDesde),
      viajeHasta: aCampoFecha(paquete.viajeHasta),
      mostrarHasta: aCampoFecha(paquete.mostrarHasta),
      imagen: '', // vacía: se mantiene la que ya tiene
    }
    : VACIO);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));

  // Prepara la imagen elegida (la achica si es grande): sirve para la vista previa y para enviarla a la API
  async function elegirImagen(archivo) {
    if (!archivo) return;
    try {
      cambiar('imagen', await prepararImagen(archivo));
      setErrores((e) => ({ ...e, imagen: undefined }));
    } catch (err) {
      setErrores((e) => ({ ...e, imagen: err.message }));
    }
  }

  async function guardar(evento) {
    evento.preventDefault();
    setErrores({});
    setGuardando(true);
    const cuerpo = {
      titulo: datos.titulo,
      precio: datos.precio === '' ? undefined : Number(datos.precio),
      moneda: datos.moneda,
      aclaracionPrecio: datos.aclaracionPrecio,
      informacion: datos.informacion,
      viajeDesde: datos.viajeDesde || null,
      viajeHasta: datos.viajeHasta || null,
      mostrarHasta: datos.mostrarHasta,
      publicado: datos.publicado,
      imagen: datos.imagen || undefined,
    };
    try {
      const guardado = paquete
        ? await agente.editarPaquete(paquete.id, cuerpo)
        : await agente.crearPaquete(cuerpo);
      alGuardar(guardado, !paquete);
    } catch (err) {
      setErrores(err.detalles.length
        ? Object.fromEntries(err.detalles.map((d) => [d.campo, d.mensaje]))
        : { general: err.message });
      setGuardando(false);
    }
  }

  const imagenGuardada = useImagenPaquete(agente, paquete);
  const vistaPrevia = datos.imagen || imagenGuardada;

  return (
    <form className="tarjeta" onSubmit={guardar}>
      <h1>{paquete ? 'Editar paquete' : 'Nuevo paquete'}</h1>

      <Campo etiqueta="Título" error={errores.titulo}>
        <input value={datos.titulo} maxLength={120} onChange={(e) => cambiar('titulo', e.target.value)} />
      </Campo>

      <div className="fila">
        <Campo etiqueta="Aclaración del precio">
          <select value={datos.aclaracionPrecio} onChange={(e) => cambiar('aclaracionPrecio', e.target.value)}>
            <option value="">Sin aclaración</option>
            {Object.entries(ACLARACIONES).map(([clave, texto]) => <option key={clave} value={clave}>{texto}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Moneda" error={errores.moneda}>
          <select value={datos.moneda} onChange={(e) => cambiar('moneda', e.target.value)}>
            <option value="USD">USD</option>
            <option value="ARS">ARS</option>
          </select>
        </Campo>
        <Campo etiqueta="Precio" error={errores.precio}>
          <input type="number" min="0.01" step="0.01" value={datos.precio}
            onChange={(e) => cambiar('precio', e.target.value)} />
        </Campo>
      </div>

      <Campo etiqueta="Imagen" ayuda="JPG, PNG o WEBP. Las fotos grandes se achican solas antes de subirlas"
        error={errores.imagen}>
        <input type="file" accept="image/jpeg,image/png,image/webp"
          onChange={(e) => elegirImagen(e.target.files[0])} />
      </Campo>
      {vistaPrevia && <img className="vista-previa" src={vistaPrevia} alt="Vista previa" />}

      <Campo
        etiqueta="Información"
        ayuda={`Pasajeros, qué incluye… Se muestra tal cual la escribís. ${datos.informacion.length}/3000`}
        error={errores.informacion}
      >
        <textarea rows="10" maxLength={3000} value={datos.informacion}
          onChange={(e) => cambiar('informacion', e.target.value)} />
      </Campo>

      <div className="fila">
        <Campo etiqueta="Inicio del viaje" error={errores.viajeDesde}
          ayuda="Opcional. El cliente ve las fechas del viaje y puede filtrar por ellas">
          <input type="date" value={datos.viajeDesde} onChange={(e) => cambiar('viajeDesde', e.target.value)} />
        </Campo>
        <Campo etiqueta="Fin del viaje" error={errores.viajeHasta}>
          <input type="date" min={datos.viajeDesde} value={datos.viajeHasta}
            onChange={(e) => cambiar('viajeHasta', e.target.value)} />
        </Campo>
        <Campo etiqueta="Mostrar hasta" error={errores.mostrarHasta}
          ayuda="El último día que se ve el paquete. El cliente no ve esta fecha">
          <input type="date" max={datos.viajeDesde} value={datos.mostrarHasta}
            onChange={(e) => cambiar('mostrarHasta', e.target.value)} />
        </Campo>
      </div>

      <label className="casilla">
        <input type="checkbox" checked={datos.publicado} onChange={(e) => cambiar('publicado', e.target.checked)} />
        <span>Publicado (se muestra en la página principal)</span>
      </label>

      {errores.general && <p className="alerta alerta-error">{errores.general}</p>}

      <div className="acciones">
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>Cancelar</button>
        <button className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}
