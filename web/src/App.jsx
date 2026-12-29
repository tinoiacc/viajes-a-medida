import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches, useNavigationType } from 'react-router';
import { Pie } from './componentes/Pie.jsx';

// Al cambiar de pantalla: se arranca desde arriba (salvo con "atrás", donde el navegador recupera
// dónde estaba) y el foco pasa al título, así el lector de pantalla anuncia la pantalla nueva
function useCambioDePantalla() {
  const { pathname } = useLocation();
  const tipo = useNavigationType();
  const anterior = useRef(pathname);

  useLayoutEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    if (tipo !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    const main = document.querySelector('main');
    const titulo = main.querySelector('h1') ?? main;
    titulo.setAttribute('tabindex', '-1');
    titulo.focus({ preventScroll: true });
  }, [pathname, tipo]);
}

// El título de la pestaña y la descripción que muestran los buscadores: los de la pantalla (handle en
// rutas.jsx). Sin descripción propia, queda la general de index.html. El título también ayuda a quien
// tiene varias pestañas abiertas o usa un lector de pantalla
const TITULO_INICIO = 'Valenti Viajes';
const etiquetaDescripcion = document.querySelector('meta[name="description"]');
const DESCRIPCION_GENERAL = etiquetaDescripcion.content;
function useTituloYDescripcion() {
  const { titulo, descripcion } = useMatches().findLast((m) => m.handle)?.handle ?? {};
  useEffect(() => {
    document.title = titulo ? `${titulo} · Valenti Viajes` : TITULO_INICIO;
    etiquetaDescripcion.content = descripcion ?? DESCRIPCION_GENERAL;
  }, [titulo, descripcion]);
}

// El marco de todas las pantallas: encabezado, la pantalla actual (Outlet, ver rutas.jsx) y pie
export default function App() {
  useCambioDePantalla();
  useTituloYDescripcion();

  return (
    <div className="app">
      <header className="encabezado">
        <div className="contenedor encabezado-interno">
          <Link to="/" className="marca" viewTransition>
            {/* width y height: el navegador reserva el lugar antes de que lleguen las imágenes y la barra no salta */}
            <img src="/logo-v.png" alt="" className="marca-v" width="134" height="120" />
            <img src="/logo-texto.png" alt="Valenti Viajes" className="marca-texto" width="416" height="120" />
          </Link>
          <nav className="navegacion" aria-label="Principal">
            <NavLink to="/solicitud" viewTransition>Armá tu viaje</NavLink>
            <NavLink to="/aereo" viewTransition>Pedí tu aéreo</NavLink>
            <NavLink to="/seguimiento" viewTransition>Consultá tu solicitud</NavLink>
            {/* Lleva al inicio y baja hasta la sección de paquetes */}
            <Link to="/#paquetes" viewTransition>Paquetes</Link>
            <NavLink to="/nosotros" className="destacado" viewTransition>Nosotros</NavLink>
          </nav>
        </div>
      </header>

      <main className="contenedor contenido">
        <Outlet />
      </main>

      <Pie />
    </div>
  );
}