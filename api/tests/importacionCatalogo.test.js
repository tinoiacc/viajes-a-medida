import { beforeEach, describe, expect, it, vi } from 'vitest';

// Base de datos en memoria: alcanza para probar la importación sin PostgreSQL.
// Las transacciones guardan los cambios en una copia y la aplican recién al terminar bien,
// como hace la base de verdad (si algo falla, no queda nada)
const db = vi.hoisted(() => {
  const estado = { destinos: [], proveedores: [], servicios: [], tarifas: [] };
  const tablas = (e) => ({
    proveedor: {
      findUnique: async ({ where }) => e.proveedores.find((p) => p.id === where.id) ?? null,
    },
    destino: {
      findMany: async () => e.destinos.map((d) => ({ ...d })),
      create: async ({ data }) => {
        if (e.destinos.some((d) => d.nombre === data.nombre)) {
          throw Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
        }
        const d = { id: e.destinos.length + 1, ...data };
        e.destinos.push(d);
        return d;
      },
    },
    servicio: {
      findFirst: async ({ where }) => e.servicios.find((s) =>
        s.idProveedor === where.idProveedor && s.idDestino === where.idDestino
        && s.tipo === where.tipo && s.nombre === where.nombre) ?? null,
      create: async ({ data }) => {
        const s = { id: e.servicios.length + 1, activo: true, ...data };
        e.servicios.push(s);
        return s;
      },
      update: async ({ where, data }) => Object.assign(e.servicios.find((s) => s.id === where.id), data),
    },
    tarifa: {
      create: async ({ data }) => {
        if (data.montoNeto === 666) throw new Error('falla de la base en el medio de la carga');
        const t = { id: e.tarifas.length + 1, ...data };
        e.tarifas.push(t);
        return t;
      },
    },
  });
  return {
    estado,
    reiniciar() {
      Object.assign(estado, {
        destinos: [{ id: 1, nombre: 'San Carlos de Bariloche', provincia: 'Río Negro', pais: 'Argentina' }],
        proveedores: [{ id: 1, nombre: 'Andes Receptivo', monedaOperacion: 'USD' }],
        servicios: [],
        tarifas: [],
      });
    },
    prisma: {
      ...tablas(estado),
      $transaction: async (fn) => {
        const copia = structuredClone(estado);
        const resultado = await fn(tablas(copia));
        Object.assign(estado, copia);
        return resultado;
      },
    },
  };
});

vi.mock('../src/lib/prisma.js', () => ({ prisma: db.prisma }));

const { importarCatalogo } = await import('../src/modulos/catalogo/etl.js');
const { unificar } = await import('../src/modulos/catalogo/catalogo.servicio.js');
const { numero, fecha } = await import('../src/modulos/catalogo/perfiles.js');

const ENCABEZADO = 'tipo,destino,servicio,categoria,tarifa_neta,moneda,base,vigencia_desde,vigencia_hasta,provincia,pais';
const fila = (destino, servicio, provincia = '', pais = '', tarifa = '100.00') =>
  `Excursion,${destino},${servicio},,${tarifa},USD,1,2026-11-01,2027-03-31,${provincia},${pais}`;
const csv = (...filas) => [ENCABEZADO, ...filas].join('\n');

beforeEach(() => db.reiniciar());

describe('Importación del catálogo con destinos nuevos (HU-08)', () => {
  it('un destino que ya existe se usa, aunque esté escrito sin acentos ni mayúsculas', async () => {
    const r = await importarCatalogo(1, csv(fila('san carlos de bariloche', 'Circuito Chico')));
    expect(r).toMatchObject({ importadas: 1, rechazadas: [], destinosCreados: [] });
    expect(db.estado.servicios[0].idDestino).toBe(1);
  });

  it('un destino nuevo con provincia se crea una sola vez, aunque aparezca en varias filas', async () => {
    const r = await importarCatalogo(1, csv(
      fila('Ushuaia', 'Tren del Fin del Mundo', 'Tierra del Fuego', 'Argentina'),
      fila('Ushuaia', 'Navegación Canal Beagle', 'Tierra del Fuego', 'Argentina'),
    ));
    expect(r.importadas).toBe(2);
    expect(r.destinosCreados).toEqual(['Ushuaia']);
    expect(db.estado.destinos.filter((d) => d.nombre === 'Ushuaia')).toHaveLength(1);
  });

  it('sin país, el destino nuevo queda en Argentina', async () => {
    await importarCatalogo(1, csv(fila('Cariló', 'Cabalgata', 'Buenos Aires')));
    expect(db.estado.destinos.at(-1)).toMatchObject({ nombre: 'Cariló', pais: 'Argentina' });
  });

  it('un destino nuevo sin provincia se rechaza con un motivo claro, y las demás filas se cargan', async () => {
    const r = await importarCatalogo(1, csv(
      fila('Tilcara', 'Quebrada de Humahuaca'),
      fila('San Carlos de Bariloche', 'Cerro Catedral'),
    ));
    expect(r.importadas).toBe(1);
    expect(r.rechazadas).toEqual([{ fila: 2, motivo: expect.stringContaining('destino no registrado: Tilcara') }]);
    expect(db.estado.destinos.some((d) => d.nombre === 'Tilcara')).toBe(false);
  });

  it('la provincia y el país escritos casi igual que uno existente se unifican', async () => {
    await importarCatalogo(1, csv(fila('El Bolsón', 'Cerro Piltriquitrón', 'rio negro', 'ARGENTINA')));
    expect(db.estado.destinos.at(-1)).toMatchObject({ provincia: 'Río Negro', pais: 'Argentina' });
  });

  it('un país que no está en la lista de países rechaza la fila', async () => {
    const r = await importarCatalogo(1, csv(fila('Sapporo', 'Festival de la nieve', 'Hokkaido', 'Japon del Norte')));
    expect(r.importadas).toBe(0);
    expect(r.rechazadas).toEqual([{ fila: 2, motivo: 'el país no está en la lista de países' }]);
  });

  it('si la base falla en el medio, no queda nada guardado (ni el destino nuevo)', async () => {
    const contenido = csv(
      fila('Ushuaia', 'Tren del Fin del Mundo', 'Tierra del Fuego', 'Argentina'),
      fila('San Carlos de Bariloche', 'Servicio que hace fallar la base', '', '', '666'),
    );
    await expect(importarCatalogo(1, contenido)).rejects.toThrow('falla de la base');
    expect(db.estado.destinos).toHaveLength(1);
    expect(db.estado.servicios).toHaveLength(0);
    expect(db.estado.tarifas).toHaveLength(0);
  });

  it('un archivo que no es CSV se rechaza entero', async () => {
    await expect(importarCatalogo(1, 'a,b\n"sin cerrar')).rejects.toMatchObject({ estado: 400 });
  });
});

describe('Archivo guardado con Excel en español', () => {
  // Punto y coma entre columnas, coma decimal, punto de miles, fechas dd/mm/aaaa, la marca BOM al
  // principio, encabezados escritos a mano y una fila vacía que deja Excel al borrar celdas
  const EXCEL = '\uFEFFTipo;Destino;Servicio;Categoría;Tarifa neta;Moneda;Base;Vigencia desde;Vigencia hasta;Provincia;País\n'
    + 'Alojamiento;San Carlos de Bariloche;Posada del Río;3;169.400,50;ars;2;06/01/2027;31/01/2027;;\n'
    + ';;;;;;;;;;\n'
    + 'Traslado;Ushuaia;Traslado aeropuerto;;25,5;USD;1;1/2/27;28/02/2027;Tierra del Fuego;Argentina\n';

  it('se importa igual que el CSV con comas', async () => {
    const r = await importarCatalogo(1, EXCEL);
    expect(r).toMatchObject({ importadas: 2, rechazadas: [], destinosCreados: ['Ushuaia'] });
    expect(db.estado.tarifas.map((t) => [t.montoNeto, t.moneda])).toEqual([[169400.5, 'ARS'], [25.5, 'USD']]);
    expect(db.estado.tarifas[0]).toMatchObject({
      vigenciaDesde: new Date('2027-01-06T00:00:00Z'), vigenciaHasta: new Date('2027-01-31T00:00:00Z'),
    });
    expect(db.estado.tarifas[1].vigenciaDesde).toEqual(new Date('2027-02-01T00:00:00Z'));
  });

  it('los números y las fechas se leen según el formato del archivo', () => {
    expect(numero('169.400,50', true)).toBe(169400.5);
    expect(numero('169400.50', false)).toBe(169400.5);
    expect(numero('', true)).toBeNaN();
    expect(fecha('2027-01-31')).toEqual(new Date('2027-01-31T00:00:00Z'));
    expect(fecha('31/01/2027')).toEqual(new Date('2027-01-31T00:00:00Z'));
    expect(fecha('31/02/2027').getTime()).toBeNaN(); // ese día no existe
    expect(fecha('enero 2027').getTime()).toBeNaN();
  });
});

describe('Unificar provincias', () => {
  it('usa la forma ya cargada si solo cambian acentos o mayúsculas', () => {
    expect(unificar('rio negro', ['Río Negro', 'Neuquén'])).toBe('Río Negro');
    expect(unificar('NEUQUÉN', ['Río Negro', 'Neuquén'])).toBe('Neuquén');
  });

  it('si no hay ninguna parecida, queda como se escribió', () => {
    expect(unificar('Chubut', ['Río Negro', 'Neuquén'])).toBe('Chubut');
  });
});
