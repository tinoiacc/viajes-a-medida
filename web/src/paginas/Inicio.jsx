import { Link } from 'react-router';
import { FraseRotativa } from '../componentes/FraseRotativa.jsx';
import { Portada } from './Portada.jsx';
import { PaquetesPublicados } from './cliente/Paquetes.jsx';

export function Inicio() {
  return (
    <>
      {/* Las portadas que van rotando: Armá tu viaje, Pedí tu aéreo y los paquetes */}
      <Portada />

      <FraseRotativa />

      <div className="opciones-inicio">
        <article className="bloque bloque-azul marca-mundo">
          <span className="pincel">en cuatro pasos</span>
          <h2>Armá tu viaje</h2>
          <p>Completá tu pedido y recibí un código para seguirlo.</p>
          <Link className="boton boton-amarillo" to="/solicitud" viewTransition>Empezar</Link>
        </article>
        <article className="bloque bloque-amarillo marca-avion">
          <span className="pincel">¿Volamos?</span>
          <h2>Pedí tu aéreo</h2>
          <p>Contanos de dónde a dónde volás, con escalas o varios destinos. Un agente te cotiza las mejores tarifas.</p>
          <Link className="boton" to="/aereo" viewTransition>Pedir cotización</Link>
        </article>
        <article className="bloque bloque-claro marca-pasaje">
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
