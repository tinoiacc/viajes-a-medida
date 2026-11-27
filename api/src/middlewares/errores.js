import { ZodError } from 'zod';

// Error con código HTTP, para lanzar desde cualquier parte del código
export class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

// Convierte cualquier error en una respuesta JSON clara
export function manejarErrores(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Datos inválidos',
      detalles: err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })),
    });
  }
  if (err instanceof ErrorHttp) {
    return res.status(err.estado).json({ error: err.message });
  }
  // Restricción única de la base: por ejemplo, dos altas del mismo proveedor al mismo tiempo
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Ya existe un registro con esos datos' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la solicitud no es un JSON válido' });
  }
  // Errores al leer el cuerpo (demasiado grande, comprimido, cortado): son del cliente, no del servidor
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El contenido enviado es demasiado grande' });
  }
  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'No se pudo leer el contenido enviado' });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
}