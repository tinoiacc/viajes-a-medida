// Prepara la foto de un paquete antes de subirla, en el navegador del agente.
// Una foto de celular puede pesar varios MB y medir 4000 px: la página principal no necesita tanto,
// y cada visitante la descargaría entera
export const MAX_IMAGEN = 2 * 1024 * 1024; // 2 MB, el mismo límite que la API
const LADO_MAXIMO = 1600; // px: alcanza para la portada del detalle
const PESO_PARA_ACHICAR = 1024 * 1024; // las de más de 1 MB se vuelven a comprimir aunque no sean grandes
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

// Lee un archivo como data URL ("data:image/jpeg;base64,..."): así lo recibe la API
function comoDataUrl(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(lector.result);
    lector.onerror = () => rechazar(new Error('No se pudo leer la imagen'));
    lector.readAsDataURL(archivo);
  });
}

// Devuelve la imagen lista para enviar. Si es grande, la achica a 1600 px de lado y la pasa a JPG;
// si ya es chica, la deja como está. Si no sirve, lanza un error con el mensaje para el agente
export async function prepararImagen(archivo) {
  if (!TIPOS.includes(archivo.type)) throw new Error('La imagen debe ser JPG, PNG o WEBP');

  let mapa;
  try {
    mapa = await createImageBitmap(archivo); // respeta la orientación de las fotos de celular
  } catch {
    throw new Error('No se pudo leer la imagen');
  }

  let resultado = archivo;
  const escala = Math.min(1, LADO_MAXIMO / Math.max(mapa.width, mapa.height));
  if (escala < 1 || archivo.size > PESO_PARA_ACHICAR) {
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(mapa.width * escala);
    lienzo.height = Math.round(mapa.height * escala);
    const contexto = lienzo.getContext('2d');
    contexto.fillStyle = '#fff'; // JPG no tiene transparencia: lo transparente de un PNG queda blanco
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
    resultado = await new Promise((resolver) => lienzo.toBlob(resolver, 'image/jpeg', 0.85));
  }
  mapa.close();

  if (!resultado) throw new Error('No se pudo preparar la imagen');
  if (resultado.size > MAX_IMAGEN) throw new Error('La imagen no puede superar los 2 MB');
  return comoDataUrl(resultado);
}
