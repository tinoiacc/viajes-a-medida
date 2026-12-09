import { useLayoutEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';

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

// El marco de todas las pantallas: encabezado, la pantalla actual (Outlet, ver rutas.jsx) y pie
export default function App() {
  useCambioDePantalla();

  return (
    <div className="app">
      <header className="encabezado">
        <div className="contenedor encabezado-interno">
          <Link to="/" className="marca" viewTransition>
            {/* width y height: el navegador reserva el lugar antes de que lleguen las imágenes y la barra no salta */}
            <img src="/logo-v.png" alt="" className="marca-v" width="134" height="120" />
            <img src="/logo-texto.png" alt="Valenti Viajes" className="marca-texto" width="416" height="120" />
          </Link>
          <nav className="navegacion">
            <NavLink to="/solicitud" viewTransition>Armá tu viaje</NavLink>
            <NavLink to="/aereo" viewTransition>Pedí tu aéreo</NavLink>
            <NavLink to="/seguimiento" viewTransition>Consultá tu solicitud</NavLink>
            {/* Lleva al inicio y baja hasta la sección de paquetes */}
            <Link to="/#paquetes" viewTransition>Paquetes</Link>
          </nav>
        </div>
      </header>

      <main className="contenedor contenido">
        <Outlet />
      </main>

      <footer className="pie">
        <div className="contenedor pie-interno">
          <div className="pie-marca">
            <span className="pie-nombre"><span className="icono-avion" aria-hidden="true" />Valenti Viajes</span>
            <span className="pincel">¡Nos vemos en el próximo destino!</span>
          </div>
          <div className="pie-datos">
            <span>Córdoba, Argentina</span>
            <a href="https://www.instagram.com/valentiviajes/" target="_blank" rel="noreferrer">@valentiviajes</a>
            {/* La página es para clientes: el ingreso de agentes queda discreto, en el pie */}
            <Link to="/agente" className="pie-agentes" viewTransition>Acceso agentes</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}