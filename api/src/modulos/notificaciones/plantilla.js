import { datosAgencia } from '../../lib/agencia.js';

// El diseño común de los correos: el logo, una franja de color con el título, el contenido y el pie.
// Cada correo solo elige sus piezas (parrafo, codigo, boton...). Todo sale en HTML y en texto plano:
// la versión en texto la usan los programas que no muestran diseño y ayuda a no caer en spam.
//
// Un correo no es una página web: Gmail y Outlook ignoran buena parte del CSS. Por eso el diseño va
// en tablas, cada estilo va escrito en su elemento y la letra es una común (Arial si no hay Nunito).
// Para el celular hay unas pocas reglas aparte (ESTILO_CELULAR): las aplican Gmail, Apple Mail y los
// demás programas del celular; si un programa no las aplica, el correo igual entra en la pantalla.

// Los colores de la marca, los mismos de web/src/estilos.css
const C = {
  azul: '#00558e',
  amarillo: '#fcc149',
  amarilloTenue: '#fff1cf',
  azulTenue: '#dfeaf2',
  crema: '#f3efea',
  cremaHondo: '#e9e1d6',
  papel: '#fffcf7',
  tinta: '#1d2b36',
  gris: '#5b6770',
};
const LETRA = "'Nunito', 'Segoe UI', Arial, Helvetica, sans-serif";

// La franja del título, según el correo
const TEMAS = {
  azul: { fondo: C.azul, titulo: '#ffffff', etiqueta: C.amarillo, texto: C.crema },
  claro: { fondo: C.azulTenue, titulo: C.azul, etiqueta: C.azul, texto: C.tinta },
};

// En pantallas angostas: menos margen a los costados y letras grandes un poco más chicas
const ESTILO_CELULAR = `@media (max-width: 480px) {
  .relleno { padding-left: 20px !important; padding-right: 20px !important; }
  .titulo { font-size: 23px !important; }
  .codigo { font-size: 25px !important; }
}`;

// La dirección de la web, para los enlaces y el logo (en el deploy, la del dominio)
export const urlWeb = () => process.env.FRONTEND_URL || 'http://localhost:5173';

// Escapa el texto antes de ponerlo en el HTML: lo que escribió el cliente nunca se toma como código
const escapar = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tabla de diseño: role="presentation" le avisa al lector de pantalla que no es una tabla de datos
const tabla = (contenido, estilo = '') =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="${estilo}">${contenido}</table>`;

// ---------- Piezas: cada una devuelve { html, texto } ----------

export const parrafo = (texto) => ({
  html: `<p style="margin:0 0 16px;font:16px/1.55 ${LETRA};color:${C.tinta}">${escapar(texto)}</p>`,
  texto,
});

export const subtitulo = (texto) => ({
  html: `<p style="margin:8px 0 12px;font:800 13px/1.3 ${LETRA};letter-spacing:.08em;text-transform:uppercase;color:${C.azul}">${escapar(texto)}</p>`,
  texto: texto.toUpperCase(),
});

// El código de seguimiento solo en su caja, como el talón de un pasaje: con triple clic
// (o manteniendo apretado en el celular) se selecciona entero, sin el texto de alrededor
export const codigo = (valor) => ({
  html: tabla(`<tr><td align="center" style="padding:4px 0 24px">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border:2px dashed ${C.azul};border-radius:16px;background:${C.amarilloTenue}">
      <tr><td align="center" style="padding:16px 24px">
        <div style="font:800 11px/1 ${LETRA};letter-spacing:.14em;text-transform:uppercase;color:${C.gris}">Tu código de seguimiento</div>
        <div class="codigo" style="padding-top:8px;font:800 32px/1.2 ${LETRA};letter-spacing:.1em;white-space:nowrap;color:${C.azul}">${escapar(valor)}</div>
      </td></tr>
    </table>
    <div style="padding-top:10px;font:13px/1.4 ${LETRA};color:${C.gris}">Lo vas a necesitar junto con tu apellido.</div>
  </td></tr>`),
  texto: `Tu código de seguimiento: ${valor}\n(Lo vas a necesitar junto con tu apellido.)`,
});

// Botón que funciona en todos los programas de correo: la tabla da el fondo y el enlace, el relleno
export const boton = (texto, url, { secundario = false } = {}) => ({
  html: tabla(`<tr><td align="center" style="padding:4px 0 14px">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
      <tr><td style="border-radius:999px;background:${secundario ? 'transparent' : C.azul};border:2px solid ${C.azul}">
        <a href="${escapar(url)}" style="display:inline-block;padding:11px 30px;font:800 14px/1.3 ${LETRA};letter-spacing:.06em;text-transform:uppercase;text-decoration:none;color:${secundario ? C.azul : '#ffffff'}">${escapar(texto)}</a>
      </td></tr>
    </table>
  </td></tr>`),
  texto: `${texto}: ${url}`,
});

// Filas de "dato: valor" (lo que pidió el cliente)
export const resumen = (filas) => ({
  html: tabla(filas.map(([dato, valor]) => `<tr>
    <td valign="top" style="width:34%;padding:10px 12px 10px 0;border-top:1px solid ${C.cremaHondo};font:13px/1.4 ${LETRA};color:${C.gris}">${escapar(dato)}</td>
    <td valign="top" style="padding:10px 0;border-top:1px solid ${C.cremaHondo};font:700 14px/1.45 ${LETRA};color:${C.tinta}">${escapar(valor)}</td>
  </tr>`).join(''), 'margin-bottom:24px;border-collapse:collapse'),
  texto: filas.map(([dato, valor]) => `- ${dato}: ${valor}`).join('\n'),
});

// Un recuadro amarillo para lo que no hay que pasar por alto (la validez de las tarifas)
export const aviso = (texto) => ({
  html: tabla(`<tr><td style="padding:14px 18px;border-radius:12px;background:${C.amarilloTenue};border-left:4px solid ${C.amarillo};font:700 14px/1.5 ${LETRA};color:${C.tinta}">${escapar(texto)}</td></tr>`, 'margin-bottom:24px'),
  texto: `IMPORTANTE: ${texto}`,
});

// Las tres etapas que el cliente ve en el seguimiento de la web, con la actual marcada
const ETAPAS = ['Recibida', 'En armado', 'Propuesta enviada'];
export const etapas = (actual) => ({
  html: tabla(`<tr>${ETAPAS.map((etapa, i) => {
    const hecha = i < actual;
    const esActual = i === actual;
    const fondo = hecha ? C.azul : esActual ? C.amarillo : C.papel;
    const borde = hecha || esActual ? C.azul : C.cremaHondo;
    return `<td align="center" width="33%" valign="top" style="padding:0 4px">
      <div style="width:30px;height:30px;margin:0 auto;border-radius:50%;border:2px solid ${borde};background:${fondo};font:800 14px/30px ${LETRA};color:${hecha ? '#ffffff' : esActual ? C.azul : C.gris}">${hecha ? '&#10003;' : i + 1}</div>
      <div style="padding-top:6px;font:${esActual ? 800 : 600} 13px/1.3 ${LETRA};color:${hecha || esActual ? C.azul : C.gris}">${etapa}</div>
    </td>`;
  }).join('')}</tr>`, 'margin:4px 0 28px'),
  texto: ETAPAS.map((etapa, i) => (i < actual ? `[x] ${etapa}` : i === actual ? `[>] ${etapa} (ahora)` : `[ ] ${etapa}`)).join('\n'),
});

// ---------- El correo completo ----------

export function armarCorreo({ tema, etiqueta, titulo, intro, preencabezado, piezas }) {
  const t = TEMAS[tema];
  const agencia = datosAgencia();
  const web = urlWeb();
  const contacto = agencia.telefono
    ? `Teléfono y WhatsApp: <a href="https://wa.me/${agencia.whatsapp}" style="color:${C.amarillo};text-decoration:none;font-weight:700">${escapar(agencia.telefono)}</a><br>`
    : '';

  // El fondo del logo va como degradado de un solo color: el modo oscuro de Gmail en el iPhone cambia
  // los fondos lisos, pero no los degradados, y el logo sigue sobre un fondo claro
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapar(titulo)}</title>
<style>${ESTILO_CELULAR}</style>
</head>
<body style="margin:0;padding:0;background:${C.crema}">
<div style="display:none;max-height:0;overflow:hidden">${escapar(preencabezado)}</div>
${tabla(`<tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;border-radius:24px;overflow:hidden;background:${C.papel}">
    <tr><td class="relleno" style="padding:22px 32px;background-image:linear-gradient(${C.papel},${C.papel})">
      <a href="${escapar(web)}"><img src="${escapar(web)}/logo-correo.png" width="180" alt="${escapar(agencia.nombre)}" style="display:block;border:0;width:180px;height:auto"></a>
    </td></tr>
    <tr><td class="relleno" style="padding:32px;background:${t.fondo}">
      <div style="font:800 12px/1 ${LETRA};letter-spacing:.14em;text-transform:uppercase;color:${t.etiqueta}">${escapar(etiqueta)}</div>
      <h1 class="titulo" style="margin:10px 0 12px;font:900 28px/1.15 ${LETRA};text-transform:uppercase;color:${t.titulo}">${escapar(titulo)}</h1>
      <p style="margin:0;font:16px/1.55 ${LETRA};color:${t.texto}">${escapar(intro)}</p>
    </td></tr>
    <tr><td class="relleno" style="padding:28px 32px 12px">${piezas.map((p) => p.html).join('\n')}</td></tr>
    <tr><td class="relleno" style="padding:24px 32px;background:${C.azul};font:13px/1.6 ${LETRA};color:${C.crema}">
      <strong style="font-size:15px;color:#ffffff">${escapar(agencia.nombre)}</strong><br>
      ${contacto}<a href="${escapar(web)}" style="color:${C.amarillo};text-decoration:none">${escapar(web.replace(/^https?:\/\//, ''))}</a>
      <p style="margin:14px 0 0;font:12px/1.5 ${LETRA};color:${C.cremaHondo}">Te escribimos porque cargaste una solicitud en nuestra web. Si no fuiste vos, podés ignorar este correo.</p>
    </td></tr>
  </table>
</td></tr>`, `background:${C.crema}`)}
</body>
</html>`;

  const texto = [
    titulo.toUpperCase(),
    intro,
    ...piezas.map((p) => p.texto),
    '--',
    agencia.nombre,
    agencia.telefono ? `Teléfono y WhatsApp: ${agencia.telefono}` : null,
    web,
    'Te escribimos porque cargaste una solicitud en nuestra web. Si no fuiste vos, podés ignorar este correo.',
  ].filter(Boolean).join('\n\n');

  return { html, texto };
}
