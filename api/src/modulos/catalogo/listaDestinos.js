import { parse } from 'csv-parse/sync';
import { prisma } from '../../lib/prisma.js';
import { normalizar } from '../../lib/formato.js';
import { paisDeLaLista } from './paises.js';

const LARGO_MAXIMO = 100; // el de las columnas nombre y provincia

// Carga la lista de destinos del asistente: un CSV con las columnas destino, provincia y pais
// (prisma/destinos.csv, con  npm run destinos). Agrega solo los que faltan: los que ya están
// (comparando el nombre sin mayúsculas ni acentos, como la importación del catálogo) no se tocan,
// así se puede volver a correr después de sumarle filas al archivo.
// Acepta coma o punto y coma, porque el Excel en español guarda el CSV con punto y coma
export async function importarDestinos(contenido) {
  const filas = parse(contenido, {
    columns: true, delimiter: [',', ';'], skip_empty_lines: true, trim: true, bom: true,
  });
  const yaCargados = await prisma.destino.findMany({ select: { nombre: true } });
  const nombres = new Set(yaCargados.map((d) => normalizar(d.nombre)));

  const resultado = { creados: [], yaEstaban: 0, rechazadas: [] };
  const nuevos = [];
  for (const [i, f] of filas.entries()) {
    const fila = i + 2; // la fila 1 es el encabezado
    const pais = paisDeLaLista(f.pais);
    if (!f.destino || !f.provincia) {
      resultado.rechazadas.push({ fila, motivo: 'faltan el destino o la provincia' });
    } else if (f.destino.length > LARGO_MAXIMO || f.provincia.length > LARGO_MAXIMO) {
      resultado.rechazadas.push({ fila, motivo: `el destino y la provincia no pueden superar los ${LARGO_MAXIMO} caracteres` });
    } else if (!pais) {
      resultado.rechazadas.push({ fila, motivo: `el país "${f.pais ?? ''}" no está en la lista de países` });
    } else if (nombres.has(normalizar(f.destino))) {
      resultado.yaEstaban++;
    } else {
      nombres.add(normalizar(f.destino)); // si el archivo lo repite, entra una sola vez
      nuevos.push({ nombre: f.destino, provincia: f.provincia, pais });
    }
  }

  await prisma.destino.createMany({ data: nuevos });
  resultado.creados = nuevos.map((d) => d.nombre);
  return resultado;
}
