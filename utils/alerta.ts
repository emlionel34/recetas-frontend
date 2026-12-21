import { Alert as AlertNativo, Platform } from 'react-native';

export interface BotonAlerta {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

// Alert multiplataforma (nativo y web).
export const Alert = {
  alert: (titulo: string, mensaje?: string, botones?: BotonAlerta[]) => {
    if (Platform.OS !== 'web') {
      AlertNativo.alert(titulo, mensaje, botones);
      return;
    }

    const texto = mensaje ? `${titulo}\n\n${mensaje}` : titulo;

    // Confirmación cuando hay más de un botón.
    if (botones && botones.length > 1) {
      const accion = botones.find((boton) => boton.style !== 'cancel');

      if (window.confirm(texto) && accion?.onPress) {
        accion.onPress();
      }

      return;
    }

    window.alert(texto);
  },
};