import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Carga api/.env sin importar desde dónde se ejecute
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

for (const variable of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[variable]) {
    throw new Error(`Falta la variable ${variable} en api/.env`);
  }
}

// JWT_SECRET firma las sesiones del agente: si fuera corta o conocida (como la de un ejemplo),
// cualquiera podría fabricarse una sesión válida sin saber la contraseña
if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET en api/.env tiene que tener al menos 32 caracteres (ver .env.example)');
}

// TRUST_PROXY: vacío si la API recibe las conexiones directo; un número (cantidad de proxies
// adelante) o la IP o subred del proxy si hay uno. Nunca "true": dejaría que cualquiera elija
// su IP con el encabezado X-Forwarded-For y se saltee los bloqueos
export function proxyDeConfianza() {
  const valor = (process.env.TRUST_PROXY ?? '').trim();
  if (!valor || valor.toLowerCase() === 'false') return false;
  if (/^\d+$/.test(valor)) return Number(valor);
  if (valor.toLowerCase() === 'true') {
    throw new Error('TRUST_PROXY no puede ser "true": poné la cantidad de proxies o la IP del proxy (ver README)');
  }
  return valor.split(',').map((v) => v.trim()).filter(Boolean);
}
proxyDeConfianza();
