import { z } from 'zod';
import { TIPOS_SERVICIO } from '../catalogo/catalogo.esquemas.js';

// Margen y comisión se suman sobre el costo neto; tasas e impuestos, sobre el costo neto más el margen
// (ver el motor de precios). Cada uno se aplica a todos los servicios o a un tipo
export const CONCEPTOS = ['Margen', 'Comision', 'Tasa', 'Impuesto'];
export const APLICA_A = ['Todos', ...TIPOS_SERVICIO];

// El tipo de cambio: cuántos pesos vale un dólar (la columna es Decimal(12,2))
export const esquemaTipoCambio = z.object({
  pesosPorDolar: z.number({ message: 'Ingrese cuántos pesos vale un dólar' })
    .positive({ message: 'Tiene que ser mayor que cero' })
    .max(9999999999, { message: 'El valor es demasiado grande' }),
});

// Alta y edición de un parámetro comercial desde el panel
export const esquemaParametro = z
  .object({
    concepto: z.enum(CONCEPTOS, { message: 'Concepto desconocido' }),
    aplicaA: z.enum(APLICA_A, { message: 'Tipo de servicio desconocido' }),
    // La columna es Decimal(5,2): un porcentaje con hasta dos decimales
    valorPorcentual: z.number({ message: 'Ingrese el porcentaje' })
      .min(0, { message: 'El porcentaje no puede ser negativo' })
      .max(100, { message: 'El porcentaje no puede superar el 100 %' }),
    vigenciaDesde: z.coerce.date({ message: 'Indique desde qué fecha rige' }),
    // Sin fecha de fin, rige hasta que se cambie
    vigenciaHasta: z.coerce.date({ message: 'La fecha de fin no es válida' }).nullable().default(null),
  })
  .refine((p) => !p.vigenciaHasta || p.vigenciaHasta >= p.vigenciaDesde, {
    message: 'El fin de la vigencia es anterior al inicio',
    path: ['vigenciaHasta'],
  });
