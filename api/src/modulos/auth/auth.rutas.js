import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../lib/prisma.js';
import { validar } from '../../middlewares/validar.js';
import { requiereAgente } from '../../middlewares/autenticacion.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { conLimite } from '../seguimiento/limitador.js';

const esquemaLogin = z.object({
  email: z.string().trim().toLowerCase().email({ message: 'El correo no es válido' }).max(150),
  contrasena: z.string().min(1, { message: 'Ingrese la contraseña' }),
});

// La cuenta de las versiones anteriores, con la contraseña publicada en GitHub. npm run agente la borra,
// pero por las dudas nunca puede ingresar, aunque siga en alguna base
const CUENTA_DE_DEMO = 'agente@demo.com';

// Intentos fallidos seguidos antes de bloquear el ingreso por BLOQUEO_MINUTOS
const MAXIMO_INTENTOS = 5;
// Intentos fallidos desde una misma conexión, sumando todos los correos
const MAXIMO_INTENTOS_POR_IP = 20;

// Hash de una contraseña cualquiera: si el correo no existe se compara igual contra este,
// así la respuesta tarda lo mismo y no deja adivinar qué correos son de agentes
const HASH_DE_RELLENO = bcrypt.hashSync('sin-usuario', 12);

export const rutasAuth = Router();

// HU-07: ingreso del agente
rutasAuth.post('/login', validar(esquemaLogin), async (req, res) => {
  const { email, contrasena } = req.body;

  // Dos límites a la vez:
  // - por conexión (IP) y correo: frena a quien prueba contraseñas de una cuenta sin dejar afuera
  //   al agente, que entra desde otra conexión;
  // - por conexión sola: frena a quien prueba muchos correos distintos desde la misma conexión
  //   (con el primero solo, cambiar de correo le daba intentos nuevos sin fin)
  let usuario;
  const limites = [
    { clave: `login:${req.ip}:${email}`, maximo: MAXIMO_INTENTOS, reiniciaAlAcertar: true },
    { clave: `login-ip:${req.ip}`, maximo: MAXIMO_INTENTOS_POR_IP },
  ];
  const valida = await conLimite(limites, async () => {
    usuario = email === CUENTA_DE_DEMO ? null : await prisma.usuario.findUnique({ where: { email } });
    const coincide = await bcrypt.compare(contrasena, usuario?.hashContrasena ?? HASH_DE_RELLENO);
    return Boolean(usuario) && coincide;
  });

  // Mismo mensaje si falla el correo o la contraseña: no revela cuál de los dos es
  if (!valida) throw new ErrorHttp(401, 'Correo o contraseña incorrectos');

  // ver: la versión de la sesión. Si después cambia (nueva contraseña, cierre de sesión), el token deja de valer
  const token = jwt.sign(
    { id: usuario.id, ver: usuario.versionSesion },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
  res.json({ token, usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol } });
});

// Devuelve los datos del agente con sesión iniciada
rutasAuth.get('/yo', requiereAgente, (req, res) => {
  res.json({ usuario: req.usuario });
});

// Cierra la sesión: invalida los tokens ya entregados a este agente (en todos sus dispositivos)
rutasAuth.post('/salir', requiereAgente, async (req, res) => {
  await prisma.usuario.update({ where: { id: req.usuario.id }, data: { versionSesion: { increment: 1 } } });
  res.status(204).end();
});