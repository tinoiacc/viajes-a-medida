import { MensajeAgencia } from '../../componentes/MensajeAgencia.jsx';
import { formatearDolares, formatearFecha, formatearMomento, formatearMonto, textoPasajeros } from '../../lib/formato.js';
import { textoPasajerosAereo } from '../../lib/aereo.js';

// El mensaje predeterminado: los datos de la solicitud y la opción que eligió el cliente
function armarMensaje(s, o) {
  const viaje = s.destinos
    .map((d) => `${d.destino} (${formatearFecha(d.fechaDesde)} al ${formatearFecha(d.fechaHasta)})`)
    .join(', ');
  const pasajeros = textoPasajeros(s.cantidadAdultos, s.cantidadMenores);
  const alojamiento = o.servicios.filter((x) => x.tipo === 'Alojamiento').map((x) => x.nombre).join(' + ');

  return [
    `Hola, soy ${s.nombreCliente} ${s.apellidoCliente}.`,
    `Quiero avanzar con la opción ${o.orden} de mi solicitud ${s.codigoSeguimiento}:`,
    `- Viaje: ${viaje}, ${pasajeros}`,
    `- Alojamiento: ${alojamiento}`,
    `- Precio final: ${formatearDolares(o.precioFinal)} (${o.incluyeAereo ? 'incluye aéreo' : 'no incluye el pasaje aéreo'})`,
    '¿Cómo seguimos?',
  ].join('\n');
}

// Pedí tu aéreo: el mensaje con la opción de vuelo elegida. Si la tarifa ya venció, pide actualizarla
function armarMensajeAereo(s, o) {
  const vuelos = s.aereo.tramos.map((t) => `${t.origen} → ${t.destino} (${formatearFecha(t.fecha)})`).join(', ');
  return [
    `Hola, soy ${s.nombreCliente} ${s.apellidoCliente}.`,
    `Elegí la opción ${o.orden}${o.etiqueta ? ` ("${o.etiqueta}")` : ''} de mi pedido de aéreo ${s.codigoSeguimiento}:`,
    `- Vuelos: ${vuelos}`,
    `- Pasajeros: ${textoPasajerosAereo(s.aereo.pasajeros)}`,
    `- Precio: ${formatearMonto(o.precioFinal, o.moneda)}`,
    o.vencida
      ? `La tarifa venció el ${formatearMomento(o.validaHasta)}: ¿me la pueden actualizar?`
      : '¿Me confirman la disponibilidad para reservar?',
  ].join('\n');
}

// Con la propuesta enviada, el cliente le escribe a la agencia para cerrar la compra.
// La compra sigue fuera de la plataforma, por los canales que la agencia ya usa.
export function ContactoAgencia({ solicitud, opcion }) {
  const aereo = Boolean(solicitud.aereo);
  const armar = aereo ? armarMensajeAereo : armarMensaje;
  const mensaje = opcion ? armar(solicitud, opcion) : '';

  return (
    <section className="tarjeta contacto">
      <h2>{aereo ? '¿Querés reservar este vuelo?' : '¿Querés avanzar con tu viaje?'}</h2>
      <p className="texto-suave">
        {aereo ? 'Para reservar' : 'Para confirmar la compra'} o hacernos consultas, escribinos con este mensaje.
      </p>

      {!opcion ? (
        <p className="alerta alerta-info">Elegí una de las opciones de arriba para armar tu mensaje.</p>
      ) : (
        <MensajeAgencia mensaje={mensaje} />
      )}
    </section>
  );
}
