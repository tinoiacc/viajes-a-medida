import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { validar } from '../../middlewares/validar.js';
import { requiereAgente } from '../../middlewares/autenticacion.js';
import {
  esquemaCargaManual, esquemaImportacion, parametroId, filtroMantenimiento, esquemaEdicionTarifa, esquemaEstadoServicio,
} from './catalogo.esquemas.js';
import {
  cargarServicioManual, listarServicios, listarMantenimiento, editarTarifa, cambiarEstadoServicio,
} from './catalogo.servicio.js';
import { importarCatalogo } from './etl.js';

export const rutasCatalogo = Router();

// Destinos disponibles (público: los usa el asistente del cliente)
rutasCatalogo.get('/destinos', async (req, res) => {
  const destinos = await prisma.destino.findMany({
    orderBy: { nombre: 'asc' },
    select: { id: true, nombre: true, provincia: true },
  });
  res.json(destinos);
});

// Proveedores (solo agente): para elegir en el formulario de carga
rutasCatalogo.get('/proveedores', requiereAgente, async (req, res) => {
  const proveedores = await prisma.proveedor.findMany({ orderBy: { nombre: 'asc' } });
  res.json(proveedores);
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
