import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useParams } from 'react-router';
import { api, urlImagenPaquete } from '../../lib/api.js';
import { ACLARACIONES } from '../../lib/paquetes.js';
import { sinAcentos } from '../../lib/formato.js';
import { Campo } from '../../componentes/Campo.jsx';
import { PrecioPaquete } from '../../componentes/PrecioPaquete.jsx';
import { TituloPaquete } from '../../componentes/TituloPaquete.jsx';
import { MensajeAgencia } from '../../componentes/MensajeAgencia.jsx';

const FILTROS_INICIALES = { texto: '', mes: '', anio: '', precioMax: '', orden: 'nuevos' };
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto',
  'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ANIO_ACTUAL = new Date().getFullYear();
const ANIOS = [ANIO_ACTUAL, ANIO_ACTUAL + 1, ANIO_ACTUAL + 2];

// ¿Se puede viajar en ese mes y/o año? Recorre los meses entre las fechas del paquete.
// Cada mes se cuenta como año * 12 + mes, así se puede avanzar de a uno aunque cambie el año
function coincideFecha(p, mes, anio) {
  if (!mes && !anio) return true;
  if (!p.viajeDesde) return false; // sin fechas cargadas, no aparece al filtrar por fecha
  const aIndice = (fecha) => Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1;
  for (let i = aIndice(p.viajeDesde); i <= aIndice(p.viajeHasta); i++) {
    if ((!mes || i % 12 + 1 === Number(mes)) && (!anio || Math.floor(i / 12) === Number(anio))) return true;
  }
  return false;
}

// Aplica los filtros y el orden elegidos por el cliente
function filtrar(paquetes, f) {
  const texto = sinAcentos(f.texto.trim());
  const lista = paquetes.filter((p) =>
    (!texto || sinAcentos(`${p.titulo} ${p.informacion}`).includes(texto)) &&
    coincideFecha(p, f.mes, f.anio) &&
    (!f.precioMax || p.precioUsd <= Number(f.precioMax)));

  if (f.orden === 'menor') lista.sort((a, b) => a.precioUsd - b.precioUsd);
  if (f.orden === 'mayor') lista.sort((a, b) => b.precioUsd - a.precioUsd);
  return lista; // con "Más nuevos" quedan como vienen de la API
}

// Los paquetes publicados, en la página principal
export function PaquetesPublicados() {
  const [paquetes, setPaquetes] = useState(null); // null: todavía no respondió la API
  const [filtros, setFiltros] = useState(FILTROS_INICIALES); // los que se aplican a la lista
  const [borrador, setBorrador] = useState(FILTROS_INICIALES); // lo que el cliente va eligiendo
  const [verFiltros, setVerFiltros] = useState(false);
  const { hash, key } = useLocation();

  // Si la API no responde, la sección simplemente no se muestra
  const [sinConexion, setSinConexion] = useState(false);
  useEffect(() => {
    api.paquetes().then(setPaquetes).catch(() => setSinConexion(true));
  }, []);

  // "Paquetes" de la barra lleva a /#paquetes: baja hasta la sección cuando ya está cargada.
  // Depende de key para que funcione también si se aprieta estando ya en el inicio
  const cargados = paquetes !== null;
  useEffect(() => {
    if (hash === '#paquetes' && cargados) {
      // Sin "behavior": usa el scroll-behavior del CSS (suave, o directo si el visitante pidió menos movimiento)
      document.getElementById('paquetes')?.scrollIntoView();
    }
  }, [hash, key, cargados]);

  if (sinConexion || !cargados) return null;

  // Sin paquetes publicados la sección igual aparece (con un aviso): si no, el enlace
  // "Paquetes" de la barra no llevaría a ningún lado
  if (paquetes.length === 0) {
    return (
      <section id="paquetes" className="seccion-paquetes">
        <div className="cabecera-paquetes"><h2>Paquetes Disponibles</h2></div>
        <p className="tarjeta centrada">
          Por ahora no hay paquetes publicados. ¡Armá tu viaje a medida con el asistente!
        </p>
      </section>
    );
  }

  const cambiar = (campo, valor) => setBorrador((f) => ({ ...f, [campo]: valor }));

  // La lista se actualiza recién al apretar "Buscar" (o Enter)
  function buscar(evento) {
    evento.preventDefault();
    setFiltros(borrador);
  }

  function borrar() {
    setBorrador(FILTROS_INICIALES);
    setFiltros(FILTROS_INICIALES);
  }

  const visibles = filtrar(paquetes, filtros);
  // Cuántos filtros están en uso: se muestra en el botón aunque el panel esté cerrado
  const enUso = Object.keys(FILTROS_INICIALES).filter((c) => filtros[c] !== FILTROS_INICIALES[c]).length;

  return (
    <section id="paquetes" className="seccion-paquetes">
      <div className="cabecera-paquetes">
        <h2>Paquetes Disponibles</h2>
        <button type="button" className="boton boton-secundario boton-chico" aria-expanded={verFiltros}
          onClick={() => setVerFiltros(!verFiltros)}>
          Filtros{enUso > 0 && ` (${enUso})`} <span aria-hidden="true">{verFiltros ? '▲' : '▼'}</span>
        </button>
      </div>

      {/* <search> marca la zona de filtros para los lectores de pantalla */}
      {verFiltros && (
        <search>
          <form className="tarjeta filtros-paquetes" onSubmit={buscar}>
            <div className="fila">
              <Campo etiqueta="Buscar">
                <input autoComplete="sin-autocompletar" value={borrador.texto} placeholder="Destino o palabra clave"
                  onChange={(e) => cambiar('texto', e.target.value)} />
              </Campo>
              <Campo etiqueta="Mes de viaje">
                <select value={borrador.mes} onChange={(e) => cambiar('mes', e.target.value)}>
                  <option value="">Cualquier mes</option>
                  {MESES.map((nombre, i) => <option key={nombre} value={i + 1}>{nombre}</option>)}
                </select>
              </Campo>
              <Campo etiqueta="Año">
                <select value={borrador.anio} onChange={(e) => cambiar('anio', e.target.value)}>
                  <option value="">Cualquier año</option>
                  {ANIOS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </Campo>
              <Campo etiqueta="Precio hasta (USD)" ayuda="Los precios en pesos se comparan en dólares">
                <input type="number" min="0" value={borrador.precioMax}
                  onChange={(e) => cambiar('precioMax', e.target.value)} />
              </Campo>
              <Campo etiqueta="Ordenar por">
                <select value={borrador.orden} onChange={(e) => cambiar('orden', e.target.value)}>
                  <option value="nuevos">Más nuevos</option>
                  <option value="menor">Menor precio</option>
                  <option value="mayor">Mayor precio</option>
                </select>
              </Campo>
            </div>
            <div className="acciones-filtros">
              <button type="button" className="boton boton-secundario boton-chico" onClick={borrar}>Borrar filtros</button>
              <button className="boton boton-chico">Buscar</button>
            </div>
          </form>
        </search>
      )}

      {visibles.length === 0 ? (
        <p className="tarjeta centrada">
          No hay paquetes con esos filtros.{' '}
          <button type="button" className="boton-enlace enlace" onClick={borrar}>
            Ver todos
          </button>
        </p>
      ) : (
        <div className="grilla-paquetes">
          {visibles.map((p) => (
            // state: el detalle se muestra al instante con los datos que ya están en la lista. Mientras se pasa a esa pantalla,
            // NavLink le pone la clase "transitioning" a la tarjeta y la tarjeta "crece" hasta la portada del
            // detalle (ver "Transiciones entre pantallas" en estilos.css)
            <NavLink key={p.id} to={`/paquetes/${p.id}`} state={{ paquete: p }} viewTransition
              className="tarjeta tarjeta-paquete">
              {/* Las fotos de la grilla están más abajo en la página: se cargan cuando se acercan a la pantalla */}
              <img src={urlImagenPaquete(p)} alt="" loading="lazy" />
              <div className="pie-paquete">
                <TituloPaquete paquete={p} nivel="h3" />
                <PrecioPaquete paquete={p} />
              </div>
            </NavLink>
          ))}
        </div>
      )}
    </section>
  );
}

// Un paquete con toda su información y el contacto por WhatsApp
export function DetallePaquete() {
  const { id } = useParams();
  const { state } = useLocation();
  // Desde la grilla, el paquete llega con el enlace y se muestra al instante; igual se pide el completo
  const [paquete, setPaquete] = useState(String(state?.paquete?.id) === id ? state.paquete : null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.paquete(id).then(setPaquete).catch((e) => setError(e.message));
  }, [id]);

  if (!paquete) {
    if (!error) return <p className="texto-suave">Cargando…</p>;
    return (
      <section className="tarjeta centrada">
        <p>{error}</p>
        <Link className="boton" to="/" viewTransition>Volver al inicio</Link>
      </section>
    );
  }

  // El mensaje para la agencia: qué paquete y a qué precio lo vio el cliente
  const precio = [ACLARACIONES[paquete.aclaracionPrecio], paquete.moneda, paquete.precio.toLocaleString('es-AR')]
    .filter(Boolean).join(' ');
  const mensaje = [
    `Hola, me interesa el paquete "${paquete.titulo}" (${precio}).`,
    '¿Me podrían pasar más información?',
  ].join('\n');

  return (
    <section className="detalle-paquete">
      <div className="portada-paquete">
        {/* La foto grande es lo principal de la pantalla: se pide antes que el resto.
            alt vacío porque el título va justo al lado (si no, el lector de pantalla lo diría dos veces) */}
        <img className="imagen-paquete" src={urlImagenPaquete(paquete)} alt="" fetchPriority="high" />
        <div className="portada-paquete-texto">
          <TituloPaquete paquete={paquete} nivel="h1" />
          <PrecioPaquete paquete={paquete} />
        </div>
      </div>
      <div className="tarjeta">
        <p className="texto-con-saltos">{paquete.informacion}</p>
      </div>
      {/* Mismo contacto que en la propuesta: el mensaje ya armado y el teléfono de la agencia */}
      <section className="tarjeta contacto">
        <h2>¿Te interesa este paquete?</h2>
        <p className="texto-suave">Escribinos con este mensaje y te pasamos más información.</p>
        <MensajeAgencia mensaje={mensaje} />
      </section>
      <Link className="boton boton-secundario" to="/" viewTransition>Volver al inicio</Link>
    </section>
  );
}
