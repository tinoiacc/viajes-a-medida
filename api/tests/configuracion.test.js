import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// env.js controla la configuración apenas se importa: se cargan valores válidos antes
let proxyDeConfianza;
beforeAll(async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://prueba@localhost:5432/prueba');
  vi.stubEnv('JWT_SECRET', 'x'.repeat(32));
  vi.stubEnv('TRUST_PROXY', '');
  ({ proxyDeConfianza } = await import('../src/lib/env.js'));
});

afterEach(() => vi.stubEnv('TRUST_PROXY', ''));

describe('TRUST_PROXY (de qué proxy se toma la IP real del cliente)', () => {
  it('vacío o "false": no confía en ningún proxy', () => {
    expect(proxyDeConfianza()).toBe(false);
    vi.stubEnv('TRUST_PROXY', 'false');
    expect(proxyDeConfianza()).toBe(false);
  });

  it('un número: la cantidad de proxies adelante de la API', () => {
    vi.stubEnv('TRUST_PROXY', '1');
    expect(proxyDeConfianza()).toBe(1);
  });

  it('IP o subredes separadas por coma', () => {
    vi.stubEnv('TRUST_PROXY', '10.0.0.0/8, 192.168.1.5');
    expect(proxyDeConfianza()).toEqual(['10.0.0.0/8', '192.168.1.5']);
  });

  it('"true" no se acepta: dejaría que cualquiera elija su IP y se saltee los bloqueos', () => {
    vi.stubEnv('TRUST_PROXY', 'true');
    expect(() => proxyDeConfianza()).toThrow(/TRUST_PROXY/);
  });
});

describe('JWT_SECRET', () => {
  it('la API no arranca con una clave de menos de 32 caracteres', async () => {
    vi.resetModules();
    vi.stubEnv('JWT_SECRET', 'una-frase-larga-y-secreta'); // la del ejemplo viejo: 25 caracteres
    await expect(import('../src/lib/env.js')).rejects.toThrow(/32 caracteres/);
  });
});
