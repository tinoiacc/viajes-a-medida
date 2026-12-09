import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { esquemaAltaSolicitud } from './solicitudes.esquemas.js';
import { crearSolicitud } from './solicitudes.servicio.js';
import { esquemaAltaAereo } from '../aereo/aereo.esquemas.js';
import { crearSolicitudAereo } from '../aereo/aereo.servicio.js';
import { consumirCupo } from '../seguimiento/limitador.js';

export const rutasSolicitudes = Router();

// Cada solicitud manda un correo con el remitente de la agencia: se limita cuántas se pueden enviar
// por conexión y por correo, para que nadie use los formularios para mandar correos en masa.
// El cupo es uno solo para los dos formularios: alternar entre uno y otro no da más envíos
function consumirCupoDeSolicitudes(req) {
  consumirCupo(`solicitud-ip:${req.ip}`, 10, 60);              // 10 por hora por conexión
  consumirCupo(`solicitud-email:${req.body.email}`, 3, 24 * 60); // 3 por día por correo
}

// HU-01: el cliente envía su solicitud de viaje (público, sin cuenta)
rutasSolicitudes.post('/', validar(esquemaAltaSolicitud), async (req, res) => {
  consumirCupoDeSolicitudes(req);
  res.status(201).json(await crearSolicitud(req.body));
});

// Pedí tu aéreo: el cliente pide la cotización de un pasaje (público, sin cuenta)
rutasSolicitudes.post('/aereo', validar(esquemaAltaAereo), async (req, res) => {
  consumirCupoDeSolicitudes(req);
  res.status(201).json(await crearSolicitudAereo(req.body));
});
