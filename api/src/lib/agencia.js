// Datos de la agencia, en un solo lugar: los usan los correos y la web (GET /api/agencia).
// Salen de api/.env; el teléfono real se carga recién en el deploy.
export function datosAgencia() {
  const telefono = process.env.TELEFONO_AGENCIA?.trim() || null;
  return {
    nombre: process.env.NOMBRE_AGENCIA?.trim() || 'Valenti Viajes',
    // Sin teléfono configurado no se muestra ninguno: nunca se le da a un cliente real un número de ejemplo
    telefono,
    whatsapp: telefono ? telefono.replace(/\D/g, '') : null, // solo números, para el enlace de WhatsApp
  };
}
