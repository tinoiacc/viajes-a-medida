import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { prisma } from '../src/lib/prisma.js';
import { importarDestinos } from '../src/modulos/catalogo/listaDestinos.js';

// Carga la lista de destinos que ve el cliente en el asistente (destinos.csv, en esta carpeta).
// Se usa desde la carpeta api con:
//   npm run destinos
// Agrega solo los destinos que faltan: se puede volver a correr después de sumarle filas al archivo.
// Sirve igual para la base de producción (con su DATABASE_URL)
async function main() {
  const contenido = await readFile(new URL('./destinos.csv', import.meta.url), 'utf8');
  const resultado = await importarDestinos(contenido);

  console.log(`Destinos nuevos: ${resultado.creados.length}. Ya estaban: ${resultado.yaEstaban}.`);
  for (const { fila, motivo } of resultado.rechazadas) {
    console.log(`  ✗ fila ${fila}: ${motivo}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
