import { afterEach, describe, expect, it, vi } from 'vitest';
import { datosAgencia } from '../src/lib/agencia.js';

afterEach(() => vi.unstubAllEnvs());

describe('Datos de la agencia', () => {
  it('sin teléfono configurado no devuelve ninguno (nunca uno de ejemplo)', () => {
    vi.stubEnv('TELEFONO_AGENCIA', '');
    expect(datosAgencia()).toMatchObject({ telefono: null, whatsapp: null });
  });

  it('con teléfono, arma el número para WhatsApp con solo dígitos', () => {
    vi.stubEnv('TELEFONO_AGENCIA', '+54 9 351 123-4567');
    expect(datosAgencia()).toMatchObject({ telefono: '+54 9 351 123-4567', whatsapp: '5493511234567' });
  });

  it('los datos del pie que no se cargaron quedan vacíos (no se muestran)', () => {
    for (const nombre of ['EMAIL_AGENCIA', 'DIRECCION_AGENCIA', 'MAPA_AGENCIA', 'RAZON_SOCIAL_AGENCIA', 'CUIT_AGENCIA', 'LEGAJO_AGENCIA', 'DATA_FISCAL_URL']) {
      vi.stubEnv(nombre, '  ');
    }
    expect(datosAgencia()).toMatchObject({
      email: null, direccion: null, mapa: null, razonSocial: null, cuit: null, legajo: null, dataFiscal: null,
    });
  });

  it('el Instagram va sin @, y por defecto es el de la agencia', () => {
    vi.stubEnv('INSTAGRAM_AGENCIA', '@otra.cuenta');
    expect(datosAgencia().instagram).toBe('otra.cuenta');
    vi.stubEnv('INSTAGRAM_AGENCIA', '');
    expect(datosAgencia().instagram).toBe('valentiviajes');
  });

  it('el mapa de Quiénes somos solo se acepta si es un mapa de Google', () => {
    vi.stubEnv('MAPA_EMBED_AGENCIA', 'https://otro-sitio.com/maps/embed?pb=prueba');
    expect(datosAgencia().mapaEmbed).toBeNull();
    vi.stubEnv('MAPA_EMBED_AGENCIA', 'https://www.google.com/maps/embed?pb=prueba');
    expect(datosAgencia().mapaEmbed).toBe('https://www.google.com/maps/embed?pb=prueba');
  });

  it('el Data Fiscal se muestra solo con el enlace y la imagen que da ARCA', () => {
    vi.stubEnv('DATA_FISCAL_URL', 'https://qr.afip.gob.ar/?qr=prueba');
    vi.stubEnv('DATA_FISCAL_IMAGEN', '');
    expect(datosAgencia().dataFiscal).toBeNull();
    vi.stubEnv('DATA_FISCAL_IMAGEN', 'https://www.afip.gob.ar/images/f960/DATAWEB.jpg');
    expect(datosAgencia().dataFiscal).toEqual({
      url: 'https://qr.afip.gob.ar/?qr=prueba', imagen: 'https://www.afip.gob.ar/images/f960/DATAWEB.jpg',
    });
  });
});
