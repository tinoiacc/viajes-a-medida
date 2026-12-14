import { useEffect, useState } from 'react';
import { useSesion } from '../../lib/contextoSesion.js';
import { formatearFecha, hoyISO } from '../../lib/formato.js';
import { Campo } from '../../componentes/Campo.jsx';
import { Confirmacion } from '../../componentes/Confirmacion.jsx';
import { TipoCambio } from './TipoCambio.jsx';

const CONCEPTOS = [['Margen', 'Margen'], ['Comision', 'Comisión'], ['Tasa', 'Tasa'], ['Impuesto', 'Impuesto']];
const APLICA_A = [
  ['Todos', 'Todos los servicios'], ['Alojamiento', 'Alojamientos'], ['Traslado', 'Traslados'],
  ['Excursion', 'Excursiones'], ['Adicional', 'Adicionales'],
];
const etiqueta = (lista, valor) => lista.find(([v]) => v === valor)?.[1] ?? valor;
const porcentaje = (valor) => `${valor.toLocaleString('es-AR')} %`;

// Uno nuevo arranca como margen para todos los servicios, desde hoy
const nuevo = () => ({ concepto: 'Margen', aplicaA: 'Todos', valorPorcentual: '', vigenciaDesde: hoyISO(), vigenciaHasta: '' });

// Las fechas llegan como "2027-01-01T00:00:00.000Z"; el campo de fecha usa "2027-01-01"
const aCampoFecha = (fecha) => (fecha ? String(fecha).slice(0, 10) : '');

// Vigente hoy, todavía no empezó o ya terminó
function estadoDe(p) {
  const hoy = hoyISO();
  if (aCampoFecha(p.vigenciaDesde) > hoy) return 'Programado';
  if (p.vigenciaHasta && aCampoFecha(p.vigenciaHasta) < hoy) return 'Vencido';
  return 'Vigente';
}

// Márgenes, comisiones, tasas e impuestos: los porcentajes que el motor de precios suma al costo neto.
// Arriba, el tipo de cambio con el que se pasan a dólares las tarifas en pesos
export function Parametros() {
  const { agente } = useSesion();
  const [parametros, setParametros] = useState(null);
  const [datos, setDatos] = useState(nuevo);
  const [enEdicion, setEnEdicion] = useState(null); // id del parámetro que se está editando
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [aQuitar, setAQuitar] = useState(null); // el parámetro a quitar, mientras se confirma

  useEffect(() => {
    agente.parametros().then(setParametros).catch((e) => setError(e.message));
  }, [agente]);

  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));

  function editar(p) {
    setEnEdicion(p.id);
    setDatos({ ...p, vigenciaDesde: aCampoFecha(p.vigenciaDesde), vigenciaHasta: aCampoFecha(p.vigenciaHasta) });
    setErrores({});
    setMensaje('');
  }

  function cancelar() {
    setEnEdicion(null);
    setDatos(nuevo());
    setErrores({});
  }

  async function guardar(evento) {
    evento.preventDefault();
    setErrores({});
    setError('');
    setMensaje('');
    setGuardando(true);
    const cuerpo = {
      concepto: datos.concepto,
      aplicaA: datos.aplicaA,
      valorPorcentual: datos.valorPorcentual === '' ? undefined : Number(datos.valorPorcentual),
      vigenciaDesde: datos.vigenciaDesde,
      vigenciaHasta: datos.vigenciaHasta || null, // sin fecha de fin, rige hasta que se cambie
    };
    try {
      const guardado = enEdicion ? await agente.editarParametro(enEdicion, cuerpo) : await agente.crearParametro(cuerpo);
      setParametros(await agente.parametros()); // la lista vuelve ordenada
      setMensaje(`${enEdicion ? 'Se guardó' : 'Se agregó'}: ${etiqueta(CONCEPTOS, guardado.concepto)} del ${porcentaje(guardado.valorPorcentual)}.`);
      cancelar();
    } catch (err) {
      if (err.detalles.length > 0) setErrores(Object.fromEntries(err.detalles.map((d) => [d.campo, d.mensaje])));
      else setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function quitar() {
    const p = aQuitar;
    setAQuitar(null);
    setError('');
    try {
      await agente.quitarParametro(p.id);
      setParametros((lista) => lista.filter((x) => x.id !== p.id));
      setMensaje(`Se quitó: ${etiqueta(CONCEPTOS, p.concepto)} del ${porcentaje(p.valorPorcentual)}.`);
      if (enEdicion === p.id) cancelar();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      {aQuitar && (
        <Confirmacion peligro textoAceptar="Sí, quitar" alAceptar={quitar} alCancelar={() => setAQuitar(null)}
          mensaje={`¿Quitar ${etiqueta(CONCEPTOS, aQuitar.concepto).toLowerCase()} del ${porcentaje(aQuitar.valorPorcentual)}? Las opciones que ya están armadas no cambian.`} />
      )}
      <h1>Márgenes e impuestos</h1>
      <TipoCambio />

      <h2>Márgenes, comisiones, tasas e impuestos</h2>
      <p className="texto-suave">
        Son los porcentajes que se suman al costo neto de los servicios cuando se arman las opciones.
        El margen y la comisión van sobre el costo neto; las tasas y los impuestos, sobre el costo neto más el margen.
        Si cambiás uno, rige para las opciones que se armen o se recalculen después.
      </p>

      <form className="tarjeta" onSubmit={guardar}>
        <h2>{enEdicion ? 'Editar' : 'Agregar'}</h2>
        <div className="fila">
          <Campo etiqueta="Concepto" error={errores.concepto}>
            <select value={datos.concepto} onChange={(e) => cambiar('concepto', e.target.value)}>
              {CONCEPTOS.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Se aplica a" error={errores.aplicaA}>
            <select value={datos.aplicaA} onChange={(e) => cambiar('aplicaA', e.target.value)}>
              {APLICA_A.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Porcentaje (%)" error={errores.valorPorcentual} angosto>
            <input type="number" min="0" max="100" step="0.01" value={datos.valorPorcentual}
              onChange={(e) => cambiar('valorPorcentual', e.target.value)} />
          </Campo>
          <Campo etiqueta="Rige desde" error={errores.vigenciaDesde} angosto>
            <input type="date" value={datos.vigenciaDesde} onChange={(e) => cambiar('vigenciaDesde', e.target.value)} />
          </Campo>
          <Campo etiqueta="Hasta (opcional)" error={errores.vigenciaHasta} angosto>
            <input type="date" min={datos.vigenciaDesde} value={datos.vigenciaHasta}
              onChange={(e) => cambiar('vigenciaHasta', e.target.value)} />
          </Campo>
        </div>
        <div className="fila">
          <button type="submit" className="boton" disabled={guardando}>
            {guardando ? 'Guardando…' : enEdicion ? 'Guardar cambios' : 'Agregar'}
          </button>
          {enEdicion && <button type="button" className="boton boton-secundario" onClick={cancelar}>Cancelar</button>}
        </div>
      </form>

      {error && <p className="alerta alerta-error">{error}</p>}
      {mensaje && <p className="alerta alerta-exito">{mensaje}</p>}

      {parametros?.length === 0 && (
        <p className="alerta alerta-aviso">
          Todavía no hay ninguno: sin un margen, las opciones se arman al costo neto de los servicios.
        </p>
      )}
      {parametros?.length > 0 && (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr><th>Concepto</th><th>Se aplica a</th><th>Porcentaje</th><th>Vigencia</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              {parametros.map((p) => (
                <tr key={p.id}>
                  <td><strong>{etiqueta(CONCEPTOS, p.concepto)}</strong></td>
                  <td>{etiqueta(APLICA_A, p.aplicaA)}</td>
                  <td>{porcentaje(p.valorPorcentual)}</td>
                  <td>
                    Desde el {formatearFecha(p.vigenciaDesde)}
                    {p.vigenciaHasta ? ` hasta el ${formatearFecha(p.vigenciaHasta)}` : ', sin fecha de fin'}
                  </td>
                  <td><span className={`estado estado-${estadoDe(p)}`}>{estadoDe(p)}</span></td>
                  <td className="acciones-fila">
                    <button type="button" className="boton-enlace enlace" onClick={() => editar(p)}>Editar</button>
                    <button type="button" className="boton-enlace" onClick={() => setAQuitar(p)}>Quitar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
