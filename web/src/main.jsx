import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from './rutas.jsx';
import { ProveedorSesion } from './lib/sesion.jsx';
// Tipografías de la marca servidas desde el propio sitio (paquetes @fontsource): andan sin
// conexión a internet y no le pasan la IP del visitante a Google.
// Nunito para títulos y texto; Caveat Brush para los acentos en pincel
import '@fontsource/nunito/500.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/caveat-brush/400.css';
import './estilos.css';

// RouterProvider de "react-router/dom": el que puede animar los cambios de pantalla (viewTransition)
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ProveedorSesion>
      <RouterProvider router={router} />
    </ProveedorSesion>
  </StrictMode>,
);