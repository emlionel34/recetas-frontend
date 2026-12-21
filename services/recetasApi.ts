import { pedir } from './api';
import type { Receta } from '../utils/buscador';

export interface RecetaApp extends Receta {
  id_receta: number;
  descripcion?: string;
  id_usuario?: number;
}

// Carga recetas y favoritos del usuario.
export const cargarDatosRecetas = async (token: string | null) => {
  const recetasRespuesta = await pedir<RecetaApp[]>('/api/recipes', { token });
  const favoritosRespuesta = await pedir<RecetaApp[]>('/api/favorites', { token });

  return {
    recetas: recetasRespuesta.ok && Array.isArray(recetasRespuesta.datos)
      ? recetasRespuesta.datos
      : null,
    favoritosIds: favoritosRespuesta.ok && Array.isArray(favoritosRespuesta.datos)
      ? favoritosRespuesta.datos.map((r) => r.id_receta)
      : null,
  };
};

// Cambia estado de favorito en el backend.
export const cambiarFavoritoApi = (
  token: string | null,
  id_receta: number,
  esFavorito: boolean
) =>
  esFavorito
    ? pedir<{ error?: string }>(`/api/favorites/${id_receta}`, {
        metodo: 'DELETE',
        token,
      })
    : pedir<{ error?: string }>('/api/favorites', {
        metodo: 'POST',
        token,
        cuerpo: { id_receta },
      });

export const aprobarRecetaApi = (token: string | null, id_receta: number) =>
  pedir<{ error?: string; receta: RecetaApp }>(`/api/recipes/${id_receta}/aprobar`, {
    metodo: 'PUT',
    token,
  });

export const crearRecetaApi = (
  token: string | null,
  cuerpo: {
    nombre: string;
    descripcion: string;
    ingredientes: string;
    imagen: string;
  }
) =>
  pedir<{ error?: string; receta: RecetaApp }>('/api/recipes', {
    metodo: 'POST',
    token,
    cuerpo,
  });

export const actualizarRecetaApi = (
  token: string | null,
  receta: RecetaApp
) =>
  pedir<{ error?: string; receta: RecetaApp }>(`/api/recipes/${receta.id_receta}`, {
    metodo: 'PUT',
    token,
    cuerpo: {
      nombre: receta.nombre,
      descripcion: receta.descripcion,
      ingredientes: receta.ingredientes,
      imagen: receta.imagen,
    },
  });

export const eliminarRecetaApi = (token: string | null, id_receta: number) =>
  pedir<{ error?: string }>(`/api/recipes/${id_receta}`, {
    metodo: 'DELETE',
    token,
  });