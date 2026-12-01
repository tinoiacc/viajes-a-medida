import { useEffect, useState } from 'react';
import { api } from './api.js';

// Los datos de contacto de la agencia vienen de la API (api/.env): el teléfono se carga en un
// solo lugar y lo usan igual los correos y la web. Se piden una vez por visita y quedan guardados
let pedido = null;

export function useAgencia() {
  const [agencia, setAgencia] = useState(null);

  useEffect(() => {
    let vigente = true; // si la pantalla se cierra antes de la respuesta, no se actualiza nada
    pedido ??= api.agencia().catch(() => {
      pedido = null; // sin conexión: se vuelve a intentar la próxima vez
      return null;
    });
    pedido.then((datos) => {
      if (vigente) setAgencia(datos);
    });
    return () => {
      vigente = false;
    };
  }, []);

  return agencia;
}
