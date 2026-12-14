// Datos de la agencia, en un solo lugar: los usan los correos y la web (GET /api/agencia).
// Salen de api/.env y todos son opcionales: el que queda vacío no se muestra. Así nunca se le
// muestra a un cliente real un dato de ejemplo (los reales se cargan recién en el deploy).
const valor = (nombre) => process.env[nombre]?.trim() || null;

export function datosAgencia() {
  const telefono = valor('TELEFONO_AGENCIA');
  const dataFiscalUrl = valor('DATA_FISCAL_URL');
  const dataFiscalImagen = valor('DATA_FISCAL_IMAGEN');
  return {
    nombre: valor('NOMBRE_AGENCIA') ?? 'Valenti Viajes',
    telefono, // el celular con WhatsApp: lo usan también los correos
    whatsapp: telefono ? telefono.replace(/\D/g, '') : null, // solo números, para el enlace de WhatsApp
    telefonoFijo: valor('TELEFONO_FIJO_AGENCIA'),
    email: valor('EMAIL_AGENCIA'),
    direccion: valor('DIRECCION_AGENCIA'),
    // El enlace de Google Maps de la oficina (Compartir → Copiar vínculo); sin él, el pie busca la dirección
    mapa: valor('MAPA_AGENCIA'),
    horario: valor('HORARIO_AGENCIA'),
    instagram: (valor('INSTAGRAM_AGENCIA') ?? 'valentiviajes').replace(/^@/, ''),
    // Datos legales, para el pie de la web y la política de privacidad
    razonSocial: valor('RAZON_SOCIAL_AGENCIA'),
    cuit: valor('CUIT_AGENCIA'),
    // Número de legajo del Registro Nacional de Agencias de Viajes (RNAV, de FAEVYT), si tiene
    legajo: valor('LEGAJO_AGENCIA'),
    // El Formulario 960/D (Data Fiscal) de ARCA: el enlace y la imagen salen del código que da ARCA
    dataFiscal: dataFiscalUrl && dataFiscalImagen ? { url: dataFiscalUrl, imagen: dataFiscalImagen } : null,
  };
}
