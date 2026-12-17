import { Link } from 'react-router';
import { useAgencia } from '../lib/agencia.js';
import { Icono } from './Icono.jsx';

// Una línea de dato con su ícono: con enlace si se puede tocar (mapa, WhatsApp, llamar, escribir)
function Dato({ icono, href, externo = false, children }) {
  return (
    <li>
      <Icono nombre={icono} />
      {href
        ? <a href={href} {...(externo ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}</a>
        : <span>{children}</span>}
    </li>
  );
}

// El pie de todas las pantallas. Los datos de contacto y legales vienen de la API (api/.env):
// el que la agencia no cargó no se muestra, y una columna sin datos no aparece
export function Pie() {
  const agencia = useAgencia() ?? {}; // vacío mientras llegan los datos
  const nombre = agencia.nombre ?? 'Valenti Viajes';
  const { direccion, mapa, horario, whatsapp, telefono, telefonoFijo, email, instagram, razonSocial, cuit, legajo, dataFiscal } = agencia;

  return (
    <footer className="pie">
      <div className="contenedor pie-columnas">
        <div className="pie-marca">
          <span className="pie-nombre"><span className="icono-avion" aria-hidden="true" />{nombre}</span>
          <span className="pincel">¡Nos vemos en el próximo destino!</span>
          {instagram && (
            <a className="pie-instagram" href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}
              target="_blank" rel="noreferrer">
              Seguinos en Instagram <strong>@{instagram}</strong>
            </a>
          )}
        </div>

        {(direccion || horario) && (
          <div className="pie-columna">
            <h2>Visitanos</h2>
            <ul>
              {direccion && (
                // El enlace de Maps que cargó la agencia; si no hay, Maps busca la dirección escrita
                <Dato icono="ubicacion" externo
                  href={mapa ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`}>
                  {direccion}
                </Dato>
              )}
              {horario && <Dato icono="reloj">{horario}</Dato>}
            </ul>
          </div>
        )}

        {(whatsapp || telefonoFijo || email) && (
          <div className="pie-columna">
            <h2>Contacto</h2>
            <ul>
              {/* Los números van sin cortar: partidos en dos renglones no se entienden */}
              {whatsapp && (
                <Dato icono="chat" href={`https://wa.me/${whatsapp}`} externo>
                  WhatsApp <span className="sin-corte">{telefono}</span>
                </Dato>
              )}
              {telefonoFijo && (
                <Dato icono="telefono" href={`tel:${telefonoFijo.replace(/[^\d+]/g, '')}`}>
                  <span className="sin-corte">{telefonoFijo}</span>
                </Dato>
              )}
              {email && <Dato icono="correo" href={`mailto:${email}`}>{email}</Dato>}
            </ul>
          </div>
        )}

        <nav className="pie-columna" aria-label="Enlaces del pie">
          <h2>Tu viaje</h2>
          <ul>
            <li><Link to="/solicitud" viewTransition>Armá tu viaje</Link></li>
            <li><Link to="/aereo" viewTransition>Pedí tu aéreo</Link></li>
            <li><Link to="/seguimiento" viewTransition>Consultá tu solicitud</Link></li>
            <li><Link to="/#paquetes" viewTransition>Paquetes armados</Link></li>
            <li><Link to="/nosotros" viewTransition>Quiénes somos</Link></li>
          </ul>
        </nav>
      </div>

      {/* La franja legal: titular, CUIT, legajo, reclamos, privacidad y el Data Fiscal de ARCA */}
      <div className="pie-legal">
        <div className="contenedor pie-legal-interno">
          <div className="pie-legal-textos">
            <p>
              © {new Date().getFullYear()} {razonSocial ?? nombre}{cuit && ` · CUIT ${cuit}`}{legajo && ` · Legajo RNAV N° ${legajo}`}
            </p>
            {email && <p>¿Reclamos o dudas? Escribinos a <a href={`mailto:${email}`}>{email}</a></p>}
          </div>
          <div className="pie-legal-enlaces">
            <Link to="/privacidad" viewTransition>Política de privacidad</Link>
            {/* La página es para clientes: el ingreso de agentes queda discreto */}
            <Link to="/agente" viewTransition>Acceso agentes</Link>
            {dataFiscal && (
              <a href={dataFiscal.url} target="_F960AFIPInfo" rel="noreferrer" className="pie-data-fiscal">
                <img src={dataFiscal.imagen} alt="Data Fiscal de ARCA" height="64" />
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
