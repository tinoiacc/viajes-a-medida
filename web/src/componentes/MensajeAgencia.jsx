import { useAgencia } from '../lib/agencia.js';
import { BotonCopiar } from './BotonCopiar.jsx';

// El mensaje ya armado para escribirle a la agencia, con su teléfono y los botones de WhatsApp y Copiar.
// Lo usan la propuesta del cliente y el detalle de un paquete: el número es siempre el mismo, el de la
// agencia (TELEFONO_AGENCIA en api/.env). Si no está cargado, queda el mensaje para copiar
export function MensajeAgencia({ mensaje }) {
  const agencia = useAgencia();

  return (
    <div className="contacto-fila">
      <pre className="mensaje-predeterminado">{mensaje}</pre>
      <div className="contacto-telefono">
        {agencia?.telefono && (
          <>
            <span className="campo-etiqueta">Teléfono de la agencia</span>
            <a className="numero" href={`tel:+${agencia.whatsapp}`}>{agencia.telefono}</a>
            <a className="boton" target="_blank" rel="noreferrer"
              href={`https://wa.me/${agencia.whatsapp}?text=${encodeURIComponent(mensaje)}`}>
              Enviar por WhatsApp
            </a>
          </>
        )}
        <BotonCopiar texto={mensaje}>Copiar mensaje</BotonCopiar>
      </div>
    </div>
  );
}
