// La pausa y los puntitos de lo que va rotando solo (useRotacion). Toman el color del texto
// del bloque, así sirven igual sobre el azul, el amarillo y el blanco
export function ControlesRotacion({ etiquetas, indice, elegir, pausada, pausar, etiquetaPausa }) {
  if (etiquetas.length < 2) return null;
  return (
    <div className="rotacion-controles">
      {/* Lo que cambia solo durante más de 5 segundos tiene que poder pausarse (WCAG 2.2.2) */}
      <button type="button" className="rotacion-pausa" aria-label={etiquetaPausa} aria-pressed={pausada} onClick={pausar} />
      <div className="rotacion-puntos">
        {etiquetas.map((etiqueta, i) => (
          <button key={etiqueta} type="button" aria-label={etiqueta}
            aria-current={i === indice || undefined} onClick={() => elegir(i)} />
        ))}
      </div>
    </div>
  );
}
