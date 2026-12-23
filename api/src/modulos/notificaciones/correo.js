import { datosAgencia } from '../../lib/agencia.js';
import { TIPOS } from '../solicitudes/tipos.js';
import { armarCorreo, aviso, boton, codigo, etapas, parrafo, resumen, subtitulo, urlWeb } from './plantilla.js';

// Envía un correo con Resend. Sin clave configurada, el envío se simula en la consola.
async function enviarCorreo({ para, asunto, html, texto }) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[correo simulado] Asunto: ${asunto}`); // sin la dirección: los datos del cliente no van al log
    return;
  }
  try {
    const respuesta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      // Si Resend no contesta en 10 segundos se abandona: el cliente no se queda esperando
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: process.env.CORREO_REMITENTE || 'onboarding@resend.dev',
        to: para,
        subject: asunto,
        html,
        text: texto,
      }),
    });
    if (!respuesta.ok) console.error('No se pudo enviar el correo:', await respuesta.text());
  } catch (e) {
    // Un fallo del correo nunca debe frenar la operación principal
    console.error('No se pudo enviar el correo:', e.message);
  }
}

// Lo que cambia en los correos según el tipo de solicitud (viaje completo o pedido de aéreo).
// Los asuntos llevan solo el código: nunca texto que haya escrito el cliente
const TEXTOS = {
  VIAJE_COMPLETO: {
    pedido: 'solicitud de viaje',
    recibida: '¡Recibimos tu solicitud!',
    propuesta: '¡Tu propuesta está lista!',
    desestimada: 'esta vez no vamos a poder armarte una propuesta',
    nueva: '/solicitud',
  },
  SOLO_AEREO: {
    pedido: 'pedido de aéreo',
    recibida: '¡Recibimos tu pedido de aéreo!',
    propuesta: '¡Tus opciones de vuelo están listas!',
    desestimada: 'esta vez no vamos a poder cotizarte el aéreo',
    nueva: '/aereo',
  },
};
const textos = (tipo) => TEXTOS[tipo] ?? TEXTOS.VIAJE_COMPLETO;

// El seguimiento ya abre con el código cargado: el cliente solo escribe su apellido
const enlaceSeguimiento = (cod) => `${urlWeb()}/seguimiento?codigo=${encodeURIComponent(cod)}`;

// WhatsApp de la agencia con un mensaje armado (solo si la agencia cargó su teléfono en api/.env)
function botonWhatsapp(cod, opciones) {
  const { whatsapp } = datosAgencia();
  if (!whatsapp) return null;
  const mensaje = `Hola, les escribo por mi solicitud ${cod}.`;
  return boton('Escribinos por WhatsApp', `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje)}`, opciones);
}

const plural = (n, singular, pluralTexto) => `${n} ${n === 1 ? singular : pluralTexto}`;
// Las fechas del viaje se guardan como medianoche UTC: se muestran en UTC para que no se corra el día
const fecha = (d) => new Intl.DateTimeFormat('es-AR', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC',
}).format(d);

// Lo que se lee de la solicitud para el resumen del correo de "recibida"
export const INCLUIR_DETALLE = {
  destinos: { include: { destino: true }, orderBy: { fechaDesde: 'asc' } },
  tramosAereos: { orderBy: { orden: 'asc' } },
  detalleAereo: true,
};

// Lo que pidió el cliente, en filas [dato, valor], para que lo confirme de un vistazo
export function detalleDelPedido(s) {
  const numerar = (dato, i, total) => (total > 1 ? `${dato} ${i + 1}` : dato);
  if (s.tipo === TIPOS.SOLO_AEREO) {
    const bebes = s.detalleAereo?.cantidadBebes ?? 0;
    const ninos = s.cantidadMenores - bebes;
    const ciudad = (nombre, cod) => (cod ? `${nombre} (${cod})` : nombre);
    return [
      ...s.tramosAereos.map((t, i, todos) => [
        numerar('Vuelo', i, todos.length),
        `${ciudad(t.origen, t.codigoOrigen)} → ${ciudad(t.destino, t.codigoDestino)}, ${fecha(t.fecha)}`,
      ]),
      ['Pasajeros', [
        plural(s.cantidadAdultos, 'adulto', 'adultos'),
        ninos > 0 && plural(ninos, 'niño', 'niños'),
        bebes > 0 && plural(bebes, 'bebé', 'bebés'),
      ].filter(Boolean).join(', ')],
    ];
  }
  return [
    ...s.destinos.map((d, i, todos) => [
      numerar('Destino', i, todos.length),
      // Un destino de la lista, u "otro destino" con lo que escribió el cliente
      `${d.destino?.nombre ?? `${d.ciudad}, ${d.pais}`}: del ${fecha(d.fechaDesde)} al ${fecha(d.fechaHasta)}`,
    ]),
    ['Pasajeros', [
      plural(s.cantidadAdultos, 'adulto', 'adultos'),
      s.cantidadMenores > 0 && plural(s.cantidadMenores, 'menor', 'menores'),
    ].filter(Boolean).join(' y ')],
    ['Presupuesto', `Hasta US$ ${Number(s.presupuestoMax).toLocaleString('es-AR')}, sin el aéreo`],
  ];
}

// "martes 15/12 a las 18:00", en hora de Argentina
function momento(fecha) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('es-AR', {
    weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).formatToParts(fecha).map((p) => [p.type, p.value]));
  return `${partes.weekday} ${partes.day}/${partes.month} a las ${partes.hour}:${partes.minute}`;
}

// HU-03, criterio 2: código de seguimiento al registrar la solicitud.
// detalle: filas [dato, valor] con lo que pidió el cliente, para que lo confirme de un vistazo
export function correoCodigo({ nombre, codigo: cod, tipo, detalle = [] }) {
  const t = textos(tipo);
  return {
    asunto: `Recibimos tu ${t.pedido} · ${cod}`,
    ...armarCorreo({
      tema: 'azul',
      etiqueta: 'Solicitud recibida',
      titulo: t.recibida,
      intro: `Hola ${nombre}, ya tenemos tu ${t.pedido}. Un agente de viajes se va a ocupar y te avisamos por este medio cuando tengamos tus opciones.`,
      preencabezado: `Tu código de seguimiento es ${cod}. Guardalo para consultar tu ${t.pedido}.`,
      piezas: [
        codigo(cod),
        boton('Ver mi solicitud', enlaceSeguimiento(cod)),
        ...(detalle.length ? [subtitulo('Lo que nos pediste'), resumen(detalle)] : []),
        subtitulo('¿Qué sigue?'),
        etapas(0),
      ],
    }),
  };
}

// HU-14, criterio 3: aviso de que la propuesta está lista. En el aéreo, validaHasta es la
// validez más próxima de las opciones enviadas: las tarifas aéreas cambian seguido
export function correoPropuesta({ nombre, codigo: cod, tipo, cantidadOpciones, validaHasta }) {
  const t = textos(tipo);
  const cuantas = cantidadOpciones === 1 ? 'una opción' : `${cantidadOpciones} opciones`;
  const whatsapp = botonWhatsapp(cod, { secundario: true });
  return {
    asunto: `${t.propuesta} · ${cod}`,
    ...armarCorreo({
      tema: 'amarillo',
      etiqueta: 'Propuesta lista',
      titulo: t.propuesta,
      intro: `Hola ${nombre}, te preparamos ${cuantas}. Entrá con tu código y tu apellido para verlas y elegir la que más te guste.`,
      preencabezado: `Te preparamos ${cuantas}. Entrá a verlas con tu código ${cod}.`,
      piezas: [
        boton('Ver mis opciones', enlaceSeguimiento(cod)),
        ...(validaHasta ? [aviso(`Las tarifas valen hasta el ${momento(validaHasta)} (hora de Argentina). Después hay que volver a cotizarlas.`)] : []),
        codigo(cod),
        etapas(2),
        ...(whatsapp ? [parrafo('¿Tenés dudas o querés cambiar algo? Escribinos y lo vemos juntos.'), whatsapp] : []),
      ],
    }),
  };
}

// Aviso de que la solicitud se desestimó. El texto no supone el motivo (el agente puede desestimar
// por distintas razones) y ofrece seguir: WhatsApp (si la agencia cargó su teléfono), los paquetes
// o una solicitud nueva
export function correoDesestimada({ nombre, codigo: cod, tipo }) {
  const t = textos(tipo);
  const whatsapp = botonWhatsapp(cod);
  return {
    asunto: `Sobre tu ${t.pedido} · ${cod}`,
    ...armarCorreo({
      tema: 'claro',
      etiqueta: 'Sobre tu solicitud',
      titulo: 'Gracias por elegirnos',
      intro: `Hola ${nombre}, revisamos tu ${t.pedido} ${cod} y ${t.desestimada}.`,
      preencabezado: `Revisamos tu ${t.pedido} ${cod}. Te contamos cómo seguir.`,
      piezas: [
        parrafo('No queremos dejarte sin viaje: escribinos y vemos juntos otras opciones, mirá nuestros paquetes armados o cargá una solicitud nueva cuando quieras.'),
        ...(whatsapp ? [whatsapp] : []),
        boton('Ver paquetes armados', `${urlWeb()}/#paquetes`, { secundario: true }),
        boton('Hacer otra solicitud', `${urlWeb()}${t.nueva}`, { secundario: true }),
      ],
    }),
  };
}

// Los envíos: cada uno arma su correo y lo manda al correo del cliente
export const enviarCodigoSeguimiento = (datos) => enviarCorreo({ para: datos.email, ...correoCodigo(datos) });
export const enviarAvisoPropuesta = (datos) => enviarCorreo({ para: datos.email, ...correoPropuesta(datos) });
export const enviarAvisoDesestimada = (datos) => enviarCorreo({ para: datos.email, ...correoDesestimada(datos) });
