import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { esquemaAltaSolicitud } from './solicitudes.esquemas.js';
import { crearSolicitud } from './solicitudes.servicio.js';
import { consumirCupo } from '../seguimiento/limitador.js';

export const rutasSolicitudes = Router();

// HU-01: el cliente envía su solicitud (público, sin cuenta)
// Cada solicitud manda un correo con el remitente de la agencia: se limita cuántas se pueden enviar
// por conexión y por correo, para que nadie use el formulario para mandar correos en masa
rutasSolicitudes.post('/', validar(esquemaAltaSolicitud), async (req, res) => {
  consumirCupo(`solicitud-ip:${req.ip}`, 10, 60);              // 10 por hora por conexión
  consumirCupo(`solicitud-email:${req.body.email}`, 3, 24 * 60); // 3 por día por correo
  res.status(201).json(await crearSolicitud(req.body));
});