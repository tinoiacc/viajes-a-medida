// Íconos de línea simples (los del pie y los de Quiénes somos): se pintan con el color del texto
const TRAZOS = {
  ubicacion: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  chat: 'M4 5h16v11H9l-5 4z M8 10h8 M8 13h5',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  correo: 'M3 6h18v12H3z M3 7l9 6 9-6',
};

export function Icono({ nombre }) {
  return (
    <svg className="pie-icono" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
