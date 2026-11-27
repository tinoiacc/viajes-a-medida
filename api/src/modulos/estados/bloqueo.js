import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';

// Hace las verificaciones y los cambios sobre una solicitud (su estado y sus opciones) en una sola
// transacción, con la fila de la solicitud bloqueada. Si dos pedidos llegan juntos (dos agentes o dos
// pestañas), el segundo espera al primero y verifica sobre lo que el primero dejó guardado.
// Si algo falla en el medio, no queda nada a medias.
// Adentro de "cambios" todo se lee y se guarda con tx (no con prisma): así va por la misma conexión
// que tiene el bloqueo. Con prisma se pediría otra conexión mientras esta sigue tomada, y en un
// hosting con pocas conexiones el pedido se quedaría esperando hasta vencer.
export function conSolicitudBloqueada(idSolicitud, cambios) {
  return prisma.$transaction(async (tx) => {
    const filas = await tx.$queryRaw`SELECT id FROM solicitud WHERE id = ${idSolicitud} FOR UPDATE`;
    if (filas.length === 0) throw new ErrorHttp(404, 'La solicitud no existe');
    return cambios(tx);
  }, { timeout: 30000 });
}
