import { Link } from 'react-router';
import { useAgencia } from '../../lib/agencia.js';
import { Icono } from '../../componentes/Icono.jsx';

// Quiénes somos: la reseña de la agencia armada como un perfil de Instagram (foto, nombre, datos
// destacados y el texto), una fila de cuadros con el mapa de la oficina y las fotos, y dónde está la
// oficina. Los textos y las fotos se cambian acá; la dirección, el mapa, el horario y los teléfonos
// salen de api/.env, como en el pie

// La foto del perfil: el logo de la agencia (en web/public)
const FOTO_PERFIL = '/logo-v.png';

const DESTACADOS = [
  { dato: '35 años', detalle: 'de experiencia en turismo' },
  { dato: 'A medida', detalle: 'propuestas pensadas para cada viajero' },
  { dato: 'Córdoba, Argentina', detalle: 'atención personalizada' },
];

const RESENA = [
  'Somos Valenti Viajes, una agencia de Córdoba que combina experiencia, conocimiento y pasión por los viajes.',
  'Contamos con una selección de paquetes y propuestas para quienes buscan viajar, pero también nos especializamos '
    + 'en diseñar viajes a medida. Porque entendemos que no todos viajamos de la misma manera: escuchamos qué estás '
    + 'buscando y armamos cada propuesta teniendo en cuenta quiénes viajan, sus edades, si se trata de una familia, '
    + 'una pareja o un grupo, sus preferencias y las expectativas de cada viaje.',
  <>Al frente de Valenti Viajes está <strong>Sebastián Valenti</strong>, con 35 años de trayectoria en la industria del turismo.</>,
  'Su recorrido comenzó en Juan Toselli, uno de los principales operadores mayoristas del interior del país, y '
    + 'continuó a través de distintas áreas de la actividad turística, trabajando con operadores, proveedores y '
    + 'también en el sector público.',
  'Desde hace varios años, su principal dedicación es la atención directa y personalizada de pasajeros, '
    + 'acompañándolos en la elección, planificación y organización de sus viajes.',
  'Toda esa experiencia se traduce en algo fundamental: conocer el turismo desde adentro permite entender mejor '
    + 'cada necesidad, encontrar las mejores alternativas y ofrecer propuestas pensadas para cada persona.',
  'En Valenti Viajes creemos que un buen viaje comienza mucho antes de partir. Comienza con una conversación, con '
    + 'alguien que escucha, asesora y se involucra en cada detalle.',
  'Por eso, detrás de cada propuesta hay una persona real, con experiencia y compromiso, que conoce a sus pasajeros '
    + 'y los acompaña en cada etapa.',
];

// La frase de cierre, destacada al final de la reseña
const CIERRE = 'Valenti Viajes. Tu próximo destino comienza acá.';

// Fotos que van después del mapa de la oficina (archivos en web/public/nosotros/)
const FOTOS = [
  { archivo: '/nosotros/sebastian-valenti.jpg', texto: 'Sebastián Valenti' },
  { archivo: '/nosotros/equipo.jpg', texto: 'El equipo' },
];

export function Nosotros() {
  const agencia = useAgencia() ?? {};
  const { direccion, mapa, mapaEmbed, horario, whatsapp, telefono, telefonoFijo, email, instagram } = agencia;
  const comoLlegar = mapa ?? (direccion && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`);

  return (
    <article className="nosotros">
      <div className="banda">
        <h1>Quiénes <span className="pincel">somos</span></h1>
        <p>Viajes a medida, armados por gente que conoce el turismo desde adentro.</p>
      </div>

      <section className="tarjeta perfil">
        <div className="perfil-foto"><img src={FOTO_PERFIL} alt="" /></div>
        <div className="perfil-datos">
          <h2>{agencia.nombre ?? 'Valenti Viajes'}</h2>
          {instagram && (
            <a className="perfil-usuario" href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}
              target="_blank" rel="noreferrer">@{instagram}</a>
          )}
          <ul className="destacados">
            {DESTACADOS.map((d) => (
              <li key={d.dato}><strong>{d.dato}</strong><span>{d.detalle}</span></li>
            ))}
          </ul>
        </div>
        <div className="perfil-resena">
          {RESENA.map((parrafo, i) => <p key={i}>{parrafo}</p>)}
          <p className="perfil-cierre">{CIERRE}</p>
        </div>
      </section>

      <section className="fotos-nosotros">
        {mapaEmbed && comoLlegar && (
          <figure className="foto-mapa">
            {/* El mapa solo se mira: el enlace que lo cubre abre la ubicación en Google Maps */}
            <iframe src={mapaEmbed} title="Mapa de la oficina" loading="lazy" tabIndex={-1}
              referrerPolicy="strict-origin-when-cross-origin" />
            <figcaption>La oficina <span>Ver en Google Maps ↗</span></figcaption>
            <a href={comoLlegar} target="_blank" rel="noreferrer" aria-label="Ver la oficina en Google Maps" />
          </figure>
        )}
        {FOTOS.map((f) => (
          <figure key={f.archivo}>
            <img src={f.archivo} alt={f.texto} loading="lazy" />
            <figcaption>{f.texto}</figcaption>
          </figure>
        ))}
      </section>

      {/* Dónde estamos: solo con los datos que la agencia cargó */}
      {(direccion || horario || whatsapp || telefonoFijo || email) && (
        <section className="tarjeta donde-estamos">
          <div>
            <h2>Dónde estamos</h2>
            <ul className="datos-contacto">
              {direccion && <li><Icono nombre="ubicacion" /><span>{direccion}</span></li>}
              {horario && <li><Icono nombre="reloj" /><span>{horario}</span></li>}
              {whatsapp && (
                <li><Icono nombre="chat" />
                  <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp {telefono}</a></li>
              )}
              {telefonoFijo && (
                <li><Icono nombre="telefono" />
                  <a href={`tel:${telefonoFijo.replace(/[^\d+]/g, '')}`}>{telefonoFijo}</a></li>
              )}
              {email && <li><Icono nombre="correo" /><a href={`mailto:${email}`}>{email}</a></li>}
            </ul>
          </div>
          <div className="donde-acciones">
            {comoLlegar && (
              <a className="boton" href={comoLlegar} target="_blank" rel="noreferrer">Cómo llegar</a>
            )}
            <Link to="/solicitud" className="boton boton-secundario" viewTransition>Armá tu viaje</Link>
          </div>
        </section>
      )}
    </article>
  );
}
