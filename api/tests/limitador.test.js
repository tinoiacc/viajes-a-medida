import { afterEach, describe, expect, it, vi } from 'vitest';
import { conLimite, consumirCupo } from '../src/modulos/seguimiento/limitador.js';

// Cada prueba usa claves propias: el limitador guarda los contadores en memoria y se comparten
let n = 0;
const clave = (nombre) => `${nombre}-${++n}`;
const fallar = async () => false;
const acertar = async () => true;

// Intenta y devuelve el código HTTP del error (o null si no hubo error)
async function estado(limites, intento) {
  try {
    await conLimite(limites, intento);
    return null;
  } catch (err) {
    return err.estado;
  }
}

afterEach(() => vi.useRealTimers());

describe('Limitador de intentos (login y seguimiento)', () => {
  it('bloquea al llegar al máximo de fallos', async () => {
    const limites = [{ clave: clave('codigo'), maximo: 3 }];
    for (let i = 0; i < 3; i++) expect(await estado(limites, fallar)).toBeNull();
    // El cuarto intento ni se ejecuta, aunque fuera correcto
    const intento = vi.fn(acertar);
    expect(await estado(limites, intento)).toBe(429);
    expect(intento).not.toHaveBeenCalled();
  });

  it('un acierto reinicia la cuenta cuando el límite lo pide ("tres fallos seguidos")', async () => {
    const limites = [{ clave: clave('codigo'), maximo: 3, reiniciaAlAcertar: true }];
    await conLimite(limites, fallar);
    await conLimite(limites, fallar);
    await conLimite(limites, acertar);
    await conLimite(limites, fallar);
    await conLimite(limites, fallar);
    expect(await estado(limites, acertar)).toBeNull(); // 2 fallos seguidos: todavía no bloquea
  });

  it('sin reiniciaAlAcertar, los aciertos no borran los fallos (límite por conexión)', async () => {
    const limites = [{ clave: clave('ip'), maximo: 2 }];
    await conLimite(limites, fallar);
    await conLimite(limites, acertar);
    await conLimite(limites, fallar);
    expect(await estado(limites, acertar)).toBe(429);
  });

  it('con dos límites, alcanza con que uno se pase para bloquear', async () => {
    const porIp = { clave: clave('login-ip'), maximo: 2 };
    // Dos correos distintos desde la misma conexión: cada uno con su límite propio de 5
    await conLimite([{ clave: clave('login-a'), maximo: 5 }, porIp], fallar);
    await conLimite([{ clave: clave('login-b'), maximo: 5 }, porIp], fallar);
    // Un tercer correo ya no tiene intentos: el límite por conexión está agotado
    expect(await estado([{ clave: clave('login-c'), maximo: 5 }, porIp], acertar)).toBe(429);
  });

  it('los intentos simultáneos también cuentan: no se puede probar más veces que el máximo', async () => {
    const limites = [{ clave: clave('codigo'), maximo: 3 }];
    let liberar;
    const espera = new Promise((r) => { liberar = r; });
    const lento = vi.fn(async () => { await espera; return false; });

    // 5 pedidos al mismo tiempo: solo 3 llegan a ejecutarse
    const pedidos = Array.from({ length: 5 }, () => estado(limites, lento));
    liberar();
    const estados = await Promise.all(pedidos);
    expect(lento).toHaveBeenCalledTimes(3);
    expect(estados.filter((e) => e === 429)).toHaveLength(2);
  });

  it('un error inesperado no cuenta como fallo', async () => {
    const limites = [{ clave: clave('codigo'), maximo: 1 }];
    await expect(conLimite(limites, async () => { throw new Error('base caída'); })).rejects.toThrow('base caída');
    expect(await estado(limites, acertar)).toBeNull();
  });

  it('el bloqueo vence después de BLOQUEO_MINUTOS', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const limites = [{ clave: clave('codigo'), maximo: 1 }];
    await conLimite(limites, fallar);
    expect(await estado(limites, acertar)).toBe(429);
    vi.advanceTimersByTime(16 * 60 * 1000); // 15 minutos por defecto
    expect(await estado(limites, acertar)).toBeNull();
  });
});

describe('Cupo de solicitudes', () => {
  it('deja pasar hasta el máximo y después corta con 429', () => {
    const c = clave('solicitud-ip');
    for (let i = 0; i < 3; i++) consumirCupo(c, 3, 60);
    expect(() => consumirCupo(c, 3, 60)).toThrow(expect.objectContaining({ estado: 429 }));
  });

  it('el cupo se renueva al terminar el período', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const c = clave('solicitud-email');
    consumirCupo(c, 1, 60);
    expect(() => consumirCupo(c, 1, 60)).toThrow();
    vi.advanceTimersByTime(61 * 60 * 1000);
    expect(() => consumirCupo(c, 1, 60)).not.toThrow();
  });
});
