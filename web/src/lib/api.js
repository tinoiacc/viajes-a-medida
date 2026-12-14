const URL_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Error que trae el código HTTP y, si los hay, los errores por campo de la API
export class ErrorApi extends Error {
  constructor(mensaje, estado, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

// Hace un pedido a la API y devuelve la respuesta en JSON (o como archivo, con comoArchivo)
export async function pedir(ruta, { metodo = 'GET', cuerpo, token, comoArchivo = false } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${URL_API}${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor. Verificá que la API esté encendida.', 0);
  }

  if (comoArchivo && respuesta.ok) return respuesta.blob(); // por ejemplo, una imagen
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorApi(datos?.error ?? 'Ocurrió un error inesperado', respuesta.status, datos?.detalles ?? []);
  }
  return datos;
}

// Los pedidos que usa el cliente
export const api = {
  agencia: () => pedir('/agencia'),
  destinos: () => pedir('/destinos'),
  paises: () => pedir('/paises'),
  crearSolicitud: (datos) => pedir('/solicitudes', { metodo: 'POST', cuerpo: datos }),
  ciudades: () => pedir('/ciudades'),
  crearPedidoAereo: (datos) => pedir('/solicitudes/aereo', { metodo: 'POST', cuerpo: datos }),
  consultarSolicitud: (codigo, apellido) =>
    pedir('/seguimiento', { metodo: 'POST', cuerpo: { codigo, apellido } }),
  login: (email, contrasena) =>
    pedir('/auth/login', { metodo: 'POST', cuerpo: { email, contrasena } }),
  paquetes: () => pedir('/paquetes'),
  paquete: (id) => pedir(`/paquetes/${id}`),
};

// Dirección de la imagen de un paquete. Lleva la fecha de modificación (?v=): cambia cada vez que
// el agente edita el paquete, así el navegador puede guardar la imagen sin mostrar nunca una vieja
export const urlImagenPaquete = (p) =>
  `${URL_API}/paquetes/${p.id}/imagen?v=${new Date(p.fechaModificacion).getTime()}`;

// Pedidos del panel del agente: llevan el token de sesión.
// Si la API responde 401 (sesión vencida), se avisa con alExpirar para cerrar la sesión.
export function apiAgente(token, alExpirar) {
  const llamar = async (ruta, opciones = {}) => {
    try {
      return await pedir(ruta, { ...opciones, token });
    } catch (e) {
      if (e.estado === 401) alExpirar?.();
      throw e;
    }
  };

  return {
    salir: () => llamar('/auth/salir', { metodo: 'POST' }),
    solicitudes: (estado, tipo) => {
      const filtros = new URLSearchParams();
      if (estado) filtros.set('estado', estado);
      if (tipo) filtros.set('tipo', tipo);
      const consulta = filtros.toString();
      return llamar(`/panel/solicitudes${consulta ? `?${consulta}` : ''}`);
    },
    solicitud: (id) => llamar(`/panel/solicitudes/${id}`),
    cambiarEstado: (id, estado) =>
      llamar(`/panel/solicitudes/${id}/estado`, { metodo: 'PATCH', cuerpo: { estado } }),
    // "Otro destino": le asigna un destino del catálogo al que pidió el cliente
    asignarDestino: (id, idTramo, idDestino) =>
      llamar(`/panel/solicitudes/${id}/destinos/${idTramo}`, { metodo: 'PATCH', cuerpo: { idDestino } }),
    armarOpciones: (id) => llamar(`/panel/solicitudes/${id}/opciones`, { metodo: 'POST' }),
    cargarAereo: (idOpcion, importe) =>
      llamar(`/panel/opciones/${idOpcion}/aereo`, { metodo: 'PATCH', cuerpo: { importe } }),
    descartar: (idOpcion, descartada) =>
      llamar(`/panel/opciones/${idOpcion}/descartar`, { metodo: 'PATCH', cuerpo: { descartada } }),
    // Pedí tu aéreo: opciones de vuelo que carga el agente
    crearCotizacion: (id, datos) =>
      llamar(`/panel/solicitudes/${id}/cotizaciones`, { metodo: 'POST', cuerpo: datos }),
    editarCotizacion: (idOpcion, datos) =>
      llamar(`/panel/opciones/${idOpcion}/cotizacion`, { metodo: 'PUT', cuerpo: datos }),
    alternativas: (idOpcion, idLinea) => llamar(`/panel/opciones/${idOpcion}/servicios/${idLinea}/alternativas`),
    reemplazar: (idOpcion, idLinea, idServicio) =>
      llamar(`/panel/opciones/${idOpcion}/servicios/${idLinea}`, { metodo: 'PATCH', cuerpo: { idServicio } }),
    agregables: (idOpcion) => llamar(`/panel/opciones/${idOpcion}/agregables`),
    agregar: (idOpcion, idServicio, cantidad) =>
      llamar(`/panel/opciones/${idOpcion}/servicios`, { metodo: 'POST', cuerpo: { idServicio, cantidad } }),
    quitar: (idOpcion, idLinea) => llamar(`/panel/opciones/${idOpcion}/servicios/${idLinea}`, { metodo: 'DELETE' }),
    proveedores: () => llamar('/proveedores'),
    servicios: (idProveedor, idDestino) => llamar(`/servicios?idProveedor=${idProveedor}&idDestino=${idDestino}`),
    cargarServicio: (datos) => llamar('/servicios', { metodo: 'POST', cuerpo: datos }),
    crearProveedor: (datos) => llamar('/proveedores', { metodo: 'POST', cuerpo: datos }),
    crearDestino: (datos) => llamar('/destinos', { metodo: 'POST', cuerpo: datos }),
    importar: (idProveedor, contenido) =>
      llamar('/servicios/importar', { metodo: 'POST', cuerpo: { idProveedor, contenido } }),
    // HU-09: mantenimiento del catálogo
    mantenimiento: (idProveedor, idDestino) => {
      const filtros = new URLSearchParams();
      if (idProveedor) filtros.set('idProveedor', idProveedor);
      if (idDestino) filtros.set('idDestino', idDestino);
      return llamar(`/servicios/mantenimiento?${filtros}`);
    },
    editarTarifa: (idTarifa, datos) => llamar(`/tarifas/${idTarifa}`, { metodo: 'PATCH', cuerpo: datos }),
    cambiarEstadoServicio: (idServicio, activo) =>
      llamar(`/servicios/${idServicio}/estado`, { metodo: 'PATCH', cuerpo: { activo } }),

    // Paquetes de la agencia
    paquetes: () => llamar('/panel/paquetes'),
    imagenPaquete: (id) => llamar(`/panel/paquetes/${id}/imagen`, { comoArchivo: true }),
    crearPaquete: (datos) => llamar('/panel/paquetes', { metodo: 'POST', cuerpo: datos }),
    editarPaquete: (id, datos) => llamar(`/panel/paquetes/${id}`, { metodo: 'PUT', cuerpo: datos }),

    // Márgenes, comisiones, tasas e impuestos
    parametros: () => llamar('/panel/parametros'),
    crearParametro: (datos) => llamar('/panel/parametros', { metodo: 'POST', cuerpo: datos }),
    editarParametro: (id, datos) => llamar(`/panel/parametros/${id}`, { metodo: 'PUT', cuerpo: datos }),
    quitarParametro: (id) => llamar(`/panel/parametros/${id}`, { metodo: 'DELETE' }),
    tipoCambio: () => llamar('/panel/parametros/tipo-cambio'),
    cargarTipoCambio: (pesosPorDolar) => llamar('/panel/parametros/tipo-cambio', { metodo: 'POST', cuerpo: { pesosPorDolar } }),
  };
}
