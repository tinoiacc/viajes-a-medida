import { afterEach, describe, expect, it, vi } from 'vitest';
import { datosAgencia } from '../src/lib/agencia.js';
import { enviarAvisoDesestimada } from '../src/modulos/notificaciones/correo.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Datos de la agencia', () => {
  it('sin teléfono configurado no devuelve ninguno (nunca uno de ejemplo)', () => {
    vi.stubEnv('TELEFONO_AGENCIA', '');
    expect(datosAgencia()).toMatchObject({ telefono: null, whatsapp: null });
  });

  it('con teléfono, arma el número para WhatsApp con solo dígitos', () => {
    vi.stubEnv('TELEFONO_AGENCIA', '+54 9 351 123-4567');
    expect(datosAgencia()).toMatchObject({ telefono: '+54 9 351 123-4567', whatsapp: '5493511234567' });
  });
});

describe('Correo de solicitud desestimada', () => {
  // Captura el correo que se mandaría a Resend, sin mandarlo
  async function correoEnviado() {
    vi.stubEnv('RESEND_API_KEY', 'clave-de-prueba');
    const envio = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', envio);
    await enviarAvisoDesestimada({ email: 'ana@ejemplo.com', nombre: 'Ana', apellido: 'Paz', codigo: 'VM-ABC123' });
    return JSON.parse(envio.mock.calls[0][1].body);
  }

  it('no supone el motivo y firma con el nombre de la agencia', async () => {
    vi.stubEnv('NOMBRE_AGENCIA', 'Valenti Viajes');
    const { html } = await correoEnviado();
    expect(html).toContain('Hola Ana Paz');
    expect(html).not.toMatch(/no contamos con servicios/);
    expect(html).toContain('Valenti Viajes');
  });

  it('muestra el teléfono solo si está configurado', async () => {
    vi.stubEnv('TELEFONO_AGENCIA', '');
    expect((await correoEnviado()).html).not.toContain('escribirnos');
    vi.stubEnv('TELEFONO_AGENCIA', '+54 9 351 123-4567');
    expect((await correoEnviado()).html).toContain('+54 9 351 123-4567');
  });
});
