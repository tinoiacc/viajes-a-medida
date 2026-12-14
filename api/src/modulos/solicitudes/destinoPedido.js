// Cómo se muestra un destino pedido: el del catálogo o, si el cliente pidió uno que no está en la lista
// y el agente todavía no se lo asignó, lo que escribió con su país: "Hội An (Vietnam)"
export const nombreDestinoPedido = (d) => d.destino?.nombre ?? `${d.ciudad} (${d.pais})`;
