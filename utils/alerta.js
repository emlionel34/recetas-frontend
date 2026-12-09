import { Alert as AlertNativo, Platform } from 'react-native';

// Avisos que funcionan en el celular y también en la versión web.
// Se usa igual que el Alert de React Native: Alert.alert(titulo, mensaje, botones).
// En la web, Alert.alert de React Native no muestra nada, por eso hace falta esto.
export const Alert = {
  alert: (titulo, mensaje, botones) => {
    if (Platform.OS !== 'web') {
      AlertNativo.alert(titulo, mensaje, botones);
      return;
    }

    const texto = mensaje ? `${titulo}\n\n${mensaje}` : titulo;

    // Con dos botones (por ejemplo Cancelar y Eliminar) se pide confirmación
    if (botones && botones.length > 1) {
      const accion = botones.find((boton) => boton.style !== 'cancel');

      if (window.confirm(texto) && accion && accion.onPress) {
        accion.onPress();
      }

      return;
    }

    window.alert(texto);
  },
};
