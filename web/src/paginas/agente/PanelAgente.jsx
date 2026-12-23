import { NavLink, Outlet } from 'react-router';
import { useSesion } from '../../lib/contextoSesion.js';
import { LoginAgente } from './LoginAgente.jsx';

// HU-07: sin sesión iniciada, el panel muestra el ingreso
export function PanelAgente() {
  const { sesion, cerrarSesion, agente } = useSesion();
  if (!sesion) return <LoginAgente />;

  // Avisa a la API para que el token deje de valer, y después cierra la sesión acá
  const salir = () => agente.salir().catch(() => {}).finally(cerrarSesion);

  return (
    <section>
      <div className="barra-panel">
        <nav className="pestanas" aria-label="Secciones del panel">
          <NavLink to="/agente" end viewTransition>Solicitudes</NavLink>
          <NavLink to="/agente/catalogo" viewTransition>Catálogo</NavLink>
          <NavLink to="/agente/paquetes" viewTransition>Paquetes</NavLink>
          <NavLink to="/agente/margenes" viewTransition>Márgenes</NavLink>
        </nav>
        <div className="sesion-agente">
          <span className="texto-suave">{sesion.usuario.nombre}</span>
          <button type="button" className="boton boton-secundario boton-chico" onClick={salir}>Salir</button>
        </div>
      </div>

      {/* La pantalla del panel que corresponda (ver rutas.jsx) */}
      <Outlet />
    </section>
  );
}