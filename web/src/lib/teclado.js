// Enter para confirmar, salvo el que cierra un carácter a medio componer (acentos, teclados asiáticos)
export const esEnter = (e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229;
