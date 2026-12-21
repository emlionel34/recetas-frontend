import { StyleSheet, View } from 'react-native';

import RecipeCard from './RecipeCard';
import RecipeEditForm from './RecipeEditForm';
import type { RecetaApp } from '../services/recetasApi';

interface RecetasGridProps {
  recetas: RecetaApp[];
  columnas: number;
  tema: any;
  favoritos: number[];
  rol: number;
  mostrandoEdicion: boolean;
  recetaEditando: RecetaApp | null;
  setRecetaEditando: (receta: RecetaApp | null) => void;
  setMostrandoEdicion: (valor: boolean) => void;
  editarReceta: (receta: RecetaApp) => void;
  actualizarReceta: () => void;
  eliminarReceta: (receta: RecetaApp) => void;
  puedeModificar: (receta: RecetaApp) => boolean;
  toggleFavorito: (receta: RecetaApp) => void;
  aprobarReceta: (receta: RecetaApp) => void;
}

// Grilla de tarjetas y edición inline.
export default function RecetasGrid({
  recetas,
  columnas,
  tema,
  favoritos,
  rol,
  mostrandoEdicion,
  recetaEditando,
  setRecetaEditando,
  setMostrandoEdicion,
  editarReceta,
  actualizarReceta,
  eliminarReceta,
  puedeModificar,
  toggleFavorito,
  aprobarReceta,
}: RecetasGridProps) {
  return (
    <View style={[styles.rejilla, columnas > 1 && { columnGap: 16 }]}>
      {recetas.map((receta) => (
        <View
          key={receta.id_receta}
          style={{ width: columnas === 1 ? '100%' : `${100 / columnas - 2}%` }}
        >
          {mostrandoEdicion &&
          recetaEditando &&
          recetaEditando.id_receta === receta.id_receta ? (
            <RecipeEditForm
              receta={recetaEditando}
              tema={tema}
              setReceta={setRecetaEditando}
              guardarCambios={actualizarReceta}
              cancelar={() => {
                setRecetaEditando(null);
                setMostrandoEdicion(false);
              }}
            />
          ) : (
            <RecipeCard
              receta={receta}
              editarReceta={editarReceta}
              eliminarReceta={eliminarReceta}
              puedeModificar={puedeModificar(receta)}
              esFavorito={favoritos.includes(receta.id_receta)}
              toggleFavorito={toggleFavorito}
              esAdmin={rol === 3}
              aprobarReceta={aprobarReceta}
              tema={tema}
            />
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rejilla: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});