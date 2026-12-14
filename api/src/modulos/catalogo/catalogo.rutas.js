import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { validar } from '../../middlewares/validar.js';
import { requiereAgente } from '../../middlewares/autenticacion.js';
import {
  esquemaCargaManual, esquemaImportacion, parametroId, filtroMantenimiento, esquemaEdicionTarifa, esquemaEstadoServicio,
  esquemaProveedor, esquemaDestino,
} from './catalogo.esquemas.js';
import {
  cargarServicioManual, listarServicios, listarMantenimiento, editarTarifa, cambiarEstadoServicio, crearProveedor,
  crearDestino,
} from './catalogo.servicio.js';
import { importarCatalogo } from './etl.js';
import { PAISES } from './paises.js';

export const rutasCatalogo = Router();

// Destinos disponibles (público: los usa el asistente del cliente)
rutasCatalogo.get('/destinos', async (req, res) => {
  const destinos = await prisma.destino.findMany({
    orderBy: { nombre: 'asc' },
    select: { id: true, nombre: true, provincia: true, pais: true },
  });
  res.json(destinos);
});

// Países (público): el cliente elige uno cuando su destino no está en la lista, y el agente al crear un
// destino. Cambian solo con una versión nueva: el navegador los guarda una hora
rutasCatalogo.get('/paises', (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600').json(PAISES);
});

// Alta de un destino nuevo (solo agente), desde la carga manual o al asignar un "otro destino"
rutasCatalogo.post('/destinos', requiereAgente, validar(esquemaDestino), async (req, res) => {
  res.status(201).json(await crearDestino(req.body));
});

// Proveedores (solo agente): para elegir en el formulario de carga
rutasCatalogo.get('/proveedores', requiereAgente, async (req, res) => {
  const proveedores = await prisma.proveedor.findMany({ orderBy: { nombre: 'asc' } });
  res.json(proveedores);
});

// Alta de un proveedor nuevo (solo agente), desde la carga manual o la importación
rutasCatalogo.post('/proveedores', requiereAgente, validar(esquemaProveedor), async (req, res) => {
  res.status(201).json(await crearProveedor(req.body));
});

// Servicios existentes de un proveedor en un destino (autocompletado)
const filtroServicios = z.object({
  idProveedor: z.coerce.number().int().positive(),
  idDestino: z.coerce.number().int().positive(),
});
rutasCatalogo.get('/servicios', requiereAgente, async (req, res) => {
  const filtro = filtroServicios.parse(req.query);
  res.json(await listarServicios(filtro));
});

// HU-08, criterio 1: carga manual de un servicio
rutasCatalogo.post('/servicios', requiereAgente, validar(esquemaCargaManual), async (req, res) => {
  res.status(201).json(await cargarServicioManual(req.body));
});

// HU-08: importación con la plantilla estándar (ETL)
rutasCatalogo.post('/servicios/importar', requiereAgente, validar(esquemaImportacion), async (req, res) => {
  res.json(await importarCatalogo(req.body.idProveedor, req.body.contenido));
});

// ---------- HU-09: mantenimiento del catálogo ----------

// Criterio 2: listado con el estado de cada servicio (Vigente, Vencido o Baja)
rutasCatalogo.get('/servicios/mantenimiento', requiereAgente, async (req, res) => {
  res.json(await listarMantenimiento(filtroMantenimiento.parse(req.query)));
});

// Criterio 1: editar el monto y la vigencia de una tarifa
rutasCatalogo.patch('/tarifas/:id', requiereAgente, validar(esquemaEdicionTarifa), async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await editarTarifa(id, req.body));
});

// Criterio 3: dar de baja o reactivar un servicio
rutasCatalogo.patch('/servicios/:id/estado', requiereAgente, validar(esquemaEstadoServicio), async (req, res) => {
  const { id } = parametroId.parse(req.params);
  res.json(await cambiarEstadoServicio(id, req.body.activo));
});
