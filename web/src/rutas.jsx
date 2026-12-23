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
// handle.titulo: el título de la pestaña del navegador (ver App.jsx)
export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      {
        // Si una pantalla falla, se muestra este aviso en su lugar, sin tapar el encabezado ni la navegación
        errorElement: <p className="tarjeta centrada">No se pudo mostrar esta pantalla. Recargá la página o volvé a intentarlo.</p>,
        children: [
          { index: true, element: <Inicio /> },
          { path: 'solicitud', element: <Asistente />, handle: { titulo: 'Armá tu viaje' } },
          { path: 'aereo', element: <PedidoAereo />, handle: { titulo: 'Pedí tu aéreo' } },
          { path: 'seguimiento', element: <Seguimiento />, handle: { titulo: 'Consultá tu solicitud' } },
          { path: 'paquetes/:id', element: <DetallePaquete />, handle: { titulo: 'Paquete' } },
          { path: 'privacidad', element: <Privacidad />, handle: { titulo: 'Política de privacidad' } },
          { path: 'nosotros', element: <Nosotros />, handle: { titulo: 'Quiénes somos' } },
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
