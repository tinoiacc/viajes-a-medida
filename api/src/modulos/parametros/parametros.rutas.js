import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { requiereAgente } from '../../middlewares/autenticacion.js';
import { parametroId } from '../catalogo/catalogo.esquemas.js';
import { esquemaParametro, esquemaTipoCambio } from './parametros.esquemas.js';
import { listarParametros, crearParametro, editarParametro, quitarParametro } from './parametros.servicio.js';
import { tipoCambioVigente, cargarTipoCambio } from './tipoCambio.servicio.js';

// Márgenes, comisiones, tasas e impuestos, y el tipo de cambio: los carga y los cambia el agente desde el panel
export const rutasParametros = Router();
rutasParametros.use(requiereAgente);

// El tipo de cambio vigente (null si todavía no se cargó) y la carga de uno nuevo
rutasParametros.get('/tipo-cambio', async (req, res) => {
  res.json(await tipoCambioVigente());
});

rutasParametros.post('/tipo-cambio', validar(esquemaTipoCambio), async (req, res) => {
  res.status(201).json(await cargarTipoCambio(req.body));
});

rutasParametros.get('/', async (req, res) => {
  res.json(await listarParametros());
});

rutasParametros.post('/', validar(esquemaParametro), async (req, res) => {
  res.status(201).json(await crearParametro(req.body));
});

rutasParametros.put('/:id', validar(esquemaParametro), async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await editarParametro(id, req.body));
});

rutasParametros.delete('/:id', async (req, res) => {
  const { id } = parametroId.parse(req.params);
  await quitarParametro(id);
  res.status(204).end();
});
