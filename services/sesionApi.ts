import { pedir } from './api';

export interface UsuarioSesion {
  id_usuario: number;
  nombre: string;
  correo?: string;
  id_rol: 1 | 2 | 3;
}

export interface UsuarioAdminApi {
  id_usuario: number;
  nombre: string;
  correo?: string;
  id_rol: number;
}

export const iniciarSesionApi = (correo: string, contraseña: string) =>
  pedir<{
    error?: string;
    token: string;
    usuario: UsuarioSesion;
  }>('/api/auth/login', {
    metodo: 'POST',
    cuerpo: { correo, contraseña },
  });

export const registrarseApi = (
  nombre: string,
  correo: string,
  contraseña: string
) =>
  pedir<{ error?: string }>('/api/auth/register', {
    metodo: 'POST',
    cuerpo: { nombre, correo, contraseña },
  });

export const obtenerUsuarioActualApi = (token: string) =>
  pedir<{
    error?: string;
    usuario: UsuarioSesion;
  }>('/api/auth/me', { token });

export const listarUsuariosApi = (token: string | null) =>
  pedir<UsuarioAdminApi[] & { error?: string }>('/api/users', { token });

export const cambiarRolUsuarioApi = (
  token: string | null,
  id_usuario: number,
  id_rol: number
) =>
  pedir<{
    error?: string;
    usuario: UsuarioAdminApi;
  }>(`/api/users/${id_usuario}/rol`, {
    metodo: 'PUT',
    token,
    cuerpo: { id_rol },
  });

export const eliminarUsuarioApi = (
  token: string | null,
  id_usuario: number
) =>
  pedir<{ error?: string }>(`/api/users/${id_usuario}`, {
    metodo: 'DELETE',
    token,
  });