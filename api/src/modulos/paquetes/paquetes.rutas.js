import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { requiereAgente } from '../../middlewares/autenticacion.js';
import { parametroId } from '../catalogo/catalogo.esquemas.js';
import { esquemaAltaPaquete, esquemaEdicionPaquete } from './paquetes.esquemas.js';
import {
  listarPublicados, obtenerPublicado, obtenerImagen, listarTodos, crearPaquete, editarPaquete,
} from './paquetes.servicio.js';

// Envía la imagen con su tipo. nosniff: el navegador la trata siempre como imagen.
// Caché: la página pública pide la imagen con "?v=<fecha de modificación>", así que la dirección
// cambia cada vez que el agente edita el paquete: el navegador puede guardarla un año sin preguntar.
// El panel del agente, en cambio, la vuelve a pedir siempre (ve los cambios en el momento).
const enviarImagen = (delAgente) => async (req, res) => {
  const { id } = parametroId.parse(req.params);
  const { imagen, imagenTipo } = await obtenerImagen(id, { delAgente });
  res.type(imagenTipo)
    .set('X-Content-Type-Options', 'nosniff')
    .set('Cache-Control', delAgente ? 'private, no-cache' : 'public, max-age=31536000, immutable')
    .send(Buffer.from(imagen));
};

// Públicas: las usa la página principal
export const rutasPaquetes = Router();

rutasPaquetes.get('/', async (req, res) => {
  res.json(await listarPublicados());
});

rutasPaquetes.get('/:id', async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await obtenerPublicado(id));
});

rutasPaquetes.get('/:id/imagen', enviarImagen(false));

// Del panel del agente: listado completo, alta y modificación
export const rutasPaquetesAgente = Router();
rutasPaquetesAgente.use(requiereAgente);

rutasPaquetesAgente.get('/', async (req, res) => {
  res.json(await listarTodos());
});

rutasPaquetesAgente.get('/:id/imagen', enviarImagen(true));

rutasPaquetesAgente.post('/', validar(esquemaAltaPaquete), async (req, res) => {
  res.status(201).json(await crearPaquete(req.body));
});

rutasPaquetesAgente.put('/:id', validar(esquemaEdicionPaquete), async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await editarPaquete(id, req.body));
});
