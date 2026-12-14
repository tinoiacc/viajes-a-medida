import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Base de datos en memoria: alcanza para probar la carga de la lista sin PostgreSQL
const db = vi.hoisted(() => {
  const estado = { destinos: [] };
  return {
    estado,
    reiniciar: () => { estado.destinos = []; },
    prisma: {
      destino: {
        findMany: async () => estado.destinos.map((d) => ({ ...d })),
        createMany: async ({ data }) => {
          estado.destinos.push(...data.map((d, i) => ({ id: estado.destinos.length + i + 1, ...d })));
          return { count: data.length };
        },
      },
    },
  };
});

vi.mock('../src/lib/prisma.js', () => ({ prisma: db.prisma }));

const { importarDestinos } = await import('../src/modulos/catalogo/listaDestinos.js');
const { PAISES } = await import('../src/modulos/catalogo/paises.js');
const { datosCiudades } = await import('../src/modulos/aereo/ciudades.js');

const LISTA = readFileSync(new URL('../prisma/destinos.csv', import.meta.url), 'utf8');

beforeEach(() => db.reiniciar());

describe('Lista de destinos del asistente (npm run destinos)', () => {
  it('la lista que viene con el proyecto se carga entera: sin filas rechazadas ni destinos repetidos', async () => {
    const filas = LISTA.trim().split('\n').length - 1; // sin el encabezado
    const r = await importarDestinos(LISTA);
    expect(r.rechazadas).toEqual([]);
    expect(r.creados).toHaveLength(filas);
  });

  it('se puede volver a correr: los destinos que ya están no se cargan de nuevo', async () => {
    const primera = await importarDestinos(LISTA);
    const segunda = await importarDestinos(LISTA);
    expect(segunda).toMatchObject({ creados: [], yaEstaban: primera.creados.length });
  });

  it('un destino ya cargado se reconoce aunque esté escrito sin acentos ni mayúsculas', async () => {
    db.estado.destinos.push({ id: 1, nombre: 'Florianópolis', provincia: 'Santa Catarina', pais: 'Brasil' });
    const r = await importarDestinos('destino,provincia,pais\nflorianopolis,Santa Catarina,Brasil');
    expect(r).toMatchObject({ creados: [], yaEstaban: 1 });
  });

  it('acepta el punto y coma del Excel en español, y el país se guarda como está en la lista', async () => {
    const r = await importarDestinos('destino;provincia;pais\nHội An;Quang Nam;vietnam');
    expect(r.creados).toEqual(['Hội An']);
    expect(db.estado.destinos[0]).toMatchObject({ nombre: 'Hội An', provincia: 'Quang Nam', pais: 'Vietnam' });
  });

  it('una fila incompleta o con un país que no está en la lista se informa, y las demás se cargan', async () => {
    const r = await importarDestinos('destino,provincia,pais\nTilcara,,Argentina\nCusco,Cusco,Perú\nSapporo,Hokkaido,Japon\nX,Y,Narnia');
    expect(r.creados).toEqual(['Cusco', 'Sapporo']);
    expect(r.rechazadas).toEqual([
      { fila: 2, motivo: 'faltan el destino o la provincia' },
      { fila: 5, motivo: 'el país "Narnia" no está en la lista de países' },
    ]);
  });

  it('el mismo destino dos veces en el archivo se carga una sola vez', async () => {
    const r = await importarDestinos('destino,provincia,pais\nCusco,Cusco,Perú\ncusco,Cusco,Perú');
    expect(r).toMatchObject({ creados: ['Cusco'], yaEstaban: 1 });
  });
});

describe('Lista de países', () => {
  it('no tiene países repetidos', () => {
    expect(new Set(PAISES).size).toBe(PAISES.length);
  });

  it('los países de la lista de ciudades del pedido de aéreo están escritos igual', () => {
    const { paises } = datosCiudades();
    const faltan = paises.filter((p) => p !== 'Otro país' && !PAISES.includes(p));
    expect(faltan).toEqual([]);
  });
});
