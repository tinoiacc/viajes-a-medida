import { ACLARACIONES } from '../lib/paquetes.js';

// El precio de un paquete: la aclaración ("Desde") arriba y el monto con su moneda abajo
export function PrecioPaquete({ paquete }) {
  return (
    <div className="precio-paquete">
      {paquete.aclaracionPrecio && <span>{ACLARACIONES[paquete.aclaracionPrecio]}</span>}
      <strong>{paquete.moneda} {paquete.precio.toLocaleString('es-AR')}</strong>
    </div>
  );
}
