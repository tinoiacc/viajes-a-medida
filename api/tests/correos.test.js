import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  correoCodigo, correoPropuesta, correoDesestimada, detalleDelPedido, enviarAvisoDesestimada,
} from '../src/modulos/notificaciones/correo.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const fecha = (texto) => new Date(`${texto}T00:00:00Z`);
const cliente = { nombre: 'Ana', codigo: 'ABCD-2345' };

describe('Correo de solicitud recibida (HU-03, crit. 2)', () => {
  it('el asunto lleva solo el código, y lo que escribió el cliente va escapado', () => {
    const correo = correoCodigo({
      nombre: '<b>Ana</b>', codigo: 'ABCD-2345', tipo: 'SOLO_AEREO', detalle: [['Destino', '<i>Roma</i>']],
    });
    expect(correo.asunto).toBe('Recibimos tu pedido de aéreo · ABCD-2345');
    expect(correo.html).toContain('&lt;b&gt;Ana&lt;/b&gt;');
    expect(correo.html).toContain('&lt;i&gt;Roma&lt;/i&gt;');
    expect(correo.html).not.toContain('<b>Ana');
  });

  it('tiene una versión en texto con el código y el enlace al seguimiento', () => {
    vi.stubEnv('FRONTEND_URL', 'https://valentiviajes.com');
    const { texto } = correoCodigo({ ...cliente, tipo: 'VIAJE_COMPLETO' });
    expect(texto).toContain('Tu código de seguimiento: ABCD-2345');
    expect(texto).toContain('https://valentiviajes.com/seguimiento?codigo=ABCD-2345');
  });
});

describe('Resumen del pedido en el correo de recibida', () => {
  it('viaje completo: cada destino con sus fechas (también "otro destino"), los pasajeros y el presupuesto', () => {
    const filas = detalleDelPedido({
      tipo: 'VIAJE_COMPLETO', cantidadAdultos: 2, cantidadMenores: 1, presupuestoMax: 6000,
      destinos: [
        { destino: { nombre: 'Bariloche' }, fechaDesde: fecha('2027-03-10'), fechaHasta: fecha('2027-03-14') },
        { destino: null, ciudad: 'Hanói', pais: 'Vietnam', fechaDesde: fecha('2027-03-14'), fechaHasta: fecha('2027-03-17') },
      ],
    });
    expect(filas).toEqual([
      ['Destino 1', 'Bariloche: del 10/03/2027 al 14/03/2027'],
      ['Destino 2', 'Hanói, Vietnam: del 14/03/2027 al 17/03/2027'],
      ['Pasajeros', '2 adultos y 1 menor'],
      ['Presupuesto', 'Hasta US$ 6.000, sin el aéreo'],
    ]);
  });

  it('aéreo: cada vuelo con sus ciudades y su fecha, y los pasajeros por categoría', () => {
    const filas = detalleDelPedido({
      tipo: 'SOLO_AEREO', cantidadAdultos: 1, cantidadMenores: 2, detalleAereo: { cantidadBebes: 1 },
      tramosAereos: [
        { origen: 'Córdoba', codigoOrigen: 'COR', destino: 'Miami', codigoDestino: 'MIA', fecha: fecha('2027-01-15') },
      ],
    });
    expect(filas).toEqual([
      ['Vuelo', 'Córdoba (COR) → Miami (MIA), 15/01/2027'],
      ['Pasajeros', '1 adulto, 1 niño, 1 bebé'],
    ]);
  });
});

describe('Correo de propuesta lista (HU-14, crit. 3)', () => {
  it('dice cuántas opciones le armaron', () => {
    expect(correoPropuesta({ ...cliente, tipo: 'VIAJE_COMPLETO', cantidadOpciones: 3 }).html)
      .toContain('te preparamos 3 opciones');
    expect(correoPropuesta({ ...cliente, tipo: 'VIAJE_COMPLETO', cantidadOpciones: 1 }).html)
      .toContain('te preparamos una opción');
  });

  it('en el aéreo avisa hasta cuándo valen las tarifas, en hora de Argentina', () => {
    const validaHasta = new Date('2026-12-15T21:00:00Z');
    expect(correoPropuesta({ ...cliente, tipo: 'SOLO_AEREO', cantidadOpciones: 2, validaHasta }).html)
      .toContain('Las tarifas valen hasta el martes 15/12 a las 18:00');
    expect(correoPropuesta({ ...cliente, tipo: 'VIAJE_COMPLETO', cantidadOpciones: 2 }).html)
      .not.toContain('Las tarifas valen');
  });
});

describe('Correo de solicitud desestimada', () => {
  it('no supone el motivo y ofrece cargar otra solicitud del mismo tipo', () => {
    vi.stubEnv('FRONTEND_URL', 'https://valentiviajes.com');
    const { html } = correoDesestimada({ ...cliente, tipo: 'SOLO_AEREO' });
    expect(html).toContain('esta vez no vamos a poder cotizarte el aéreo');
    expect(html).toContain('href="https://valentiviajes.com/aereo"');
  });

  it('el WhatsApp de la agencia aparece solo si cargó su teléfono (nunca uno de ejemplo)', () => {
    vi.stubEnv('TELEFONO_AGENCIA', '');
    expect(correoDesestimada({ ...cliente, tipo: 'VIAJE_COMPLETO' }).html).not.toContain('wa.me');
    vi.stubEnv('TELEFONO_AGENCIA', '+54 9 351 123-4567');
    const { html } = correoDesestimada({ ...cliente, tipo: 'VIAJE_COMPLETO' });
    expect(html).toContain('https://wa.me/5493511234567');
    expect(html).toContain('+54 9 351 123-4567');
  });
});

describe('Envío con Resend', () => {
  it('manda al correo del cliente el HTML y la versión en texto', async () => {
    vi.stubEnv('RESEND_API_KEY', 'clave-de-prueba');
    const envio = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', envio);
    await enviarAvisoDesestimada({ email: 'ana@ejemplo.com', ...cliente, tipo: 'VIAJE_COMPLETO' });
    const cuerpo = JSON.parse(envio.mock.calls[0][1].body);
    expect(cuerpo).toMatchObject({ to: 'ana@ejemplo.com', subject: 'Sobre tu solicitud de viaje · ABCD-2345' });
    expect(cuerpo.html).toContain('<!DOCTYPE html>');
    expect(cuerpo.text).toContain('GRACIAS POR ELEGIRNOS');
  });
});
