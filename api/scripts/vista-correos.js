// Vista previa de los correos: los arma con datos inventados y los guarda en api/vista-correos/
// para abrirlos en el navegador, sin mandar nada. Uso: npm run correos:vista (en api)
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  correoCodigo, correoDesestimada, correoPropuesta, detalleDelPedido,
} from '../src/modulos/notificaciones/correo.js';

const fecha = (texto) => new Date(`${texto}T00:00:00Z`);

// Dos solicitudes de ejemplo: un viaje completo y un pedido de aéreo
const EJEMPLOS = {
  viaje: {
    nombre: 'Lucía',
    codigo: 'K7MR-4TQ2',
    tipo: 'VIAJE_COMPLETO',
    detalle: detalleDelPedido({
      tipo: 'VIAJE_COMPLETO', cantidadAdultos: 2, cantidadMenores: 1, presupuestoMax: 6000,
      destinos: [
        { destino: { nombre: 'Bariloche' }, fechaDesde: fecha('2027-03-10'), fechaHasta: fecha('2027-03-14') },
        { destino: { nombre: 'Villa La Angostura' }, fechaDesde: fecha('2027-03-14'), fechaHasta: fecha('2027-03-17') },
      ],
    }),
    cantidadOpciones: 3,
  },
  aereo: {
    nombre: 'Martín',
    codigo: 'P3XA-9HJW',
    tipo: 'SOLO_AEREO',
    detalle: detalleDelPedido({
      tipo: 'SOLO_AEREO', cantidadAdultos: 2, cantidadMenores: 2, detalleAereo: { cantidadBebes: 1 },
      tramosAereos: [
        { origen: 'Córdoba', codigoOrigen: 'COR', destino: 'Miami', codigoDestino: 'MIA', fecha: fecha('2027-01-15') },
        { origen: 'Miami', codigoOrigen: 'MIA', destino: 'Córdoba', codigoDestino: 'COR', fecha: fecha('2027-01-25') },
      ],
    }),
    cantidadOpciones: 2,
    validaHasta: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // en dos días
  },
};

const CORREOS = { '1-recibida': correoCodigo, '2-propuesta': correoPropuesta, '3-desestimada': correoDesestimada };

const carpeta = new URL('../vista-correos/', import.meta.url);
mkdirSync(carpeta, { recursive: true });
for (const [tipo, datos] of Object.entries(EJEMPLOS)) {
  for (const [nombre, armar] of Object.entries(CORREOS)) {
    const { asunto, html, texto } = armar(datos);
    writeFileSync(new URL(`${nombre}-${tipo}.html`, carpeta), html);
    writeFileSync(new URL(`${nombre}-${tipo}.txt`, carpeta), `Asunto: ${asunto}\n\n${texto}\n`);
    console.log(`${nombre}-${tipo}: ${asunto}`);
  }
}
console.log('Listo: abrí los archivos de api/vista-correos en el navegador');
