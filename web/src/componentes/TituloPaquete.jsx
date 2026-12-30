import { formatearPeriodo } from '../lib/formato.js';

// El título de un paquete con las fechas del viaje abajo, si las tiene.
// nivel: la etiqueta del título (h3 en la tarjeta del inicio, h1 en el detalle)
export function TituloPaquete({ paquete, nivel: Titulo }) {
  return (
    <div>
      <Titulo>{paquete.titulo}</Titulo>
      {paquete.viajeDesde && (
        <p className="fechas-paquete">{formatearPeriodo(paquete.viajeDesde, paquete.viajeHasta)}</p>
      )}
    </div>
  );
}
