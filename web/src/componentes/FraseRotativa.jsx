import { useRotacion } from '../lib/useRotacion.js';
import { ControlesRotacion } from './ControlesRotacion.jsx';

// Frases de la marca, sacadas del Instagram @valentiviajes. Para sumar una, se agrega a la lista
const FRASES = [
  'No se trata de ver más lugares, sino de vivirlos',
  'Los grandes viajes comienzan mucho antes de partir',
  'Soñar es el primer paso del viaje',
  'Nos gusta ser parte del comienzo de tu historia',
  'Un viaje pensado cambia todo',
  'Cada destino tiene muchas versiones',
  'Viajar, pero bien pensado',
  'Volar, vivir y vacacionar como soñás',
];

// Combinaciones de color de la marca; cada frase usa la siguiente
const COLORES = ['amarillo', 'azul', 'crema'];
const CADA = 5000; // milisegundos entre una frase y la siguiente

// Bloque de la página principal que va rotando las frases de la marca
export function FraseRotativa() {
  const { indice, elegir, pausada, pausar, rotando, conFoco } = useRotacion(FRASES.length, CADA);

  return (
    <section className={`frase-marca frase-${COLORES[indice % COLORES.length]}`} {...conFoco}>
      {/* key: al cambiar de frase, el ícono y el texto se vuelven a montar y repiten su animación de entrada */}
      <span key={`avion-${indice}`} className="icono-avion" aria-hidden="true" />
      <div className="frase-contenido">
        {/* Mientras rota sola no se anuncia cada frase; si la cambia el visitante, sí */}
        <div aria-live={rotando ? 'off' : 'polite'}>
          <p key={indice}>{FRASES[indice]}</p>
        </div>
        <ControlesRotacion etiquetas={FRASES.map((_, i) => `Ver la frase ${i + 1}`)} indice={indice} elegir={elegir}
          pausada={pausada} pausar={pausar} etiquetaPausa="Pausar las frases" />
      </div>
    </section>
  );
}
