import { beforeEach, describe, expect, it, vi } from 'vitest';
import { esquemaAltaPaquete, esquemaEdicionPaquete } from '../src/modulos/paquetes/paquetes.esquemas.js';
import { hoyUTC } from '../src/modulos/catalogo/estadoServicio.js';

// Los primeros bytes de cada formato, más un relleno: alcanza para probar la verificación de la firma
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(16)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(8)]);
const comoDataUrl = (tipo, bytes) => `data:${tipo};base64,${bytes.toString('base64')}`;

const base = {
  titulo: 'Bariloche en familia',
  precio: 1250,
  moneda: 'USD',
  informacion: '7 noches con desayuno y excursiones.',
  mostrarHasta: '2027-01-25',
  imagen: comoDataUrl('image/png', PNG),
};

const camposConError = (esquema, datos) => {
  const r = esquema.safeParse(datos);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('Esquema del paquete', () => {
  it('acepta un paquete completo y lo publica por defecto', () => {
    const r = esquemaAltaPaquete.parse(base);
    expect(r.publicado).toBe(true);
    expect(r.imagen.tipo).toBe('image/png');
    expect(r.imagen.bytes.equals(PNG)).toBe(true);
  });

  it('acepta imágenes JPG, PNG y WEBP de verdad', () => {
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: comoDataUrl('image/jpeg', JPG) })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: comoDataUrl('image/webp', WEBP) })).toEqual([]);
  });

  it('rechaza un archivo que dice ser imagen pero no lo es (por ejemplo, un HTML)', () => {
    const html = Buffer.from('<html><script>alert(1)</script></html>');
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: comoDataUrl('image/png', html) })).toEqual(['imagen']);
  });

  it('rechaza una imagen cuyo tipo no coincide con su contenido', () => {
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: comoDataUrl('image/jpeg', PNG) })).toEqual(['imagen']);
  });

  it('rechaza otros formatos y textos que no son base64', () => {
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: comoDataUrl('image/gif', PNG) })).toEqual(['imagen']);
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: 'data:image/png;base64,<<no es base64>>' })).toEqual(['imagen']);
  });

  it('rechaza una imagen de más de 2 MB', () => {
    const grande = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]);
    expect(camposConError(esquemaAltaPaquete, { ...base, imagen: comoDataUrl('image/png', grande) })).toEqual(['imagen']);
  });

  it('al crear, la imagen es obligatoria; al editar, no (se mantiene la anterior)', () => {
    const { imagen, ...sinImagen } = base;
    expect(imagen).toBeDefined();
    expect(camposConError(esquemaAltaPaquete, sinImagen)).toEqual(['imagen']);
    expect(camposConError(esquemaEdicionPaquete, sinImagen)).toEqual([]);
  });

  it('el precio tiene que ser positivo y entrar en la columna Decimal(12,2)', () => {
    expect(camposConError(esquemaAltaPaquete, { ...base, precio: 0 })).toEqual(['precio']);
    expect(camposConError(esquemaAltaPaquete, { ...base, precio: 9999999999.99 })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...base, precio: 1e15 })).toEqual(['precio']);
  });

  it('la aclaración del precio es de una lista cerrada, o vacía', () => {
    expect(camposConError(esquemaAltaPaquete, { ...base, aclaracionPrecio: 'POR_PERSONA' })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...base, aclaracionPrecio: '' })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...base, aclaracionPrecio: 'GRATIS' })).toEqual(['aclaracionPrecio']);
  });

  it('las fechas del viaje van las dos juntas y en orden', () => {
    expect(camposConError(esquemaAltaPaquete, { ...base, viajeDesde: '2027-02-01', viajeHasta: '2027-02-08' })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...base, viajeDesde: null, viajeHasta: null })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...base, viajeDesde: '2027-02-01' })).toEqual(['viajeHasta']);
    expect(camposConError(esquemaAltaPaquete, { ...base, viajeDesde: '2027-02-08', viajeHasta: '2027-02-01' })).toEqual(['viajeHasta']);
  });

  it('"mostrar hasta" es obligatoria y no puede pasar el inicio del viaje', () => {
    const viaje = { ...base, viajeDesde: '2027-02-01', viajeHasta: '2027-02-08' };
    expect(camposConError(esquemaAltaPaquete, { ...base, mostrarHasta: '' })).toEqual(['mostrarHasta']);
    expect(camposConError(esquemaAltaPaquete, { ...base, mostrarHasta: null })).toEqual(['mostrarHasta']);
    expect(camposConError(esquemaAltaPaquete, { ...viaje, mostrarHasta: '2027-02-01' })).toEqual([]);
    expect(camposConError(esquemaAltaPaquete, { ...viaje, mostrarHasta: '2027-02-02' })).toEqual(['mostrarHasta']);
  });
});

// La base se reemplaza por una simulada: alcanza para ver qué se le pide y qué se responde
const db = vi.hoisted(() => ({ paquetes: [], pedidos: [], tipoCambio: null }));
vi.mock('../src/lib/prisma.js', () => ({
  prisma: {
    paqueteAgencia: {
      findMany: async (consulta) => {
        db.pedidos.push(consulta);
        return db.paquetes;
      },
      findFirst: async (consulta) => {
        db.pedidos.push(consulta);
        return db.paquetes[0] ?? null;
      },
    },
    // El último tipo de cambio cargado en el panel
    tipoCambio: { findFirst: async () => db.tipoCambio },
  },
}));

const { listarPublicados, listarTodos, obtenerImagen } = await import('../src/modulos/paquetes/paquetes.servicio.js');

describe('Paquetes que ve el cliente', () => {
  beforeEach(() => {
    db.paquetes = [];
    db.pedidos = [];
    db.tipoCambio = { pesosPorDolar: '1000', fecha: new Date() };
  });

  it('pide solo los publicados que no pasaron su último día, y nunca la imagen', async () => {
    await listarPublicados();
    const [{ where, omit }] = db.pedidos;
    expect(where).toEqual({ publicado: true, mostrarHasta: { gte: expect.any(Date) } });
    expect(omit).toEqual({ imagen: true });
  });

  it('la imagen pública sigue la misma regla; la del agente no', async () => {
    db.paquetes = [{ imagen: Buffer.alloc(1), imagenTipo: 'image/png' }];
    await obtenerImagen(1);
    await obtenerImagen(1, { delAgente: true });
    expect(db.pedidos[0].where).toMatchObject({ id: 1, publicado: true });
    expect(db.pedidos[1].where).toEqual({ id: 1 });
  });

  it('al agente le marca los vencidos y le pasa el precio a dólares', async () => {
    db.paquetes = [
      { id: 1, precio: '1500000', moneda: 'ARS', mostrarHasta: new Date('2020-01-10') },
      { id: 2, precio: '900', moneda: 'USD', mostrarHasta: hoyUTC() },
    ];
    const [viejo, ultimoDia] = await listarTodos();
    expect(viejo).toMatchObject({ vencido: true, precio: 1500000, precioUsd: 1500 });
    expect(ultimoDia).toMatchObject({ vencido: false, precio: 900, precioUsd: 900 });
  });

  it('sin tipo de cambio cargado, un paquete en pesos queda sin precio en dólares', async () => {
    db.tipoCambio = null;
    db.paquetes = [{ id: 1, precio: '1500000', moneda: 'ARS', mostrarHasta: hoyUTC() }];
    const [paquete] = await listarTodos();
    expect(paquete).toMatchObject({ precio: 1500000, precioUsd: null });
  });
});
