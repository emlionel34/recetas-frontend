import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { API_URL } from '../config';

// Inicia sesión con un servicio externo (por ahora, 'discord').
//
// Cómo funciona:
//  1. Se abre el navegador en la dirección de nuestro servidor.
//  2. El servidor manda al usuario al servicio (Discord) para que autorice.
//  3. El servidor verifica quién es y vuelve a la app con un token.
//
// Devuelve { token }, { error } o { cancelado: true }.
export const loginConServicio = async (servicio) => {
  // Dirección para volver a la app (cambia según se use Expo Go o el APK)
  const volver = Linking.createURL('auth');

  const direccion =
    `${API_URL}/api/auth/${servicio}?app_redirect=${encodeURIComponent(volver)}`;

  const resultado = await WebBrowser.openAuthSessionAsync(direccion, volver);

  if (resultado.type !== 'success') {
    return { cancelado: true };
  }

  const { token, error } = Linking.parse(resultado.url).queryParams || {};

  return { token, error };
};
