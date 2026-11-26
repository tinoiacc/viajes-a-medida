import { ErrorHttp } from '../../middlewares/errores.js';

// Límites guardados en memoria: intentos fallidos por clave (un código, una IP o un ingreso de agente)
// y cupos de uso por clave (por ejemplo, solicitudes nuevas por IP)
const intentos = new Map();
const cupos = new Map();

const minutosDeBloqueo = () => Number(process.env.BLOQUEO_MINUTOS) || 15;

function registroDe(clave, ahora) {
  let r = intentos.get(clave);
  if (!r) {
    r = { fallos: 0, enCurso: 0, bloqueadoHasta: 0, ultimoUso: ahora };
    intentos.set(clave, r);
  }
  if (r.bloqueadoHasta && r.bloqueadoHasta <= ahora) { // el bloqueo anterior ya venció
    r.fallos = 0;
    r.bloqueadoHasta = 0;
  }
  r.ultimoUso = ahora;
  return r;
}

function demasiados(r, ahora) {
  if (r.bloqueadoHasta > ahora) {
    const minutos = Math.ceil((r.bloqueadoHasta - ahora) / 60000);
    return new ErrorHttp(429, `Demasiados intentos fallidos. Probá de nuevo en ${minutos} minuto${minutos === 1 ? '' : 's'}.`);
  }
  return new ErrorHttp(429, 'Hay demasiados intentos en curso. Probá de nuevo en unos segundos.');
}

// Ejecuta un intento (un login, una consulta de seguimiento) respetando los límites de cada clave.
// El intento se cuenta ANTES de empezar, así los pedidos simultáneos también suman y nadie puede
// probar más veces que el máximo. intento() devuelve true si acertó.
// limites: [{ clave, maximo, reiniciaAlAcertar }]. Un error inesperado no cuenta como fallo.
export async function conLimite(limites, intento) {
  const ahora = Date.now();
  const lista = limites.map((l) => ({ ...l, r: registroDe(l.clave, ahora) }));
  for (const { r, maximo } of lista) {
    if (r.bloqueadoHasta > ahora || r.fallos + r.enCurso >= maximo) throw demasiados(r, ahora);
  }

  lista.forEach(({ r }) => r.enCurso++);
  let acerto;
  try {
    acerto = await intento();
  } finally {
    lista.forEach(({ r }) => r.enCurso--);
  }

  for (const { r, maximo, reiniciaAlAcertar } of lista) {
    if (!acerto) {
      r.fallos++;
      if (r.fallos >= maximo) r.bloqueadoHasta = Date.now() + minutosDeBloqueo() * 60000;
    } else if (reiniciaAlAcertar) {
      r.fallos = 0; // "tres intentos fallidos seguidos": un acierto reinicia la cuenta
    }
  }
  return acerto;
}

// Cupo de usos por período: corta con un 429 al pasar el máximo (por ejemplo, 10 solicitudes por hora)
export function consumirCupo(clave, maximo, minutos) {
  const ahora = Date.now();
  let c = cupos.get(clave);
  if (!c || c.venceEn <= ahora) {
    c = { usos: 0, venceEn: ahora + minutos * 60000 };
    cupos.set(clave, c);
  }
  if (c.usos >= maximo) {
    throw new ErrorHttp(429, 'Se enviaron demasiadas solicitudes. Probá de nuevo más tarde.');
  }
  c.usos++;
}

// Cada tanto se borran los registros viejos, para que la memoria no crezca sin límite
setInterval(() => {
  const ahora = Date.now();
  const vencido = ahora - minutosDeBloqueo() * 60000;
  for (const [clave, r] of intentos) {
    if (r.enCurso === 0 && r.bloqueadoHasta <= ahora && r.ultimoUso < vencido) intentos.delete(clave);
  }
  for (const [clave, c] of cupos) {
    if (c.venceEn <= ahora) cupos.delete(clave);
  }
}, 60000).unref();
