import { createBrowserRouter } from 'react-router';
import App from './App.jsx';
import { Inicio } from './paginas/Inicio.jsx';
import { Asistente } from './paginas/cliente/Asistente.jsx';
import { PedidoAereo } from './paginas/cliente/PedidoAereo.jsx';
import { Seguimiento } from './paginas/cliente/Seguimiento.jsx';
import { DetallePaquete } from './paginas/cliente/Paquetes.jsx';
import { Privacidad } from './paginas/cliente/Privacidad.jsx';
import { Nosotros } from './paginas/cliente/Nosotros.jsx';
import { PanelAgente } from './paginas/agente/PanelAgente.jsx';
import { ListaSolicitudes } from './paginas/agente/ListaSolicitudes.jsx';
import { DetalleSolicitud } from './paginas/agente/DetalleSolicitud.jsx';
import { Catalogo } from './paginas/agente/Catalogo.jsx';
import { Paquetes } from './paginas/agente/Paquetes.jsx';
import { Parametros } from './paginas/agente/Parametros.jsx';

// Todas las pantallas de la web. Están definidas acá (y no con <Routes> dentro de los componentes)
// porque así los enlaces con viewTransition animan el cambio de pantalla.
// App es el marco común (encabezado y pie) y PanelAgente, el del panel con su barra de pestañas.
// handle: el título de la pestaña del navegador y la descripción para los buscadores (ver App.jsx)
export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      {
        // Si una pantalla falla, se muestra este aviso en su lugar, sin tapar el encabezado ni la navegación
        errorElement: <p className="tarjeta centrada">No se pudo mostrar esta pantalla. Recargá la página o volvé a intentarlo.</p>,
        children: [
          { index: true, element: <Inicio /> },
          { path: 'solicitud', element: <Asistente />, handle: {
            titulo: 'Armá tu viaje',
            descripcion: 'Elegí destinos, fechas y presupuesto, y un agente de Valenti Viajes te arma opciones de viaje a tu medida.',
          } },
          { path: 'aereo', element: <PedidoAereo />, handle: {
            titulo: 'Pedí tu aéreo',
            descripcion: 'Pedí la cotización de tu pasaje: ida y vuelta, solo ida o varios destinos. Te mandamos las opciones de vuelo.',
          } },
          { path: 'seguimiento', element: <Seguimiento />, handle: {
            titulo: 'Consultá tu solicitud',
            descripcion: 'Seguí el estado de tu viaje o de tu aéreo y mirá tus opciones con tu código de seguimiento y tu apellido.',
          } },
          { path: 'paquetes/:id', element: <DetallePaquete />, handle: { titulo: 'Paquete' } },
          { path: 'privacidad', element: <Privacidad />, handle: { titulo: 'Política de privacidad' } },
          { path: 'nosotros', element: <Nosotros />, handle: {
            titulo: 'Quiénes somos',
            descripcion: 'Conocé a Valenti Viajes, agencia de viajes en Córdoba: quiénes somos, dónde está la oficina y cómo contactarnos.',
          } },
          {
            path: 'agente',
            element: <PanelAgente />,
            handle: { titulo: 'Panel del agente' },
            children: [
              { index: true, element: <ListaSolicitudes /> },
              { path: 'solicitudes/:id', element: <DetalleSolicitud /> },
              { path: 'catalogo', element: <Catalogo /> },
              { path: 'paquetes', element: <Paquetes /> },
              { path: 'margenes', element: <Parametros /> },
            ],
          },
          { path: '*', element: <p className="tarjeta centrada">La página no existe.</p>, handle: { titulo: 'Página no encontrada' } },
        ],
      },
    ],
  },
]);
