import { Link } from 'react-router';
import { useAgencia } from '../../lib/agencia.js';

// Política de privacidad (Ley 25.326 de Protección de los Datos Personales). Los datos del responsable
// (razón social, CUIT, dirección y correo) salen de api/.env, igual que en el pie
export function Privacidad() {
  const agencia = useAgencia() ?? {};
  const titular = agencia.razonSocial ?? agencia.nombre ?? 'Valenti Viajes';
  const contacto = agencia.email
    ? <a href={`mailto:${agencia.email}`}>{agencia.email}</a>
    : 'los medios de contacto que figuran al pie de esta página';

  return (
    <article className="pagina-legal">
      <div className="banda">
        <h1>Política de <span className="pincel">privacidad</span></h1>
        <p>Qué hacemos con los datos que nos dejás en esta web.</p>
      </div>

      <div className="tarjeta texto-legal">
        <p>
          Al marcar "Leí y acepto la política de privacidad" en un formulario, aceptás que tus datos se usen y se
          guarden como se explica acá, incluido en servidores fuera del país (Ley 25.326 y Decreto 1558/2001).
        </p>

        <h2>Quién es responsable de tus datos</h2>
        <p>
          {titular}
          {agencia.cuit && <>, CUIT {agencia.cuit}</>}
          {agencia.direccion && <>, con domicilio en {agencia.direccion}</>}.
          Para cualquier consulta sobre tus datos, escribinos a {contacto}.
        </p>

        <h2>Qué datos te pedimos</h2>
        <ul>
          <li>Tu nombre, tu apellido y tu correo electrónico, para identificar la solicitud y avisarte cómo sigue.</li>
          <li>
            Lo que necesitamos para armar tu viaje: destinos y fechas, cantidad de pasajeros y edades de los
            menores, presupuesto, prioridades y preferencias. En <em>Pedí tu aéreo</em>, también los tramos,
            la clase, el equipaje y si tenés el pasaporte y la visa vigentes.
          </li>
          <li>
            Si nos contás que alguien viaja con movilidad reducida o necesita una dieta especial, lo usamos solo
            para elegir servicios que se adapten. Es opcional: no hace falta para pedir una propuesta.
          </li>
        </ul>
        <p>No te pedimos datos de tarjetas ni de documentos en esta web.</p>

        <h2>Para qué los usamos</h2>
        <p>
          Para armar y enviarte la propuesta de viaje o la cotización del aéreo, para responderte y, si
          confirmás el viaje, para reservarlo. No los usamos para otra cosa ni los vendemos.
        </p>

        <h2>Con quién los compartimos</h2>
        <ul>
          <li>
            Si confirmás un viaje, con los prestadores que lo hacen posible (hoteles, aerolíneas, operadores),
            solo lo necesario para la reserva.
          </li>
          <li>
            Con los servicios que usamos para que la web funcione: el alojamiento de la web y su base de datos,
            y el envío de correos (Resend). Pueden estar en servidores fuera de Argentina, algo que aceptás al
            enviar la solicitud.
          </li>
        </ul>

        <h2>Cuánto tiempo los guardamos</h2>
        <p>
          Mientras hagan falta para atender tu solicitud o tu viaje, y lo que exijan las normas fiscales y
          comerciales. Podés pedirnos antes que los borremos.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Podés pedirnos ver, corregir, actualizar o borrar tus datos escribiéndonos a {contacto}. Te
          respondemos dentro de los plazos de la Ley 25.326: diez días corridos para el acceso y cinco días
          hábiles para corregirlos o borrarlos.
        </p>
        <p className="leyenda-aaip">
          El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en
          forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al
          efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La Agencia de Acceso a
          la Información Pública, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de
          atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por
          incumplimiento de las normas vigentes en materia de protección de datos personales.
        </p>

        <h2>Cookies</h2>
        <p>
          Esta web no usa cookies de publicidad ni de seguimiento. El panel de la agencia guarda la sesión del
          agente en su navegador mientras la pestaña está abierta.
        </p>

        <p className="texto-suave">Última actualización: diciembre de 2026.</p>
        <Link to="/" className="boton boton-secundario" viewTransition>Volver al inicio</Link>
      </div>
    </article>
  );
}
