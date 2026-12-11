import { Link } from 'react-router';
import { useRotacion } from '../lib/useRotacion.js';
import { ControlesRotacion } from '../componentes/ControlesRotacion.jsx';

const CADA = 9000; // milisegundos entre una portada y la siguiente

// Las portadas del inicio, que van rotando: Armá tu viaje (azul) y Pedí tu aéreo (amarilla)
const PORTADAS = [
  { tema: 'azul', etiqueta: 'Ver la portada de Armá tu viaje' },
  { tema: 'amarillo', etiqueta: 'Ver la portada de Pedí tu aéreo' },
];

// Destinos que van apareciendo en la tarjeta de embarque de Pedí tu aéreo
const DESTINOS = ['MIA', 'MAD', 'CUN', 'RIO'];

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
      aria-label="Lo que podés hacer" {...conFoco} {...conMouseEncima}>
      <div className="portada-diapos">
        <div {...diapo(0)}>
          <div className="portada-texto">
            <p className="pincel portada-saludo">¿A dónde vamos?</p>
            <h1 className="portada-titulo">Tu viaje, armado <span className="pincel">a tu medida</span></h1>
            <p className="portada-bajada">
              Contanos a dónde querés ir y qué te importa. Te proponemos opciones con su precio,
              revisadas por un agente de viajes.
            </p>
            <div className="portada-acciones">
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
            <div className="portada-acciones">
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
      </div>

      <ControlesRotacion etiquetas={PORTADAS.map((p) => p.etiqueta)} indice={indice} elegir={elegir}
        pausada={pausada} pausar={pausar} etiquetaPausa="Pausar las portadas" />
    </section>
  );
}
