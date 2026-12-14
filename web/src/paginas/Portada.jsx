import { Link } from 'react-router';
import { useRotacion } from '../lib/useRotacion.js';
import { ControlesRotacion } from '../componentes/ControlesRotacion.jsx';

const CADA = 7000; // milisegundos entre una portada y la siguiente

// Las portadas del inicio, que van rotando: Armá tu viaje (azul), Pedí tu aéreo (amarilla) y los paquetes (clara)
const PORTADAS = [
  { tema: 'azul', etiqueta: 'Ver la portada de Armá tu viaje' },
  { tema: 'amarillo', etiqueta: 'Ver la portada de Pedí tu aéreo' },
  { tema: 'claro', etiqueta: 'Ver la portada de los paquetes' },
];

// Destinos que van apareciendo en la tarjeta de embarque de Pedí tu aéreo
const DESTINOS = ['MIA', 'MAD', 'CUN', 'RIO'];

// Los servicios de la ficha de un paquete. El avión es el del logo; el hotel y la valija, dibujos simples
const SERVICIOS = [
  { nombre: 'aereo', icono: <span className="icono-avion" /> },
  {
    nombre: 'hotel',
    icono: (
      <svg viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M4 3h11v18H4zM6.5 6h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2zM8.5 18h2v3h-2z" />
        <path d="M16 9h4v12h-4z" />
      </svg>
    ),
  },
  {
    nombre: 'valija',
    icono: (
      <svg viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm4.5-2h1.5v14H7.5zm7.5 0h1.5v14H15z" />
        <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2h-1.5V5a.5.5 0 0 0-.5-.5h-2a.5.5 0 0 0-.5.5v2z" />
      </svg>
    ),
  },
];

export function Portada() {
  const { indice, elegir, pausada, pausar, yaCambio, conFoco, conMouseEncima } = useRotacion(PORTADAS.length, CADA);
  // La que no se ve queda inerte: no se puede enfocar ni la lee el lector de pantalla
  const diapo = (i) => ({
    className: `portada-diapo diapo-${PORTADAS[i].tema}${i === indice ? ' activa' : ''}`,
    inert: i !== indice,
    role: 'group',
    'aria-roledescription': 'portada',
    'aria-label': `${i + 1} de ${PORTADAS.length}`,
  });

  // portada-cambio: la animación de entrada va recién desde el primer cambio, no al abrir la página
  return (
    <section className={`portada portada-${PORTADAS[indice].tema}${yaCambio ? ' portada-cambio' : ''}`} aria-roledescription="carrusel"
      aria-label="Lo que podés hacer" {...conFoco}>
      <div className="portada-diapos">
        <div {...diapo(0)}>
          <div className="portada-texto">
            <p className="pincel portada-saludo">¿A dónde vamos?</p>
            <h1 className="portada-titulo">Tu viaje, armado <span className="pincel">a tu medida</span></h1>
            <p className="portada-bajada">
              Contanos a dónde querés ir y qué te importa. Te proponemos opciones con su precio,
              revisadas por un agente de viajes.
            </p>
            {/* Con el mouse sobre los botones no cambia: así no se mueve justo cuando el visitante va a hacer clic */}
            <div className="portada-acciones" {...conMouseEncima}>
              <Link className="boton boton-amarillo" to="/solicitud" viewTransition>Armá tu viaje</Link>
              <Link className="boton boton-claro" to="/seguimiento" viewTransition>Consultá tu solicitud</Link>
            </div>
          </div>
          {/* Decoración: el sol y el avión del logo volando sobre una ruta punteada */}
          <div className="portada-vuelo" aria-hidden="true">
            <span className="sol" />
            <svg className="ruta" viewBox="0 0 400 300">
              <path d="M 20 280 C 120 270, 150 150, 240 140 S 360 70, 390 30" />
            </svg>
            <span className="icono-avion avion-volando" />
          </div>
        </div>

        <div {...diapo(1)}>
          <div className="portada-texto">
            <p className="pincel portada-saludo">¿Volamos?</p>
            <h2 className="portada-titulo">Pedí tu aéreo <span className="pincel">a donde quieras</span></h2>
            <p className="portada-bajada">
              Contanos de dónde a dónde volás, con escalas o varios destinos. Un agente busca las tarifas
              y te manda las opciones.
            </p>
            <div className="portada-acciones" {...conMouseEncima}>
              <Link className="boton" to="/aereo" viewTransition>Pedí tu aéreo</Link>
              <Link className="boton boton-secundario" to="/seguimiento" viewTransition>Consultá tu solicitud</Link>
            </div>
          </div>
          {/* Decoración: una tarjeta de embarque; el avión cruza de Córdoba a un destino que va cambiando */}
          <div className="portada-pasaje" aria-hidden="true">
            <div className="pasaje">
              <div className="pasaje-cabeza">
                <span>Tarjeta de embarque</span>
                <span className="icono-avion" />
              </div>
              <div className="pasaje-ruta">
                <div className="pasaje-punto">
                  <small>Desde</small>
                  <strong>COR</strong>
                </div>
                <div className="pasaje-arco">
                  <svg viewBox="0 0 120 56">
                    <path d="M 6 50 Q 60 -14 114 50" />
                  </svg>
                  <span className="icono-avion" />
                </div>
                <div className="pasaje-punto">
                  <small>Hasta</small>
                  <strong className="pasaje-destinos">
                    {/* El primero se repite al final para que la vuelta al comienzo no se note */}
                    <span>{[...DESTINOS, DESTINOS[0]].map((d, i) => <span key={i}>{d}</span>)}</span>
                  </strong>
                </div>
              </div>
              <div className="pasaje-pie">
                <div><small>Pasajero</small>Vos</div>
                <div><small>Vuelo</small>VV 1918</div>
                <div><small>Asiento</small>12A</div>
              </div>
            </div>
          </div>
        </div>

        <div {...diapo(2)}>
          <div className="portada-texto">
            <p className="pincel portada-saludo">¿Listo para salir?</p>
            <h2 className="portada-titulo">Paquetes armados <span className="pincel">para disfrutar</span></h2>
            <p className="portada-bajada">
              Propuestas que ya armamos, con el precio a la vista. Si te gusta una, nos escribís
              y te pasamos toda la información.
            </p>
            <div className="portada-acciones" {...conMouseEncima}>
              {/* Igual que "Paquetes" de la barra: baja hasta la sección de paquetes del inicio */}
              <Link className="boton" to="/#paquetes">Ver paquetes</Link>
            </div>
          </div>
          {/* Decoración: la ficha de un paquete que se va completando y recibe el sello */}
          <div className="portada-ficha" aria-hidden="true">
            <div className="ficha">
              <div className="ficha-cabeza">
                <span>Paquete de viaje</span>
                <span className="icono-avion" />
              </div>
              <div className="ficha-servicios">
                {SERVICIOS.map((s) => (
                  <div key={s.nombre} className="ficha-servicio">
                    {s.icono}
                    <span className="ficha-renglones"><span /><span /></span>
                  </div>
                ))}
              </div>
              <span className="ficha-sello">Todo resuelto</span>
            </div>
          </div>
        </div>
      </div>

      <ControlesRotacion etiquetas={PORTADAS.map((p) => p.etiqueta)} indice={indice} elegir={elegir}
        pausada={pausada} pausar={pausar} etiquetaPausa="Pausar las portadas" />
    </section>
  );
}
