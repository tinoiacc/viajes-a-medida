import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { requiereAgente } from '../../middlewares/autenticacion.js';
import {
  filtroSolicitudes, parametroId, esquemaCambioEstado, parametrosTramo, esquemaAsignacionDestino,
} from './panel.esquemas.js';
import { listarSolicitudes, obtenerSolicitud, cambiarEstado, asignarDestino } from './panel.servicio.js';
import { generarOpciones } from '../ensamblaje/ensamblaje.servicio.js';
import { esquemaCotizacion } from '../aereo/aereo.esquemas.js';
import { crearCotizacion } from '../aereo/aereo.servicio.js';

export const rutasPanel = Router();

// Todas las rutas del panel requieren un agente con sesión iniciada
rutasPanel.use(requiereAgente);

// HU-10: listado, con filtros opcionales ?estado= y ?tipo=
rutasPanel.get('/solicitudes', async (req, res) => {
  res.json(await listarSolicitudes(filtroSolicitudes.parse(req.query)));
});

// HU-10 crit. 3: detalle de una solicitud
rutasPanel.get('/solicitudes/:id', async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await obtenerSolicitud(id));
});

// HU-15: cambio de estado (incluye validar la propuesta)
rutasPanel.patch('/solicitudes/:id/estado', validar(esquemaCambioEstado), async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await cambiarEstado(id, req.body.estado, req.usuario.id));
});

// "Otro destino": el agente le asigna un destino del catálogo al que pidió el cliente
rutasPanel.patch('/solicitudes/:id/destinos/:idTramo', validar(esquemaAsignacionDestino), async (req, res) => {
  const { id, idTramo } = parametrosTramo.parse(req.params);
  res.json(await asignarDestino(id, idTramo, req.body.idDestino));
});

// HU-11: armado automático de las opciones de viaje
rutasPanel.post('/solicitudes/:id/opciones', async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.status(201).json(await generarOpciones(id));
});

// Pedí tu aéreo: el agente carga una opción de vuelo que cotizó por sus propios medios
rutasPanel.post('/solicitudes/:id/cotizaciones', validar(esquemaCotizacion), async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.status(201).json(await crearCotizacion(id, req.body));
});
