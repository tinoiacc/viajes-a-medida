import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { prisma } from '../src/lib/prisma.js';
import { importarCatalogo } from '../src/modulos/catalogo/etl.js';

async function limpiar() {
  // Vacía las tablas y reinicia los contadores de ID. Las cuentas de los agentes
  // (tabla usuario) no se tocan: se crean aparte con  npm run agente
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE segmento_aereo, opcion_aereo, tramo_aereo, detalle_aereo,
      opcion_servicio, opcion, destino_solicitado, solicitud,
      paquete_servicio, paquete, tarifa, servicio, proveedor, destino,
      parametro_comercial
    RESTART IDENTITY CASCADE
  `);
}

async function main() {
  await limpiar();

  // Los tres destinos de siempre se cargan acá, así conservan sus números (1, 2 y 3) en pruebas.http.
  // El Calafate queda sin servicios a propósito: sirve para ver el aviso "No hay servicios
  // disponibles" (HU-11, crit. 3). Los demás destinos los crea la importación de los CSV de demo,
  // que traen la provincia y el país de cada uno
  await prisma.destino.createMany({
    data: [
      { nombre: 'San Carlos de Bariloche', provincia: 'Río Negro', pais: 'Argentina' },
      { nombre: 'San Martín de los Andes', provincia: 'Neuquén', pais: 'Argentina' },
      { nombre: 'El Calafate', provincia: 'Santa Cruz', pais: 'Argentina' },
    ],
  });

  // Ejemplo para DEMO
  const desde = new Date('2026-01-01T00:00:00Z');
  await prisma.parametroComercial.createMany({
    data: [
      { concepto: 'Margen', aplicaA: 'Todos', valorPorcentual: 15, vigenciaDesde: desde },
      { concepto: 'Tasa', aplicaA: 'Todos', valorPorcentual: 3, vigenciaDesde: desde },
      { concepto: 'Impuesto', aplicaA: 'Alojamiento', valorPorcentual: 2.5, vigenciaDesde: desde },
    ],
  });

  const andes = await prisma.proveedor.create({
    data: { nombre: 'Andes Receptivo', monedaOperacion: 'USD' },
  });
  const lagos = await prisma.proveedor.create({
    data: { nombre: 'Lagos del Sur', monedaOperacion: 'ARS' },
  });

  for (const [proveedor, archivo] of [
    [andes, 'proveedor_andes.csv'],
    [lagos, 'proveedor_lagos.csv'],
  ]) {
    const ruta = new URL(`../../datos-demo/${archivo}`, import.meta.url);
    const contenido = await readFile(ruta, 'utf8');
    const resultado = await importarCatalogo(proveedor.id, contenido);
    console.log(`\n${proveedor.nombre}: ${resultado.importadas} filas importadas`);
    if (resultado.destinosCreados.length > 0) {
      console.log(`  + destinos creados: ${resultado.destinosCreados.join(', ')}`);
    }
    for (const r of resultado.rechazadas) {
      console.log(`  ✗ fila ${r.fila}: ${r.motivo}`);
    }
  }

  if ((await prisma.usuario.count()) === 0) {
    console.log('\nTodavía no hay ninguna cuenta de agente: creala con  npm run agente');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());