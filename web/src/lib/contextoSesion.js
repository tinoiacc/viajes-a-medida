import { createContext, useContext } from 'react';

// El contexto y el hook van en un archivo aparte del componente ProveedorSesion:
// así el recargado en caliente de Vite (Fast Refresh) funciona en las dos partes
export const ContextoSesion = createContext(null);

// Sesión del agente en cualquier pantalla: { sesion, iniciarSesion, cerrarSesion, agente }
export const useSesion = () => useContext(ContextoSesion);
