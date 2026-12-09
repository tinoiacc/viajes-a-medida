import { Link } from 'react-router';
import { BotonCopiar } from './BotonCopiar.jsx';

// HU-03, crit. 2: el código se muestra en pantalla. La usan "Armá tu viaje" y "Pedí tu aéreo"
export function SolicitudEnviada({ resultado, email, titulo = '¡Recibimos tu solicitud!', que = 'tu viaje' }) {
  return (
    <section className="tarjeta centrada">
      <span className="icono-avion icono-confirmacion" aria-hidden="true" />
      <h1>{titulo}</h1>
      <p>Tu código de seguimiento es</p>
      <div className="codigo-fila">
        <p className="codigo">{resultado.codigoSeguimiento}</p>
        <BotonCopiar texto={resultado.codigoSeguimiento} className="boton boton-secundario boton-chico">
          Copiar
        </BotonCopiar>
      </div>
      <p className="texto-suave">
        También te lo enviamos a {email}. Guardalo: con este código y tu apellido podés consultar
        el estado de {que} en cualquier momento.
      </p>
      <Link className="boton" to={`/seguimiento?codigo=${resultado.codigoSeguimiento}`} viewTransition>
        Consultar mi solicitud
      </Link>
    </section>
  );
}
