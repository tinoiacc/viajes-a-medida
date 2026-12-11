import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Base simulada: una solicitud de aéreo En armado con una opción de vuelo ya cotizada
const db = vi.hoisted(() => {
  const estado = {};
  const opcionDeVuelo = () => ({
    id: 10,
    idSolicitud: 1,
    origen: 'Aereo',
    orden: 1,
    descartada: false,
    precioFinal: 4200,
    costoNetoTotal: 3900,
    margenAplicado: 300,
    importeAereo: 0,
    moneda: 'USD',
    servicios: [],
    cotizacionAereo: {
      etiqueta: 'Más económica',
      equipaje: 'BODEGA',
      validaHasta: new Date(Date.now() + 86400000),
      comentarios: 'Incluye una valija de 23 kg',
      notaInterna: 'Cotizado en el portal de la aerolínea',
      segmentos: [{
        tramo: 1, orden: 1, aerolinea: 'Copa Airlines', numeroVuelo: 'CM 123', origen: 'Córdoba', destino: 'Miami',
        salida: new Date('2027-03-10T06:00:00Z'), llegada: new Date('2027-03-10T17:20:00Z'),
      }],
    },
  });
  const solicitud = () => ({
    id: 1,
    codigoSeguimiento: 'ABCD-2345',
    tipo: 'SOLO_AEREO',
    estado: 'EN_ARMADO',
    nombreCliente: 'Juan',
    apellidoCliente: 'Pérez',
    email: 'juan@ejemplo.com',
    comentarios: null,
    cantidadAdultos: 2,
    cantidadMenores: 2, // un niño y un bebé
    presupuestoMax: null,
    fechaIngreso: new Date(),
    fechaUltimoCambio: new Date(),
    destinos: [],
    detalleAereo: { modalidad: 'SOLO_IDA', moneda: 'USD', serviciosAdicionales: [], cantidadBebes: 1 },
    tramosAereos: [{ orden: 1, origen: 'Córdoba', paisOrigen: 'Argentina', destino: 'Miami', paisDestino: 'Estados Unidos', fecha: new Date('2027-03-10') }],
  });
  const prisma = {
    solicitud: {
      findUnique: async () => ({ ...estado.solicitud, opciones: estado.opciones }),
    },
    opcion: {
      findUnique: async () => ({ ...estado.opciones[0], solicitud: estado.solicitud }),
      update: async ({ data }) => { estado.actualizaciones.push(data); return Object.assign(estado.opciones[0], data); },
      count: async () => estado.vigentes,
    },
    parametroComercial: { findMany: async () => { estado.recalculos++; return []; } },
    $queryRaw: async () => [{ id: 1 }],
    $transaction: async (fn) => fn(prisma),
  };
  return {
    estado,
    prisma,
    reiniciar() {
      Object.assign(estado, {
        solicitud: solicitud(), opciones: [opcionDeVuelo()], actualizaciones: [], recalculos: 0, vigentes: 1,
      });
    },
  };
});
vi.mock('../src/lib/prisma.js', () => ({ prisma: db.prisma }));

const { vistaOpcionAereo, recorrido } = await import('../src/modulos/aereo/aereo.vista.js');
const { consultarSolicitud } = await import('../src/modulos/seguimiento/seguimiento.servicio.js');
const { descartarOpcion, cargarAereo, listarAgregables } = await import('../src/modulos/opciones/opciones.servicio.js');
const { generarOpciones } = await import('../src/modulos/ensamblaje/ensamblaje.servicio.js');
const { enviarCodigoSeguimiento } = await import('../src/modulos/notificaciones/correo.js');

beforeEach(() => db.reiniciar());

describe('Lo que ve el cliente de una opción de vuelo', () => {
  it('nunca el costo, la ganancia ni la nota interna', () => {
    const vista = vistaOpcionAereo(db.estado.opciones[0]);
    expect(vista).toMatchObject({ precioFinal: 4200, moneda: 'USD', etiqueta: 'Más económica', vencida: false });
    expect(vista).not.toHaveProperty('costoNeto');
    expect(vista).not.toHaveProperty('ganancia');
    expect(vista).not.toHaveProperty('notaInterna');
  });

  it('el agente sí ve el costo, la ganancia y la nota', () => {
    const vista = vistaOpcionAereo(db.estado.opciones[0], { paraAgente: true });
    expect(vista).toMatchObject({ costoNeto: 3900, ganancia: 300, notaInterna: 'Cotizado en el portal de la aerolínea' });
  });

  it('sin costo cargado (0), el costo y la ganancia quedan vacíos', () => {
    const vista = vistaOpcionAereo({ ...db.estado.opciones[0], costoNetoTotal: 0, margenAplicado: 0 }, { paraAgente: true });
    expect(vista).toMatchObject({ costoNeto: null, ganancia: null });
  });

  it('marca la opción vencida cuando pasó su validez', () => {
    const o = db.estado.opciones[0];
    const vencida = { ...o, cotizacionAereo: { ...o.cotizacionAereo, validaHasta: new Date(Date.now() - 1000) } };
    expect(vistaOpcionAereo(vencida).vencida).toBe(true);
  });

  it('el seguimiento de un pedido de aéreo no deja salir datos internos', async () => {
    db.estado.solicitud.estado = 'PROPUESTA_ENVIADA';
    const vista = await consultarSolicitud({ codigo: 'ABCD-2345', apellido: 'perez' }, '1.1.1.1');
    expect(vista.tipo).toBe('SOLO_AEREO');
    expect(vista.aereo.tramos).toHaveLength(1);
    expect(vista.aereo.pasajeros).toEqual({ adultos: 2, ninos: 1, bebes: 1 });
    expect(vista.opciones).toHaveLength(1);
    expect(JSON.stringify(vista)).not.toMatch(/notaInterna|costoNeto|ganancia|portal de la aerolínea|3900/);
  });

  it('el recorrido de la lista suma el origen si un tramo no sale de donde terminó el anterior', () => {
    expect(recorrido([{ origen: 'Córdoba', destino: 'Miami' }, { origen: 'Miami', destino: 'Los Ángeles' }]))
      .toEqual(['Córdoba', 'Miami', 'Los Ángeles']);
    expect(recorrido([{ origen: 'Córdoba', destino: 'Miami' }, { origen: 'Orlando', destino: 'Córdoba' }]))
      .toEqual(['Córdoba', 'Miami', 'Orlando', 'Córdoba']);
  });
});

describe('Las opciones de vuelo y lo que ya existía', () => {
  it('descartar una opción de vuelo no la pasa por el motor de precios (si no, quedaría en 0)', async () => {
    await descartarOpcion(10, true);
    expect(db.estado.actualizaciones).toEqual([{ descartada: true }]);
    expect(db.estado.recalculos).toBe(0);
    expect(db.estado.opciones[0].precioFinal).toBe(4200);
  });

  it('no se recupera una opción si ya hay 5 vigentes', async () => {
    db.estado.opciones[0].descartada = true;
    db.estado.vigentes = 5;
    await expect(descartarOpcion(10, false)).rejects.toMatchObject({ estado: 409 });
  });

  it('el importe aéreo del HU-13 y los servicios del catálogo no aplican a una opción de vuelo', async () => {
    await expect(cargarAereo(10, 500)).rejects.toMatchObject({ estado: 409 });
    await expect(listarAgregables(10)).rejects.toMatchObject({ estado: 409 });
  });

  it('el motor de ensamblaje no arma un pedido de aéreo', async () => {
    await expect(generarOpciones(1)).rejects.toMatchObject({ estado: 409 });
  });
});

describe('Correos del pedido de aéreo', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('el asunto dice que es un pedido de aéreo y lleva solo el código', async () => {
    vi.stubEnv('RESEND_API_KEY', 'clave-de-prueba');
    const envio = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', envio);
    await enviarCodigoSeguimiento({ email: 'juan@ejemplo.com', nombre: 'Juan', apellido: '<b>Pérez</b>', codigo: 'ABCD-2345', tipo: 'SOLO_AEREO' });
    const { subject, html } = JSON.parse(envio.mock.calls[0][1].body);
    expect(subject).toBe('Tu pedido de aéreo: ABCD-2345');
    expect(html).toContain('&lt;b&gt;Pérez&lt;/b&gt;'); // lo que escribió el cliente va escapado
  });
});
