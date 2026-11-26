import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

// Crea la cuenta de un agente o le cambia la contraseña. Se usa desde la carpeta api con:
//   npm run agente
// La contraseña se escribe en la terminal sin que se vea: no queda en ningún archivo,
// solo su hash en la base. Sirve igual para la base de producción (con su DATABASE_URL).

const LARGO_MINIMO = 12;
const CUENTA_DE_DEMO = 'agente@demo.com'; // la de las versiones anteriores, con la contraseña publicada

// Lee una respuesta de la terminal. Con "oculto" muestra * en lugar de lo que se escribe
function preguntar(texto, oculto = false) {
  return new Promise((resolve) => {
    const entrada = process.stdin;
    process.stdout.write(texto);
    entrada.setRawMode(true); // cada tecla llega apenas se aprieta y no se muestra sola
    entrada.setEncoding('utf8');
    entrada.resume();
    let respuesta = '';

    const alEscribir = (teclas) => {
      // Las flechas y otras teclas especiales llegan como secuencias que empiezan con ESC: se ignoran
      for (const tecla of teclas.replace(/\u001b\[[0-9;]*[A-Za-z~]/g, '')) {
        if (tecla === '\r' || tecla === '\n') {
          entrada.off('data', alEscribir);
          entrada.setRawMode(false);
          entrada.pause();
          process.stdout.write('\n');
          resolve(respuesta);
          return;
        }
        if (tecla === '\u0003') { // Ctrl+C
          process.stdout.write('\n');
          process.exit(1);
        }
        if (tecla === '\b' || tecla === '\u007f') { // Retroceso
          if (respuesta) {
            respuesta = respuesta.slice(0, -1);
            process.stdout.write('\b \b');
          }
        } else if (tecla >= ' ') {
          respuesta += tecla;
          process.stdout.write(oculto ? '*' : tecla);
        }
      }
    };
    entrada.on('data', alEscribir);
  });
}

async function main() {
  if (!process.stdin.isTTY) throw new Error('Este comando se corre en una terminal: npm run agente');

  console.log('Cuenta de agente de Valenti Viajes\n');
  const email = (await preguntar('Correo: ')).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('El correo no es válido');
  if (email.length > 150) throw new Error('El correo no puede superar los 150 caracteres'); // el mismo límite que el ingreso
  if (email === CUENTA_DE_DEMO) throw new Error(`${CUENTA_DE_DEMO} es la cuenta de demostración: usá otro correo`);

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) console.log(`Ya existe una cuenta con ese correo: se le va a cambiar la contraseña.`);
  const nombre = (await preguntar(existente ? `Nombre (Enter para dejar "${existente.nombre}"): ` : 'Nombre: ')).trim()
    || existente?.nombre;
  if (!nombre) throw new Error('Falta el nombre');

  const contrasena = await preguntar(`Contraseña (al menos ${LARGO_MINIMO} caracteres): `, true);
  if (contrasena.length < LARGO_MINIMO) {
    throw new Error(`La contraseña tiene que tener al menos ${LARGO_MINIMO} caracteres`);
  }
  if ((await preguntar('Repetí la contraseña: ', true)) !== contrasena) {
    throw new Error('Las contraseñas no coinciden');
  }

  const hashContrasena = await bcrypt.hash(contrasena, 12);
  await prisma.usuario.upsert({
    where: { email },
    update: { nombre, hashContrasena, versionSesion: { increment: 1 } }, // cierra las sesiones abiertas
    create: { nombre, email, hashContrasena, rol: 'AGENTE' },
  });
  console.log(existente ? `\n✓ Contraseña cambiada para ${email}` : `\n✓ Cuenta creada: ${email}`);

  // Si quedó la cuenta de demostración de antes, se borra: su contraseña está en el historial de GitHub.
  // Sus solicitudes no se pierden, solo quedan sin agente asignado
  const { count } = await prisma.usuario.deleteMany({ where: { email: CUENTA_DE_DEMO } });
  if (count > 0) console.log(`✓ Se borró la cuenta de demostración ${CUENTA_DE_DEMO}`);
}

main()
  .catch((e) => {
    console.error(`\n✗ ${e.message}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
