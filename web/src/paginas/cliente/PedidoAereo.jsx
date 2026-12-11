import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { formatearFecha, hoyISO } from '../../lib/formato.js';
import { FLEXIBILIDAD } from '../../lib/preferencias.js';
import {
  CLASES, EQUIPAJES, ESCALAS, HORARIOS, SERVICIOS_ADICIONALES, MAX_PASAJEROS_AEREO,
  useCiudades, lugarElegido, lugarVacio, mismoLugar, recorrido, textoPasajerosAereo,
} from '../../lib/aereo.js';
import { Campo } from '../../componentes/Campo.jsx';
import { GrupoOpciones, Desplegable, Consentimiento } from '../../componentes/Opciones.jsx';
import { SolicitudEnviada } from '../../componentes/SolicitudEnviada.jsx';
import { DatosContacto } from './PasosAsistente.jsx';
import { TramosAereo } from './TramosAereo.jsx';

// El mismo tope que la API (la columna del presupuesto es Decimal(12,2))
const PRESUPUESTO_MAXIMO = 9999999999.99;

const PEDIDO_INICIAL = {
  modalidad: 'IDA_VUELTA',
  // La agencia está en Córdoba: casi todos los viajes salen de ahí (se puede cambiar)
  tramos: [
    { origen: { ...lugarVacio(), codigo: 'COR' }, destino: lugarVacio(), fecha: '' },
    { origen: lugarVacio(), destino: lugarVacio(), fecha: '' },
  ],
  flexibilidadFechas: '',
  // Cómo quiere viajar: todo opcional
  clase: '',
  equipaje: '',
  escalas: '',
  horario: '',
  aerolineaPreferida: '',
  presupuestoMax: '',
  // Documentación: true / false, o null si no respondió (o no corresponde)
  pasaporteVigente: null,
  visaEeuuVigente: null,
  serviciosAdicionales: [],
  // Por categoría de tarifa, sin edades: adultos (12 años o más), niños (de 2 a 11) y bebés (menores de 2)
  cantidadAdultos: 1,
  cantidadNinos: 0,
  cantidadBebes: 0,
  nombreCliente: '',
  apellidoCliente: '',
  email: '',
  comentarios: '',
  consentimientoDatos: false,
};

// Los tramos como se mandan: en ida y vuelta, la vuelta es la ida al revés (en pantalla solo se elige su fecha)
function tramosDelPedido(p) {
  if (p.modalidad === 'SOLO_IDA') return [p.tramos[0]];
  if (p.modalidad === 'IDA_VUELTA') {
    const [ida, vuelta] = p.tramos;
    return [ida, { origen: ida.destino, destino: ida.origen, fecha: vuelta.fecha }];
  }
  return p.tramos;
}

// Los pasajeros como números (un campo vacío de niños o bebés cuenta como ninguno)
const pasajerosDelPedido = (p) => ({
  adultos: Number(p.cantidadAdultos),
  ninos: Number(p.cantidadNinos),
  bebes: Number(p.cantidadBebes),
});

// Qué preguntar y en qué moneda se cotiza, según los países del viaje (las reglas vienen de la API)
function reglasDelViaje(tramos, datos) {
  const paises = tramos.flatMap((t) => [t.origen, t.destino])
    .map((l) => lugarElegido(l, datos.ciudades)?.pais)
    .filter(Boolean);
  const internacional = paises.some((p) => p !== datos.paisNacional);
  return {
    completo: paises.length === tramos.length * 2, // todas las ciudades elegidas
    internacional,
    eeuu: paises.some((p) => datos.paisesVisaEeuu.includes(p)),
    moneda: internacional ? 'USD' : 'ARS',
  };
}

// Validación en el navegador, con los mismos nombres de campo que usa la API ("tramos.1.fecha")
function validarPedido(p, tramos) {
  const errores = {};
  tramos.forEach((t, i) => {
    // En ida y vuelta, la vuelta usa las ciudades de la ida: solo se revisa su fecha
    if (!(p.modalidad === 'IDA_VUELTA' && i === 1)) {
      for (const lado of ['origen', 'destino']) {
        const l = t[lado];
        if (l.otra) {
          if (l.nombre.trim().length < 2) errores[`tramos.${i}.${lado}.nombre`] = 'Escribí el nombre de la ciudad';
          if (!l.pais) errores[`tramos.${i}.${lado}.pais`] = 'Elegí el país';
        } else if (!l.codigo) {
          errores[`tramos.${i}.${lado}`] = 'Elegí una ciudad';
        }
      }
      if (!errores[`tramos.${i}.destino`] && mismoLugar(t.origen, t.destino)) {
        errores[`tramos.${i}.destino`] = 'El destino tiene que ser distinto del origen';
      }
    }
    const anterior = tramos[i - 1]?.fecha;
    if (!t.fecha) errores[`tramos.${i}.fecha`] = 'Indicá la fecha';
    else if (t.fecha < hoyISO()) errores[`tramos.${i}.fecha`] = 'La fecha no puede ser anterior a hoy';
    else if (anterior && t.fecha < anterior) {
      errores[`tramos.${i}.fecha`] = p.modalidad === 'IDA_VUELTA'
        ? 'La vuelta no puede ser antes que la ida'
        : 'Este tramo no puede salir antes que el anterior';
    }
  });

  const { adultos, ninos, bebes } = pasajerosDelPedido(p);
  const cantidadValida = (n) => Number.isInteger(n) && n >= 0;
  if (!(cantidadValida(adultos) && adultos >= 1)) errores.cantidadAdultos = 'Debe viajar al menos un adulto';
  if (!cantidadValida(ninos)) errores.cantidadNinos = 'Indicá cuántos niños viajan';
  if (!cantidadValida(bebes)) errores.cantidadBebes = 'Indicá cuántos bebés viajan';
  if (!errores.cantidadAdultos && !errores.cantidadNinos && !errores.cantidadBebes) {
    if (adultos + ninos + bebes > MAX_PASAJEROS_AEREO) {
      errores.pasajeros = `Se admiten hasta ${MAX_PASAJEROS_AEREO} pasajeros por pedido`;
    }
    if (bebes > adultos) errores.cantidadBebes = 'Cada bebé viaja en brazos de un adulto: no puede haber más bebés que adultos';
  }

  if (p.nombreCliente.trim().length < 2) errores.nombreCliente = 'Ingrese su nombre';
  if (p.apellidoCliente.trim().length < 2) errores.apellidoCliente = 'Ingrese su apellido';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) errores.email = 'Ingrese un correo válido';
  if (p.presupuestoMax !== '') {
    if (!(Number(p.presupuestoMax) > 0)) errores.presupuestoMax = 'El presupuesto debe ser mayor a cero';
    else if (Number(p.presupuestoMax) > PRESUPUESTO_MAXIMO) errores.presupuestoMax = 'El presupuesto supera el máximo admitido';
  }
  if (!p.consentimientoDatos) errores.consentimientoDatos = 'Debe aceptar el tratamiento de sus datos para continuar';
  return errores;
}

// Un lugar como lo espera la API: el código de la lista, o el nombre y el país si es otra ciudad
const lugarParaEnviar = (l) => (l.otra ? { nombre: l.nombre.trim(), pais: l.pais } : { codigo: l.codigo });

// ¿Quiénes viajan? Por las categorías con las que tarifan las aerolíneas, sin pedir edades
const CATEGORIAS_PASAJEROS = [
  { campo: 'cantidadAdultos', etiqueta: 'Adultos', ayuda: '12 años o más', minimo: 1 },
  { campo: 'cantidadNinos', etiqueta: 'Niños', ayuda: 'De 2 a 11 años', minimo: 0 },
  { campo: 'cantidadBebes', etiqueta: 'Bebés', ayuda: 'Menores de 2 años, en brazos', minimo: 0 },
];

function PasajerosAereo({ pedido, cambiar, errores }) {
  return (
    <>
      <h2>¿Quiénes viajan?</h2>
      <div className="fila">
        {CATEGORIAS_PASAJEROS.map(({ campo, etiqueta, ayuda, minimo }) => (
          <Campo key={campo} etiqueta={etiqueta} ayuda={ayuda} error={errores[campo]}>
            <input type="number" min={minimo} max={MAX_PASAJEROS_AEREO} step="1" inputMode="numeric"
              value={pedido[campo]} onChange={(e) => cambiar(campo, e.target.value)} />
          </Campo>
        ))}
      </div>
      {errores.pasajeros && <p className="campo-error">{errores.pasajeros}</p>}
    </>
  );
}

// Una sección opcional plegada. Si se abre o no se decide al mostrarla; después la abre y la cierra el cliente
function Plegable({ abierta, titulo, ayuda, children }) {
  const [inicial] = useState(abierta);
  return (
    <details className="seccion-opcional" open={inicial}>
      <summary>
        {titulo} <span className="texto-suave">(opcional)</span>
        <span className="campo-ayuda">{ayuda}</span>
      </summary>
      {children}
    </details>
  );
}

// Sí / No para una pregunta opcional (null = no respondió)
function SiNo({ etiqueta, ayuda, valor, alCambiar, error, nombre }) {
  return (
    <GrupoOpciones etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {[[true, 'Sí'], [false, 'No']].map(([v, texto]) => (
        <label key={texto} className="casilla">
          <input type="radio" name={nombre} checked={valor === v} onChange={() => alCambiar(v)} />
          <span>{texto}</span>
        </label>
      ))}
    </GrupoOpciones>
  );
}

// Pedí tu aéreo: el cliente pide la cotización de un pasaje. No hay motor: lo cotiza un agente
export function PedidoAereo() {
  const { datos, error: errorCiudades } = useCiudades();
  const [pedido, setPedido] = useState(PEDIDO_INICIAL);
  const [erroresApi, setErroresApi] = useState({}); // los que devolvió la API en el último envío
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [intento, setIntento] = useState(0); // sube con cada envío con errores, para llevar al primero

  // Los errores se muestran recién después del primer intento de envío. Desde ahí se recalculan con cada
  // cambio: así desaparecen apenas el cliente corrige el campo (no quedan avisos viejos en pantalla)
  const errores = intento > 0 ? { ...erroresApi, ...validarPedido(pedido, tramosDelPedido(pedido)) } : {};

  const cambiar = (campo, valor) => {
    setPedido((p) => ({ ...p, [campo]: valor }));
    setErroresApi({});
  };

  // Después de un envío con errores, se lleva al cliente al primero (el formulario es largo)
  useEffect(() => {
    if (intento === 0) return;
    const primero = document.querySelector('.formulario-aereo .campo-error');
    primero?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    primero?.closest('.campo, .campo-grupo, fieldset')?.querySelector('input, select, textarea, button')?.focus({ preventScroll: true });
  }, [intento]);

  async function enviar(evento) {
    evento.preventDefault();
    const tramos = tramosDelPedido(pedido);
    setErroresApi({});
    if (Object.keys(validarPedido(pedido, tramos)).length > 0) {
      setIntento((n) => n + 1);
      return;
    }

    // Lo que no corresponde según el viaje no se manda (por ejemplo, la visa si ya no hay tramos a EE.UU.)
    const reglas = reglasDelViaje(tramos, datos);
    const { adultos, ninos, bebes } = pasajerosDelPedido(pedido);
    setEnviando(true);
    setErrorGeneral('');
    try {
      setResultado(await api.crearPedidoAereo({
        nombreCliente: pedido.nombreCliente,
        apellidoCliente: pedido.apellidoCliente,
        email: pedido.email,
        comentarios: pedido.comentarios,
        consentimientoDatos: pedido.consentimientoDatos,
        cantidadAdultos: adultos,
        cantidadNinos: ninos,
        cantidadBebes: bebes,
        modalidad: pedido.modalidad,
        tramos: tramos.map((t) => ({ origen: lugarParaEnviar(t.origen), destino: lugarParaEnviar(t.destino), fecha: t.fecha })),
        flexibilidadFechas: pedido.flexibilidadFechas,
        clase: pedido.clase,
        equipaje: pedido.equipaje,
        escalas: pedido.escalas,
        horario: pedido.horario,
        aerolineaPreferida: pedido.aerolineaPreferida,
        presupuestoMax: pedido.presupuestoMax === '' ? null : Number(pedido.presupuestoMax),
        pasaporteVigente: reglas.internacional ? pedido.pasaporteVigente : null,
        visaEeuuVigente: reglas.eeuu ? pedido.visaEeuuVigente : null,
        serviciosAdicionales: pedido.serviciosAdicionales.filter((s) => s !== 'VISA_EEUU' || reglas.eeuu),
      }));
    } catch (err) {
      if (err.detalles.length > 0) {
        setErroresApi(Object.fromEntries(err.detalles.map((d) => [d.campo, d.mensaje])));
        setIntento((n) => n + 1);
      } else {
        setErrorGeneral(err.message);
      }
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    return <SolicitudEnviada resultado={resultado} email={pedido.email} titulo="¡Recibimos tu pedido de aéreo!" que="tu pedido" />;
  }
  if (!datos) {
    return errorCiudades ? <p className="alerta alerta-error">{errorCiudades}</p> : <p className="texto-suave">Cargando…</p>;
  }

  const tramos = tramosDelPedido(pedido);
  const reglas = reglasDelViaje(tramos, datos);
  const servicios = Object.entries(SERVICIOS_ADICIONALES).filter(([clave]) => clave !== 'VISA_EEUU' || reglas.eeuu);
  const alternarServicio = (clave) => cambiar('serviciosAdicionales', pedido.serviciosAdicionales.includes(clave)
    ? pedido.serviciosAdicionales.filter((s) => s !== clave)
    : [...pedido.serviciosAdicionales, clave]);
  const preferenciasElegidas = ['clase', 'equipaje', 'escalas', 'horario', 'aerolineaPreferida', 'presupuestoMax']
    .some((c) => pedido[c] !== '' || errores[c]);

  return (
    <section>
      <div className="banda">
        <h1>Pedí tu <span className="pincel">aéreo</span></h1>
        <p>Contanos qué vuelo necesitás. Un agente busca las mejores tarifas y te manda las opciones.</p>
      </div>

      <form className="asistente formulario-aereo" onSubmit={enviar} noValidate>
        <div className="tarjeta">
          <h2>¿A dónde volás?</h2>
          <TramosAereo pedido={pedido} cambiar={cambiar} errores={errores} ciudades={datos.ciudades} paises={datos.paises} />
          <div className="fila">
            <Desplegable etiqueta="¿Qué tan flexibles son tus fechas?" opciones={FLEXIBILIDAD}
              valor={pedido.flexibilidadFechas} alCambiar={(v) => cambiar('flexibilidadFechas', v)} />
          </div>

          {/* key: con cada envío con errores se vuelve a armar, abierta si hay algo adentro */}
          <Plegable key={intento} abierta={preferenciasElegidas} titulo="¿Cómo querés viajar?"
            ayuda="Clase, equipaje, escalas, horario, aerolínea y presupuesto">
            <div className="fila">
              <Desplegable etiqueta="Clase" opciones={CLASES} textoVacio="La que convenga" valor={pedido.clase}
                alCambiar={(v) => cambiar('clase', v)} error={errores.clase} />
              <Desplegable etiqueta="Equipaje" opciones={EQUIPAJES} textoVacio="Me da igual" valor={pedido.equipaje}
                alCambiar={(v) => cambiar('equipaje', v)} error={errores.equipaje} />
            </div>
            <div className="fila">
              <Desplegable etiqueta="Escalas" opciones={ESCALAS} textoVacio="Me da igual" valor={pedido.escalas}
                alCambiar={(v) => cambiar('escalas', v)} error={errores.escalas} />
              <Desplegable etiqueta="Horario preferido" opciones={HORARIOS} textoVacio="Me da igual" valor={pedido.horario}
                alCambiar={(v) => cambiar('horario', v)} error={errores.horario} />
            </div>
            <div className="fila">
              <Campo etiqueta="Aerolínea preferida" ayuda="O una que prefieras evitar" error={errores.aerolineaPreferida}>
                <input value={pedido.aerolineaPreferida} maxLength={100}
                  onChange={(e) => cambiar('aerolineaPreferida', e.target.value)} />
              </Campo>
              <Campo etiqueta={`Presupuesto aproximado${reglas.completo ? ` (${reglas.moneda})` : ''}`}
                ayuda={!reglas.completo ? 'Los vuelos internacionales se cotizan en dólares y los de cabotaje, en pesos'
                  : reglas.internacional ? 'Los vuelos internacionales se cotizan en dólares' : 'Los vuelos dentro del país se cotizan en pesos'}
                error={errores.presupuestoMax}>
                <input type="number" min="1" value={pedido.presupuestoMax}
                  onChange={(e) => cambiar('presupuestoMax', e.target.value)} />
              </Campo>
            </div>
          </Plegable>

          {reglas.internacional && (
            <>
              <h2>Documentación</h2>
              <SiNo nombre="pasaporte" etiqueta="¿Tienen el pasaporte vigente?" valor={pedido.pasaporteVigente}
                ayuda="Para viajar por el Mercosur alcanza con el DNI." error={errores.pasaporteVigente}
                alCambiar={(v) => cambiar('pasaporteVigente', v)} />
              {reglas.eeuu && (
                <SiNo nombre="visa" etiqueta="¿Tienen la visa de EE.UU. vigente?" valor={pedido.visaEeuuVigente}
                  ayuda="Para entrar a Estados Unidos (o hacer escala ahí) se necesita visa. Si no la tienen, te ayudamos con el trámite."
                  error={errores.visaEeuuVigente} alCambiar={(v) => cambiar('visaEeuuVigente', v)} />
              )}
            </>
          )}

          <GrupoOpciones etiqueta="¿Necesitás algo más?" ayuda="Te lo cotizamos junto con el vuelo." error={errores.serviciosAdicionales}>
            {servicios.map(([clave, texto]) => (
              <label key={clave} className="casilla">
                <input type="checkbox" checked={pedido.serviciosAdicionales.includes(clave)} onChange={() => alternarServicio(clave)} />
                <span>{texto}</span>
              </label>
            ))}
          </GrupoOpciones>

          <PasajerosAereo pedido={pedido} cambiar={cambiar} errores={errores} />
          <DatosContacto datos={pedido} cambiar={cambiar} errores={errores} />

          <Campo etiqueta="¿Algo más que tengamos que saber? (opcional)"
            ayuda={`Por ejemplo: viajamos con mascota, preferimos salir de Aeroparque. ${pedido.comentarios.length}/500`}
            error={errores.comentarios}>
            <textarea rows="3" maxLength={500} value={pedido.comentarios} onChange={(e) => cambiar('comentarios', e.target.value)} />
          </Campo>

          <Consentimiento para="cotizar el pasaje" marcado={pedido.consentimientoDatos} error={errores.consentimientoDatos}
            alCambiar={(v) => cambiar('consentimientoDatos', v)} />

          {errorGeneral && <p className="alerta alerta-error">{errorGeneral}</p>}
          <div className="acciones">
            <span />
            <button className="boton" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar pedido'}</button>
          </div>
        </div>

        <ResumenAereo pedido={pedido} tramos={tramos} datos={datos} reglas={reglas} />
      </form>
    </section>
  );
}

// El recuadro "Tu pedido", que se actualiza mientras el cliente completa el formulario
function ResumenAereo({ pedido, tramos, datos, reglas }) {
  const nombres = tramos.map((t) => ({
    origen: lugarElegido(t.origen, datos.ciudades)?.nombre ?? '…',
    destino: lugarElegido(t.destino, datos.ciudades)?.nombre ?? '…',
  }));
  const fechas = tramos.map((t) => t.fecha).filter(Boolean);
  const { adultos, ninos, bebes } = pasajerosDelPedido(pedido);

  return (
    <aside className="tarjeta resumen">
      <h3>Tu pedido</h3>
      <dl>
        <dt>Recorrido</dt>
        <dd>{nombres.some((n) => n.origen !== '…' || n.destino !== '…') ? recorrido(nombres) : '—'}</dd>
        <dt>Fechas</dt>
        <dd>{fechas.length ? fechas.map((f) => formatearFecha(f)).join(' · ') : '—'}</dd>
        <dt>Pasajeros</dt>
        <dd>{textoPasajerosAereo({ adultos: adultos || 0, ninos: ninos || 0, bebes: bebes || 0 })}</dd>
        <dt>Clase</dt>
        <dd>{CLASES[pedido.clase] ?? 'La que convenga'}</dd>
        {reglas.completo && (
          <>
            <dt>Te cotizamos en</dt>
            <dd>{reglas.moneda === 'USD' ? 'Dólares' : 'Pesos'}</dd>
          </>
        )}
      </dl>
    </aside>
  );
}
