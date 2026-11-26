import { useEffect, useState } from 'react';

// Frases de la marca, sacadas del Instagram @valentiviajes. Para sumar una, agregala a la lista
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
const CADA = 7000; // milisegundos entre una frase y la siguiente

// Bloque de la página principal que va rotando las frases de la marca
export function FraseRotativa() {
  const [indice, setIndice] = useState(0);
  const [pausada, setPausada] = useState(false); // la pausa el visitante con el botón
  const [conTeclado, setConTeclado] = useState(false); // mientras se recorren los botones con el teclado, tampoco cambia sola
  const rotando = FRASES.length > 1 && !pausada && !conTeclado;

  // Cada vez que cambia la frase (sola o con los puntitos) se reinicia la cuenta
  useEffect(() => {
    if (!rotando) return undefined;
    const reloj = setTimeout(() => setIndice((i) => (i + 1) % FRASES.length), CADA);
    return () => clearTimeout(reloj);
  }, [indice, rotando]);

  return (
    <section className={`frase-marca frase-${COLORES[indice % COLORES.length]}`}
      onFocus={(e) => setConTeclado(e.target.matches(':focus-visible'))} onBlur={() => setConTeclado(false)}>
      {/* key: al cambiar de frase, el ícono y el texto se vuelven a montar y repiten su animación de entrada */}
      <span key={`avion-${indice}`} className="icono-avion" aria-hidden="true" />
      <div className="frase-contenido">
        {/* Mientras rota sola no se anuncia cada frase; si la cambia el visitante, sí */}
        <div aria-live={rotando ? 'off' : 'polite'}>
          <p key={indice}>{FRASES[indice]}</p>
        </div>
        {FRASES.length > 1 && (
          <div className="frase-controles">
            {/* Lo que cambia solo durante más de 5 segundos tiene que poder pausarse (WCAG 2.2.2) */}
            <button type="button" className="frase-pausa" aria-label="Pausar las frases" aria-pressed={pausada}
              onClick={() => setPausada(!pausada)} />
            <div className="frase-puntos">
              {FRASES.map((frase, i) => (
                <button key={frase} type="button" aria-label={`Ver la frase ${i + 1}`}
                  aria-current={i === indice || undefined} onClick={() => setIndice(i)} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
