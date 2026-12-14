import { beforeEach, describe, expect, it, vi } from 'vitest';
import { esquemaTipoCambio } from '../src/modulos/parametros/parametros.esquemas.js';

// La base se reemplaza por una simulada con la tabla de tipos de cambio
const db = vi.hoisted(() => ({ filas: [] }));
vi.mock('../src/lib/prisma.js', () => ({
  prisma: {
    tipoCambio: {
      findFirst: async () => db.filas.at(-1) ?? null, // el último cargado
      create: async ({ data }) => {
        const fila = { id: db.filas.length + 1, pesosPorDolar: String(data.pesosPorDolar), fecha: new Date() };
        db.filas.push(fila);
        return fila;
      },
    },
  },
}));

const { tipoCambioVigente, cargarTipoCambio, tiposDeCambio } = await import('../src/modulos/parametros/tipoCambio.servicio.js');

beforeEach(() => {
  db.filas = [];
});

describe('Tipo de cambio (pestaña Márgenes)', () => {
  it('sin ninguno cargado, no hay vigente y el motor no puede convertir pesos', async () => {
    expect(await tipoCambioVigente()).toBeNull();
    await expect(tiposDeCambio()).rejects.toMatchObject({ estado: 409 });
  });

  it('cada carga queda guardada y vale la última', async () => {
    await cargarTipoCambio({ pesosPorDolar: 1450 });
    await cargarTipoCambio({ pesosPorDolar: 1540.5 });
    expect(db.filas).toHaveLength(2);
    expect(await tipoCambioVigente()).toMatchObject({ pesosPorDolar: 1540.5 });
    expect(await tiposDeCambio()).toEqual({ ARS: 1540.5 });
  });

  it('tiene que ser un número mayor que cero', () => {
    expect(esquemaTipoCambio.safeParse({ pesosPorDolar: 1540 }).success).toBe(true);
    expect(esquemaTipoCambio.safeParse({ pesosPorDolar: 0 }).success).toBe(false);
    expect(esquemaTipoCambio.safeParse({ pesosPorDolar: '1540' }).success).toBe(false);
    expect(esquemaTipoCambio.safeParse({}).success).toBe(false);
  });
});
