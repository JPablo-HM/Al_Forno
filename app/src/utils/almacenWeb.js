// Guarda datos en el navegador mientras la pestaña esté abierta
// (sessionStorage). Solo se usa en la versión web: si la persona recarga la
// página, no pierde la sesión ni el carrito. Al cerrar la pestaña se borra.
//
// En el celular no hace nada: ahí la sesión sigue viviendo solo en memoria.
import { Platform } from 'react-native';

function disponible() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && !!window.sessionStorage;
}

// Devuelve lo guardado con esa clave, o null si no hay nada.
export function leer(clave) {
  if (!disponible()) return null;
  try {
    const texto = window.sessionStorage.getItem(clave);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

// Guarda el valor; con null o undefined lo borra.
export function guardar(clave, valor) {
  if (!disponible()) return;
  try {
    if (valor == null) window.sessionStorage.removeItem(clave);
    else window.sessionStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Si el navegador no deja guardar (modo privado lleno), la app sigue igual.
  }
}
