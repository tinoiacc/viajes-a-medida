// Cómo se muestra un destino en las listas: "Cancún (Quintana Roo)". Si la provincia o región se llama
// igual que el destino (Tokio, Aruba), va solo el nombre
export const textoDestino = (d) => (d.provincia === d.nombre ? d.nombre : `${d.nombre} (${d.provincia})`);
