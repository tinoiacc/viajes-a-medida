import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { useSesion } from '../../lib/contextoSesion.js';
import { estrellas, formatearFecha, plural } from '../../lib/formato.js';
import { Campo } from '../../componentes/Campo.jsx';
import { SelectorBuscable } from '../../componentes/SelectorBuscable.jsx';
import { Mantenimiento } from './Mantenimiento.jsx';

// Enter para confirmar, salvo el que cierra un carácter a medio componer (acentos, teclados asiáticos)
const esEnter = (e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229;

const TIPOS = [['Alojamiento', 'Alojamiento'], ['Traslado', 'Traslado'], ['Excursion', 'Excursión'], ['Adicional', 'Adicional']];
const AYUDA_TARIFA = {
  Alojamiento: 'Por noche y por habitación',
  Traslado: 'Por persona',
  Excursion: 'Por persona',
  Adicional: 'Por unidad (la cantidad se define al armar la propuesta)',
};
const VACIO = {
  idProveedor: '', idDestino: '', tipo: 'Alojamiento', nombre: '', categoria: '',
  montoNeto: '', moneda: 'USD', baseOcupacion: 2, vigenciaDesde: '', vigenciaHasta: '',
};
const PLANTILLA =
  'tipo,destino,servicio,categoria,tarifa_neta,moneda,base,vigencia_desde,vigencia_hasta,provincia,pais\n' +
  'Alojamiento,San Carlos de Bariloche,Hotel de ejemplo,4,150.00,USD,2,2026-11-01,2027-03-31,Río Negro,Argentina\n';

// HU-08: carga del catálogo, a mano o con la plantilla estándar. HU-09: su mantenimiento
export function Catalogo() {
  const { agente } = useSesion();
  const [vista, setVista] = useState('manual');
  const [proveedores, setProveedores] = useState([]);
  const [destinos, setDestinos] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([agente.proveedores(), api.destinos()])
      .then(([p, d]) => { setProveedores(p); setDestinos(d); })
      .catch((e) => setError(e.message));
  }, [agente]);

  // Un proveedor recién creado se suma a la lista, en orden alfabético
  const agregarProveedor = (proveedor) =>
    setProveedores((lista) => [...lista, proveedor].sort((a, b) => a.nombre.localeCompare(b.nombre)));
  const agregarDestino = (destino) =>
    setDestinos((lista) => [...lista, destino].sort((a, b) => a.nombre.localeCompare(b.nombre)));
  // Después de una importación que creó destinos, se vuelve a pedir la lista: así aparecen también
  // en la carga manual y en los filtros del mantenimiento sin recargar la página
  const recargarDestinos = () => api.destinos().then(setDestinos).catch((e) => setError(e.message));

  return (
    <>
      <h1>Catálogo de servicios</h1>
      <div className="pestanas pestanas-secundarias">
        <button type="button" className={vista === 'manual' ? 'active' : ''} onClick={() => setVista('manual')}>
          Carga manual
        </button>
        <button type="button" className={vista === 'importar' ? 'active' : ''} onClick={() => setVista('importar')}>
          Importar CSV
        </button>
        <button type="button" className={vista === 'mantenimiento' ? 'active' : ''} onClick={() => setVista('mantenimiento')}>
          Mantenimiento
        </button>
      </div>
      {error && <p className="alerta alerta-error">{error}</p>}
      {vista === 'manual' && (
        <CargaManual agente={agente} proveedores={proveedores} destinos={destinos}
          alCrearProveedor={agregarProveedor} alCrearDestino={agregarDestino} />
      )}
      {vista === 'importar' && (
        <ImportarCsv agente={agente} proveedores={proveedores} alCrearProveedor={agregarProveedor}
          alCrearDestinos={recargarDestinos} />
      )}
      {vista === 'mantenimiento' && <Mantenimiento agente={agente} proveedores={proveedores} destinos={destinos} />}
    </>
  );
}

// Carga manual rápida: "Guardar y cargar otro" conserva todo salvo el servicio y su precio
function CargaManual({ agente, proveedores, destinos, alCrearProveedor, alCrearDestino }) {
  const [datos, setDatos] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [existentes, setExistentes] = useState([]);
  const [cargados, setCargados] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  const refNombre = useRef(null);

  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));

  // Autocompletado: los servicios que ya existen de ese proveedor en ese destino
  useEffect(() => {
    if (!datos.idProveedor || !datos.idDestino) return;
    agente.servicios(datos.idProveedor, datos.idDestino).then(setExistentes).catch(() => setExistentes([]));
  }, [agente, datos.idProveedor, datos.idDestino]);

  // Al elegir el proveedor, se sugiere la moneda en la que trabaja.
  // Si se acaba de crear, llega el proveedor entero porque todavía no está en la lista
  function elegirProveedor(id, proveedor = proveedores.find((p) => String(p.id) === id)) {
    setDatos((d) => ({ ...d, idProveedor: id, moneda: proveedor?.monedaOperacion ?? d.moneda }));
  }

  // La base de ocupación y la categoría solo aplican al alojamiento
  function elegirTipo(tipo) {
    setDatos((d) => ({
      ...d, tipo,
      baseOcupacion: tipo === 'Alojamiento' ? 2 : 1,
      categoria: tipo === 'Alojamiento' ? d.categoria : '',
    }));
  }

  // Si se elige un servicio existente, se completan su tipo y su categoría
  function cambiarNombre(nombre) {
    const existente = existentes.find((s) => s.nombre === nombre);
    setDatos((d) => existente
      ? { ...d, nombre, tipo: existente.tipo, categoria: existente.categoria ?? '', baseOcupacion: existente.tipo === 'Alojamiento' ? d.baseOcupacion : 1 }
      : { ...d, nombre });
  }

  async function guardar(evento) {
    evento.preventDefault();
    setMensaje('');
    setErrores({});
    setGuardando(true);
    try {
      const respuesta = await agente.cargarServicio({
        idProveedor: Number(datos.idProveedor) || undefined,
        idDestino: Number(datos.idDestino) || undefined,
        tipo: datos.tipo,
        nombre: datos.nombre,
        categoria: datos.tipo === 'Alojamiento' && datos.categoria ? String(datos.categoria) : null,
        montoNeto: datos.montoNeto === '' ? undefined : Number(datos.montoNeto),
        moneda: datos.moneda,
        baseOcupacion: Number(datos.baseOcupacion),
        vigenciaDesde: datos.vigenciaDesde,
        vigenciaHasta: datos.vigenciaHasta,
      });

      setCargados((lista) => [{ ...datos, id: respuesta.idTarifa, nuevo: respuesta.servicioNuevo }, ...lista]);
      setMensaje(respuesta.servicioNuevo
        ? `"${datos.nombre}" se agregó al catálogo.`
        : `Se agregó una tarifa nueva a "${datos.nombre}".`);

      // Guardar y cargar otro: quedan proveedor, destino, tipo, moneda, base y vigencias
      setDatos((d) => ({ ...d, nombre: '', categoria: '', montoNeto: '' }));
      refNombre.current?.focus();
      agente.servicios(datos.idProveedor, datos.idDestino).then(setExistentes).catch(() => {});
    } catch (err) {
      setErrores(err.detalles.length
        ? Object.fromEntries(err.detalles.map((d) => [d.campo, d.mensaje]))
        : { general: err.message });
    } finally {
      setGuardando(false);
    }
  }

  const nombreProveedor = (id) => proveedores.find((p) => String(p.id) === String(id))?.nombre ?? '';
  const nombreDestino = (id) => destinos.find((d) => String(d.id) === String(id))?.nombre ?? '';

  return (
    <>
      <form className="tarjeta" onSubmit={guardar}>
        <div className="fila">
          <SelectorProveedor agente={agente} proveedores={proveedores} valor={datos.idProveedor}
            error={errores.idProveedor} alElegir={elegirProveedor} alCrear={alCrearProveedor} />
          <SelectorDestino agente={agente} destinos={destinos} valor={datos.idDestino} error={errores.idDestino}
            alElegir={(id) => cambiar('idDestino', id)} alCrear={alCrearDestino} />
        </div>

        <div className="campo">
          <span className="campo-etiqueta">Tipo de servicio</span>
          <div className="selector-tipo">
            {TIPOS.map(([valor, texto]) => (
              <button key={valor} type="button" onClick={() => elegirTipo(valor)}
                className={datos.tipo === valor ? 'opcion-tipo activa' : 'opcion-tipo'}>{texto}</button>
            ))}
          </div>
        </div>

        <div className="fila">
          <Campo etiqueta="Nombre del servicio" error={errores.nombre}
            ayuda="Sumá el régimen o la habitación si hace falta: Doble estándar – Media pensión">
            <input ref={refNombre} autoComplete="sin-autocompletar" list="servicios-existentes" value={datos.nombre}
              onChange={(e) => cambiarNombre(e.target.value)} />
          </Campo>
          {datos.tipo === 'Alojamiento' && (
            <Campo etiqueta="Categoría" error={errores.categoria}>
              <select value={datos.categoria} onChange={(e) => cambiar('categoria', e.target.value)}>
                <option value="">Sin categoría</option>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{estrellas(n)}</option>)}
              </select>
            </Campo>
          )}
        </div>
        <datalist id="servicios-existentes">
          {existentes.map((s) => <option key={s.id} value={s.nombre} />)}
        </datalist>

        <div className="fila">
          <Campo etiqueta="Tarifa neta" ayuda={AYUDA_TARIFA[datos.tipo]} error={errores.montoNeto}>
            <input type="number" min="0" step="0.01" value={datos.montoNeto}
              onChange={(e) => cambiar('montoNeto', e.target.value)} />
          </Campo>
          <Campo etiqueta="Moneda" error={errores.moneda}>
            <select value={datos.moneda} onChange={(e) => cambiar('moneda', e.target.value)}>
              <option value="USD">USD</option>
              <option value="ARS">ARS</option>
            </select>
          </Campo>
          {datos.tipo === 'Alojamiento' && (
            <Campo etiqueta="Pasajeros por habitación" error={errores.baseOcupacion}>
              <select value={datos.baseOcupacion} onChange={(e) => cambiar('baseOcupacion', e.target.value)}>
                {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Campo>
          )}
        </div>

        <div className="fila">
          <Campo etiqueta="Vigente desde" error={errores.vigenciaDesde}>
            <input type="date" value={datos.vigenciaDesde} onChange={(e) => cambiar('vigenciaDesde', e.target.value)} />
          </Campo>
          <Campo etiqueta="Vigente hasta" error={errores.vigenciaHasta}>
            <input type="date" min={datos.vigenciaDesde} value={datos.vigenciaHasta}
              onChange={(e) => cambiar('vigenciaHasta', e.target.value)} />
          </Campo>
        </div>

        {errores.general && <p className="alerta alerta-error">{errores.general}</p>}
        {mensaje && <p className="alerta alerta-exito">{mensaje}</p>}
        <button className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar y cargar otro'}</button>
      </form>

      {cargados.length > 0 && (
        <div className="tarjeta tabla-contenedor bloque-cargados">
          <table className="tabla">
            <thead>
              <tr><th>Cargados ahora</th><th>Proveedor</th><th>Destino</th><th>Tarifa</th><th>Vigencia</th></tr>
            </thead>
            <tbody>
              {cargados.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.nombre}</strong>{' '}
                    <span className="texto-suave">{c.nuevo ? '(nuevo)' : '(tarifa agregada)'}</span>
                  </td>
                  <td>{nombreProveedor(c.idProveedor)}</td>
                  <td>{nombreDestino(c.idDestino)}</td>
                  <td>{c.moneda} {Number(c.montoNeto).toLocaleString('es-AR')}</td>
                  <td>{formatearFecha(c.vigenciaDesde)} al {formatearFecha(c.vigenciaHasta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// Importación de un archivo con la plantilla estándar (ETL)
function ImportarCsv({ agente, proveedores, alCrearProveedor, alCrearDestinos }) {
  const [idProveedor, setIdProveedor] = useState('');
  const [archivo, setArchivo] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [importando, setImportando] = useState(false);

  async function importar(evento) {
    evento.preventDefault();
    setError('');
    setResultado(null);
    if (!idProveedor || !archivo) {
      setError('Elegí el proveedor y el archivo');
      return;
    }
    setImportando(true);
    try {
      const r = await agente.importar(Number(idProveedor), await archivo.text());
      setResultado(r);
      if (r.destinosCreados.length > 0) alCrearDestinos();
    } catch (err) {
      setError(err.detalles[0]?.mensaje ?? err.message);
    } finally {
      setImportando(false);
    }
  }

  // Genera la plantilla en el navegador y la descarga
  function descargarPlantilla() {
    const url = URL.createObjectURL(new Blob([PLANTILLA], { type: 'text/csv;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'plantilla_catalogo.csv';
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <form className="tarjeta" onSubmit={importar}>
      <p className="texto-suave">
        Cargá muchos servicios de una vez con la plantilla estándar de la plataforma (CSV separado por comas).{' '}
        <button type="button" className="boton-enlace enlace" onClick={descargarPlantilla}>Descargar la plantilla</button>
      </p>
      <p className="campo-ayuda">
        Si un destino todavía no existe, se crea solo cuando la fila trae la provincia (y el país; si falta, Argentina).
      </p>
      <div className="fila">
        <SelectorProveedor agente={agente} proveedores={proveedores} valor={idProveedor}
          alElegir={setIdProveedor} alCrear={alCrearProveedor} />
        <Campo etiqueta="Archivo CSV">
          <input type="file" accept=".csv,text/csv" onChange={(e) => setArchivo(e.target.files[0] ?? null)} />
        </Campo>
      </div>
      {error && <p className="alerta alerta-error">{error}</p>}
      <button className="boton" disabled={importando}>{importando ? 'Importando…' : 'Importar'}</button>

      {resultado && (
        <div className="resultado-importacion">
          <p className="alerta alerta-exito">{plural(resultado.importadas, 'fila importada', 'filas importadas')}</p>
          {resultado.destinosCreados.length > 0 && (
            <p className="alerta alerta-info">
              {resultado.destinosCreados.length === 1 ? 'Se creó un destino nuevo' : `Se crearon ${resultado.destinosCreados.length} destinos nuevos`}
              {`: ${resultado.destinosCreados.join(', ')}. `}
              Revisá que estén bien escritos: ya aparecen en el asistente de los clientes.
            </p>
          )}
          {resultado.rechazadas.length > 0 && (
            <>
              <p className="alerta alerta-aviso">
                {plural(resultado.rechazadas.length, 'fila rechazada', 'filas rechazadas')}: corregilas y volvé a importarlas.
              </p>
              <table className="tabla">
                <thead><tr><th>Fila</th><th>Motivo</th></tr></thead>
                <tbody>
                  {resultado.rechazadas.map((r) => <tr key={r.fila}><td>{r.fila}</td><td>{r.motivo}</td></tr>)}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </form>
  );
}

// Elegir un proveedor de la lista o crear uno nuevo en el momento
function SelectorProveedor({ agente, proveedores, valor, error, alElegir, alCrear }) {
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState({ nombre: '', monedaOperacion: 'USD' });
  const [errorNuevo, setErrorNuevo] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function crear() {
    setErrorNuevo('');
    setGuardando(true);
    try {
      const proveedor = await agente.crearProveedor(nuevo);
      alCrear(proveedor); // se suma a la lista
      alElegir(String(proveedor.id), proveedor); // y queda elegido
      setCreando(false);
      setNuevo({ nombre: '', monedaOperacion: 'USD' });
    } catch (err) {
      setErrorNuevo(err.detalles[0]?.mensaje ?? err.message);
    } finally {
      setGuardando(false);
    }
  }

  if (creando) {
    return (
      <div className="campo">
        <span className="campo-etiqueta">Nuevo proveedor</span>
        <div className="fila-agregar">
          <input autoComplete="sin-autocompletar" value={nuevo.nombre} placeholder="Nombre del proveedor" maxLength={100} autoFocus
            aria-label="Nombre del proveedor" onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
            // Enter crea el proveedor (y no envía el formulario de afuera)
            onKeyDown={(e) => { if (esEnter(e)) { e.preventDefault(); crear(); } }} />
          <select value={nuevo.monedaOperacion} aria-label="Moneda en la que trabaja"
            onChange={(e) => setNuevo({ ...nuevo, monedaOperacion: e.target.value })}>
            <option value="USD">USD</option>
            <option value="ARS">ARS</option>
          </select>
          <button type="button" className="boton boton-chico" disabled={guardando} onClick={crear}>
            {guardando ? 'Creando…' : 'Crear'}
          </button>
          <button type="button" className="boton boton-secundario boton-chico" onClick={() => setCreando(false)}>
            Cancelar
          </button>
        </div>
        {errorNuevo
          ? <span className="campo-error">{errorNuevo}</span>
          : <span className="campo-ayuda">La moneda es la que usa el proveedor en sus tarifas</span>}
      </div>
    );
  }

  return (
    <Campo etiqueta="Proveedor" error={error}>
      <SelectorBuscable placeholder="Elegí un proveedor" valor={valor}
        opciones={proveedores.map((p) => ({ valor: p.id, texto: p.nombre }))}
        fija={{ valor: 'nuevo', texto: '+ Crear un proveedor nuevo…' }}
        alCambiar={(v) => (v === 'nuevo' ? setCreando(true) : alElegir(v))} />
    </Campo>
  );
}

// Elegir un destino de la lista o crear uno nuevo en el momento
const DESTINO_VACIO = { nombre: '', provincia: '', pais: 'Argentina' };

function SelectorDestino({ agente, destinos, valor, error, alElegir, alCrear }) {
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState(DESTINO_VACIO);
  const [errorNuevo, setErrorNuevo] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo, valor) => setNuevo((n) => ({ ...n, [campo]: valor }));

  async function crear() {
    setErrorNuevo('');
    setGuardando(true);
    try {
      const destino = await agente.crearDestino(nuevo);
      alCrear(destino); // se suma a la lista
      alElegir(String(destino.id)); // y queda elegido
      setCreando(false);
      setNuevo(DESTINO_VACIO);
    } catch (err) {
      setErrorNuevo(err.detalles[0]?.mensaje ?? err.message);
    } finally {
      setGuardando(false);
    }
  }

  // Enter crea el destino (y no envía el formulario de afuera)
  const alPresionar = (e) => { if (esEnter(e)) { e.preventDefault(); crear(); } };

  if (creando) {
    return (
      <div className="campo">
        <span className="campo-etiqueta">Nuevo destino</span>
        <div className="fila-agregar">
          <input autoComplete="sin-autocompletar" value={nuevo.nombre} placeholder="Localidad" maxLength={100} autoFocus aria-label="Localidad"
            onChange={(e) => cambiar('nombre', e.target.value)} onKeyDown={alPresionar} />
          <input autoComplete="sin-autocompletar" value={nuevo.provincia} placeholder="Provincia" maxLength={100} aria-label="Provincia"
            onChange={(e) => cambiar('provincia', e.target.value)} onKeyDown={alPresionar} />
          <input autoComplete="sin-autocompletar" value={nuevo.pais} placeholder="País" maxLength={100} list="paises-existentes" aria-label="País"
            onChange={(e) => cambiar('pais', e.target.value)} onKeyDown={alPresionar} />
        </div>
        <datalist id="paises-existentes">
          {[...new Set(destinos.map((d) => d.pais))].map((pais) => <option key={pais} value={pais} />)}
        </datalist>
        <div className="fila-agregar">
          <button type="button" className="boton boton-chico" disabled={guardando} onClick={crear}>
            {guardando ? 'Creando…' : 'Crear'}
          </button>
          <button type="button" className="boton boton-secundario boton-chico" onClick={() => setCreando(false)}>
            Cancelar
          </button>
        </div>
        {errorNuevo
          ? <span className="campo-error">{errorNuevo}</span>
          : <span className="campo-ayuda">También va a aparecer en el asistente de los clientes</span>}
      </div>
    );
  }

  return (
    <Campo etiqueta="Destino" error={error}>
      <SelectorBuscable placeholder="Elegí un destino" valor={valor}
        opciones={destinos.map((d) => ({ valor: d.id, texto: `${d.nombre} (${d.provincia}, ${d.pais})` }))}
        fija={{ valor: 'nuevo', texto: '+ Crear un destino nuevo…' }}
        alCambiar={(v) => (v === 'nuevo' ? setCreando(true) : alElegir(v))} />
    </Campo>
  );
}
