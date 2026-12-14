import { useEffect, useState } from 'react';

// Lo que va rotando solo (las frases de la marca y la portada del inicio): cada tantos milisegundos pasa
// al siguiente. Se queda quieto si el visitante lo pausa, mientras recorre sus botones con el teclado
// y, si se pide, mientras tiene el mouse sobre algo (por ejemplo, los botones, para que no cambie justo cuando va a hacer clic)
export function useRotacion(cantidad, cada) {
  const [indice, setIndice] = useState(0);
  const [pausada, setPausada] = useState(false);
  const [conTeclado, setConTeclado] = useState(false);
  const [conMouse, setConMouse] = useState(false);
  const [yaCambio, setYaCambio] = useState(false); // si ya cambió alguna vez desde que se abrió la página
  const rotando = cantidad > 1 && !pausada && !conTeclado && !conMouse;

  // Cada vez que cambia (sola o con los puntitos) se reinicia la cuenta
  useEffect(() => {
    if (!rotando) return undefined;
    const reloj = setTimeout(() => {
      setIndice((i) => (i + 1) % cantidad);
      setYaCambio(true);
    }, cada);
    return () => clearTimeout(reloj);
  }, [indice, rotando, cantidad, cada]);

  return {
    indice,
    elegir: (i) => {
      setIndice(i);
      setYaCambio(true);
    },
    pausada,
    pausar: () => setPausada(!pausada),
    rotando,
    yaCambio,
    // Para el elemento que rota: <section {...conFoco}>
    conFoco: {
      onFocus: (e) => setConTeclado(e.target.matches(':focus-visible')),
      onBlur: () => setConTeclado(false),
    },
    conMouseEncima: {
      onMouseEnter: () => setConMouse(true),
      onMouseLeave: () => setConMouse(false),
    },
  };
}
