import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { ErrorHttp } from './errores.js';

// Protege las rutas del panel: solo un agente con sesión válida puede pasar.
// Además de la firma del token, se mira la cuenta en la base: si se borró, si cambió la contraseña
// o si cerró sesión (versionSesion distinta), el token deja de valer aunque no haya vencido
export async function requiereAgente(req, res, next) {
  if (req.usuario) return next(); // ya se verificó antes en este mismo pedido (ver app.js)

  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    throw new ErrorHttp(401, 'Se requiere iniciar sesión');
  }

  let datos;
  try {
    datos = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new ErrorHttp(401, 'La sesión expiró o no es válida');
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: datos.id },
    select: { id: true, nombre: true, rol: true, versionSesion: true },
  });
  if (!usuario || usuario.versionSesion !== datos.ver) {
    throw new ErrorHttp(401, 'La sesión expiró o no es válida');
  }
  if (usuario.rol !== 'AGENTE') {
    throw new ErrorHttp(403, 'No tiene permisos para esta acción');
  }

  req.usuario = { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol };
  next();
}
