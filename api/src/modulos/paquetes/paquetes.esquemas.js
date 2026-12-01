import { z } from 'zod';
import { MONTO_MAXIMO } from '../../lib/formato.js';
import { MONEDAS } from '../catalogo/catalogo.esquemas.js';

export const MAX_IMAGEN = 2 * 1024 * 1024; // 2 MB

// Los primeros bytes de cada formato ("firma"). Que el texto diga "image/png" no alcanza:
// el archivo tiene que empezar como un PNG de verdad (si no, podría ser un HTML disfrazado)
const FIRMAS = {
  'image/jpeg': (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
};

// La imagen llega como data URL ("data:image/jpeg;base64,...") y se guarda como bytes
const imagen = z.string({ message: 'Agregue una imagen' })
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, { message: 'La imagen debe ser JPG, PNG o WEBP' })
  .transform((url) => {
    const [cabecera, datos] = url.split(',');
    return { tipo: cabecera.slice(5, -7), bytes: Buffer.from(datos, 'base64') }; // tipo: "image/jpeg"
  })
  .refine((i) => i.bytes.length <= MAX_IMAGEN, { message: 'La imagen no puede superar los 2 MB' })
  .refine((i) => FIRMAS[i.tipo](i.bytes), { message: 'El archivo no es una imagen JPG, PNG o WEBP válida' });

const campos = {
  titulo: z.string({ message: 'Ingrese un título' }).trim()
    .min(3, { message: 'Ingrese un título' })
    .max(120, { message: 'El título no puede superar los 120 caracteres' }),
  precio: z.number({ message: 'Ingrese un precio' })
    .positive({ message: 'El precio debe ser mayor a cero' })
    .max(MONTO_MAXIMO, { message: 'El precio supera el máximo admitido' }),
  moneda: z.enum(MONEDAS, { message: 'Moneda no soportada' }),
  aclaracionPrecio: z.union([z.enum(['DESDE', 'POR_PERSONA', 'TOTAL']), z.literal('')], {
    message: 'La aclaración del precio no es válida',
  }).optional(),
  informacion: z.string({ message: 'Escriba la información del paquete' }).trim()
    .min(1, { message: 'Escriba la información del paquete' })
    .max(3000, { message: 'La información no puede superar los 3000 caracteres' }),
  // Fechas del viaje (opcionales): sirven para el filtro del cliente y para ocultar el paquete
  // cuando el viaje ya pasó. Las que se le muestran al cliente van escritas en "informacion"
  viajeDesde: z.coerce.date({ message: 'La fecha no es válida' }).nullable().optional(),
  viajeHasta: z.coerce.date({ message: 'La fecha no es válida' }).nullable().optional(),
  publicado: z.boolean().default(true),
};

// Las fechas son opcionales, pero van las dos juntas y en orden
const conFechasValidas = (esquema) => esquema
  .refine((p) => !p.viajeDesde === !p.viajeHasta, {
    message: 'Indique las dos fechas o ninguna',
    path: ['viajeHasta'],
  })
  .refine((p) => !p.viajeDesde || !p.viajeHasta || p.viajeHasta >= p.viajeDesde, {
    message: 'La fecha final es anterior a la inicial',
    path: ['viajeHasta'],
  });

// Al crear, la imagen es obligatoria; al editar, si no viene se mantiene la anterior
export const esquemaAltaPaquete = conFechasValidas(z.object({ ...campos, imagen }));
export const esquemaEdicionPaquete = conFechasValidas(z.object({ ...campos, imagen: imagen.optional() }));
