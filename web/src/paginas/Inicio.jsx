import { Link } from 'react-router';
import { FraseRotativa } from '../componentes/FraseRotativa.jsx';
import { PaquetesPublicados } from './cliente/Paquetes.jsx';

export function Inicio() {
  return (
    <>
      <section className="portada">
        <div>
          <p className="pincel portada-saludo">¿A dónde vamos?</p>
          <h1>Tu viaje, armado <span className="pincel">a tu medida</span></h1>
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
      </section>

      <FraseRotativa />

      <div className="opciones-inicio">
        <article className="bloque bloque-azul">
          <span className="pincel">en cuatro pasos</span>
          <h2>Armá tu viaje</h2>
          <p>Completá tu pedido y recibí un código para seguirlo.</p>
          <Link className="boton boton-amarillo" to="/solicitud" viewTransition>Empezar</Link>
        </article>
        <article className="bloque bloque-amarillo">
          <h2>Pedí tu aéreo</h2>
          <p>Contanos de dónde a dónde volás, con escalas o varios destinos. Un agente te cotiza las mejores tarifas.</p>
          <Link className="boton" to="/aereo" viewTransition>Pedir cotización</Link>
        </article>
        <article className="bloque bloque-claro">
          <h2>Consultá tu solicitud</h2>
          <p>Con tu código y tu apellido, mirá el estado de tu pedido y las opciones que te armamos.</p>
          <Link className="boton" to="/seguimiento" viewTransition>Consultar</Link>
        </article>
      </div>

      {/* Los paquetes que publicó la agencia, con sus filtros */}
      <PaquetesPublicados />
    </>
  );
}
