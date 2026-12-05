// Avisos y confirmaciones que funcionan igual en el celular y en la web.
//
// En el celular se usa Alert.alert (el aviso nativo del teléfono). En el
// navegador Alert.alert no muestra nada, así que ahí se usan window.alert
// y window.confirm, que son los avisos propios del navegador.
//
//   mostrarAviso('¡Hola!', 'Bienvenido a AL FORNO');
//   confirmar('Cancelar reserva', '¿Seguro?', {
//     textoSi: 'Sí, cancelar', destructivo: true, alConfirmar: () => cancelar(),
//   });
import { Alert, Platform } from 'react-native';

const esWeb = Platform.OS === 'web';

// Aviso con un solo botón (OK).
export function mostrarAviso(titulo, mensaje) {
  if (esWeb) {
    window.alert(mensaje ? `${titulo}\n\n${mensaje}` : titulo);
  } else {
    Alert.alert(titulo, mensaje);
  }
}

// Pregunta Sí / No. Solo si el usuario acepta se ejecuta alConfirmar.
export function confirmar(titulo, mensaje, { textoNo = 'No', textoSi = 'Sí', destructivo = false, alConfirmar }) {
  if (esWeb) {
    if (window.confirm(`${titulo}\n\n${mensaje}`)) alConfirmar();
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: textoNo, style: 'cancel' },
    { text: textoSi, style: destructivo ? 'destructive' : 'default', onPress: alConfirmar },
  ]);
}
