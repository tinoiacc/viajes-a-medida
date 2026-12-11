import { aNumero } from '../../lib/formato.js';

// Lo que hay que pedirle a la base para armar estas vistas (los "include" de Prisma)
export const INCLUIR_PEDIDO_AEREO = {
  detalleAereo: true,
  tramosAereos: { orderBy: { orden: 'asc' } },
};
export const INCLUIR_COTIZACION = {
  cotizacionAereo: { include: { segmentos: { orderBy: [{ tramo: 'asc' }, { orden: 'asc' }] } } },
};

// El recorrido para la lista de solicitudes: "Córdoba → Miami → Los Ángeles → Córdoba".
// Si un tramo no sale de donde terminó el anterior (el cliente se mueve por su cuenta), se agrega su origen
export function recorrido(tramos) {
  const lugares = [];
  for (const t of tramos) {
    if (lugares.at(-1) !== t.origen) lugares.push(t.origen);
    lugares.push(t.destino);
  }
  return lugares;
}

// El pedido de aéreo como lo ven el agente y el cliente (es lo que cargó el propio cliente)
export function vistaPedidoAereo(s) {
  const d = s.detalleAereo;
  return {
    modalidad: d.modalidad,
    // Por categoría de tarifa: los menores de la solicitud son los niños más los bebés
    pasajeros: {
      adultos: s.cantidadAdultos,
      ninos: s.cantidadMenores - d.cantidadBebes,
      bebes: d.cantidadBebes,
    },
    flexibilidadFechas: d.flexibilidadFechas,
    clase: d.clase,
    equipaje: d.equipaje,
    escalas: d.escalas,
    horario: d.horario,
    aerolineaPreferida: d.aerolineaPreferida,
    pasaporteVigente: d.pasaporteVigente,
    visaEeuuVigente: d.visaEeuuVigente,
    serviciosAdicionales: d.serviciosAdicionales,
    moneda: d.moneda,
    tramos: s.tramosAereos.map((t) => ({
      orden: t.orden,
      origen: t.origen,
      paisOrigen: t.paisOrigen,
      destino: t.destino,
      paisDestino: t.paisDestino,
      fecha: t.fecha,
    })),
  };
}

// Una opción de vuelo. Se arma campo por campo (lista blanca): al cliente nunca le llegan el costo,
// la ganancia ni la nota interna, aunque mañana se agreguen columnas a la tabla
export function vistaOpcionAereo(o, { paraAgente = false } = {}) {
  const c = o.cotizacionAereo;
  const vista = {
    orden: o.orden,
    etiqueta: c.etiqueta,
    equipaje: c.equipaje,
    precioFinal: aNumero(o.precioFinal),
    moneda: o.moneda,
    validaHasta: c.validaHasta,
    vencida: c.validaHasta <= new Date(),
    comentarios: c.comentarios,
    segmentos: c.segmentos.map((s) => ({
      tramo: s.tramo,
      orden: s.orden,
      aerolinea: s.aerolinea,
      numeroVuelo: s.numeroVuelo,
      origen: s.origen,
      destino: s.destino,
      salida: s.salida,
      llegada: s.llegada,
    })),
  };
  if (!paraAgente) return vista;

  const costo = aNumero(o.costoNetoTotal);
  return {
    ...vista,
    id: o.id,
    origen: o.origen,
    descartada: o.descartada,
    costoNeto: costo > 0 ? costo : null, // 0 = el agente no lo cargó
    ganancia: costo > 0 ? aNumero(o.margenAplicado) : null,
    notaInterna: c.notaInterna,
  };
}
