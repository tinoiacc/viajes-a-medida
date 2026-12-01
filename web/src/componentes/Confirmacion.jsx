import { useEffect, useId, useRef } from 'react';

// Pregunta antes de una acción importante, con el <dialog> nativo del navegador: showModal() deja
// inactiva la página de atrás, mantiene el foco adentro, se cierra con Escape y al cerrarse devuelve
// el foco al botón que la abrió. El foco arranca en "Cancelar", la opción segura.
export function Confirmacion({ mensaje, textoAceptar, peligro, alAceptar, alCancelar }) {
  const dialogo = useRef(null);
  const idMensaje = useId();

  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal();
  }, []);

  // Todas las salidas pasan por close(): "Aceptar" deja su marca; Cancelar, Escape y el clic afuera, no
  const alCerrar = () => (dialogo.current.returnValue === 'aceptar' ? alAceptar() : alCancelar());

  return (
    // closedby="any": un clic afuera también la cierra (Safari todavía no lo soporta: ahí queda Cancelar o Escape)
    <dialog ref={dialogo} className="tarjeta modal" aria-labelledby={idMensaje} closedby="any" onClose={alCerrar}>
      <span className="icono-avion" aria-hidden="true" />
      <p id={idMensaje}>{mensaje}</p>
      <div className="acciones">
        <button type="button" className="boton boton-secundario" onClick={() => dialogo.current.close()}>
          Cancelar
        </button>
        <button type="button" className={peligro ? 'boton boton-peligro' : 'boton'}
          onClick={() => dialogo.current.close('aceptar')}>
          {textoAceptar}
        </button>
      </div>
    </dialog>
  );
}
