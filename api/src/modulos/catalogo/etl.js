import { parse } from 'csv-parse/sync';
import { prisma } from '../../lib/prisma.js';
import { ErrorHttp } from '../../middlewares/errores.js';
import { perfiles, FORMATO_ESTANDAR, normalizar } from './perfiles.js';
import { filaComun } from './catalogo.esquemas.js';
import { guardarServicio, unificar } from './catalogo.servicio.js';

// E: Extracción. El separador es el del perfil o, si no tiene uno, el que use el encabezado: coma, o
// punto y coma (así guarda los CSV Excel en español, y entonces la coma separa los decimales).
// Los nombres de las columnas se comparan sin mayúsculas ni tildes ("Tarifa neta" = "tarifa_neta"),
// y las filas vacías (las que deja Excel al borrar celdas: ";;;;") se saltean
function extraer(contenido, perfil) {
  const delimitador = perfil.delimitador ?? (contenido.split('\n', 1)[0].includes(';') ? ';' : ',');
  const registros = parse(contenido, {
    columns: (encabezado) => encabezado.map((c) => normalizar(c).replace(/\s+/g, '_')),
    delimiter: delimitador,
    skip_empty_lines: true,
    skip_records_with_empty_values: true,
    trim: true,
    bom: true,
  });
  return { registros, comaDecimal: delimitador === ';' };
}

export async function importarCatalogo(idProveedor, contenido) {
  const proveedor = await prisma.proveedor.findUnique({ where: { id: idProveedor } });
  if (!proveedor) throw new ErrorHttp(400, 'El proveedor no existe');

  // Perfil propio del proveedor o, si no tiene, la plantilla estándar
  const perfil = perfiles[proveedor.nombre] ?? FORMATO_ESTANDAR;

  let registros, comaDecimal;
  try {
    ({ registros, comaDecimal } = extraer(contenido, perfil));
  } catch {
    throw new ErrorHttp(400, 'El archivo no tiene un formato CSV válido');
  }

  // T: Transformación al formato común + validación (mismas reglas que la carga manual).
  // Primero se valida todo el archivo, así una fila mala no deja la importación a medias
  const resultado = { importadas: 0, rechazadas: [], destinosCreados: [] };
  const validas = [];
  for (const [i, registro] of registros.entries()) {
    const fila = i + 2; // la fila 1 es el encabezado
    const validacion = filaComun.safeParse(perfil.transformar(registro, { comaDecimal }));
    if (validacion.success) validas.push({ fila, datos: validacion.data });
    else resultado.rechazadas.push({ fila, motivo: validacion.error.issues[0].message });
  }

  // L: Carga, toda en una transacción: si algo falla no se guarda nada
  await prisma.$transaction(async (tx) => {
    const destinos = await tx.destino.findMany();
    const idPorNombre = new Map(destinos.map((d) => [normalizar(d.nombre), d.id]));

    for (const { fila, datos } of validas) {
      let idDestino = idPorNombre.get(normalizar(datos.destino));

      // Destino nuevo: se crea si la fila trae la provincia (el país, de la lista de países; si falta, Argentina).
      // Queda en el mapa, así las filas siguientes con el mismo destino no lo vuelven a crear
      if (!idDestino && datos.provincia) {
        const destino = await tx.destino.create({
          data: {
            nombre: datos.destino,
            provincia: unificar(datos.provincia, destinos.map((d) => d.provincia)),
            pais: datos.pais ?? 'Argentina',
          },
        });
        destinos.push(destino);
        idDestino = destino.id;
        idPorNombre.set(normalizar(destino.nombre), destino.id);
        resultado.destinosCreados.push(destino.nombre);
      }

      if (!idDestino) {
        resultado.rechazadas.push({
          fila,
          motivo: `destino no registrado: ${datos.destino} (completá la provincia para que se cree)`,
        });
        continue;
      }

      await guardarServicio(proveedor.id, idDestino, datos, tx);
      resultado.importadas++;
    }
  }, { timeout: 60000 });

  resultado.rechazadas.sort((a, b) => a.fila - b.fila);
  return resultado;
}
