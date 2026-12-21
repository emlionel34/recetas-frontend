import { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { temas } from '../theme';
import { descargarPdf } from '../utils/recetaPdf';
import type { Receta } from '../utils/buscador';

const COLORES = ['#F8D9B0', '#F5C6A5', '#D9E8C4', '#F2D7D5', '#E8DAB2'];
const LINEAS_RECORTADAS = 3;

const esLargo = (texto?: string): boolean =>
  Boolean(texto) && (texto!.length > 140 || texto!.split('\n').length > 3);

interface TemaTarjeta {
  tarjeta: string;
  tarjetaTexto: string;
  tarjetaDescripcion: string;
}

interface RecipeCardProps {
  receta: Receta & { descripcion?: string; id_receta?: number };
  editarReceta: (receta: any) => void;
  eliminarReceta: (receta: any) => void;
  puedeModificar: boolean;
  esFavorito: boolean;
  toggleFavorito: (receta: any) => void;
  esAdmin: boolean;
  aprobarReceta: (receta: any) => void;
  tema?: TemaTarjeta;
}

export default function RecipeCard({
  receta,
  editarReceta,
  eliminarReceta,
  puedeModificar,
  esFavorito,
  toggleFavorito,
  esAdmin,
  aprobarReceta,
  tema = temas.oscuro,
}: RecipeCardProps) {
  const { height: altoPantalla } = useWindowDimensions();
  const [falloImagen, setFalloImagen] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const mostrarFoto = Boolean(receta.imagen) && !falloImagen;
  const hayMas = esLargo(receta.ingredientes) || esLargo(receta.descripcion);
  const colorRespaldo = COLORES[Number(receta.id_receta ?? receta.id ?? 0) % COLORES.length];
  const altoMaximoModal = Math.round(altoPantalla * 0.84);

  useEffect(() => {
    setFalloImagen(false);
  }, [receta.imagen]);

  return (
    <>
      <View style={[styles.card, { backgroundColor: tema.tarjeta }]}>
        <View>
          {mostrarFoto ? (
            <Image
              source={{ uri: receta.imagen }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setFalloImagen(true)}
            />
          ) : (
            <View style={[styles.image, { backgroundColor: colorRespaldo }]}>
              <Image
                source={require('../assets/logo.png')}
                style={styles.logoRespaldo}
                resizeMode="contain"
              />
              {receta.imagen && falloImagen ? (
                <Text style={styles.avisoImagen}>No se pudo cargar la imagen</Text>
              ) : null}
            </View>
          )}

          <TouchableOpacity
            style={styles.heartButton}
            onPress={() => toggleFavorito(receta)}
          >
            <Text style={styles.heart}>{esFavorito ? '♥' : '♡'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {receta.aprobada === false && (
            <Text style={styles.badge}>Pendiente de aprobación</Text>
          )}

          <Text style={[styles.title, { color: tema.tarjetaTexto }]}>
            {receta.nombre}
          </Text>

          {receta.ingredientes ? (
            <View>
              <Text style={[styles.label, { color: tema.tarjetaTexto }]}>
                Ingredientes
              </Text>
              <Text
                style={[styles.description, { color: tema.tarjetaDescripcion }]}
                numberOfLines={LINEAS_RECORTADAS}
              >
                {receta.ingredientes}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: tema.tarjetaTexto }]}>
            Preparación
          </Text>
          <Text
            style={[styles.description, { color: tema.tarjetaDescripcion }]}
            numberOfLines={LINEAS_RECORTADAS}
          >
            {receta.descripcion}
          </Text>

          {hayMas && (
            <TouchableOpacity onPress={() => setModalVisible(true)}>
              <Text style={styles.verMas}>Ver más</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.pdfButton}
            onPress={() => descargarPdf(receta)}
          >
            <Text style={styles.buttonText}>Descargar PDF</Text>
          </TouchableOpacity>

          {esAdmin && receta.aprobada === false && (
            <TouchableOpacity
              style={styles.approveButton}
              onPress={() => aprobarReceta(receta)}
            >
              <Text style={styles.buttonText}>Aprobar receta</Text>
            </TouchableOpacity>
          )}

          {puedeModificar && (
            <View style={styles.buttons}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => editarReceta(receta)}
              >
                <Text style={styles.buttonText}>Editar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => eliminarReceta(receta)}
              >
                <Text style={styles.buttonText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: tema.tarjeta, maxHeight: altoMaximoModal },
            ]}
          >
            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
              bounces={false}
              overScrollMode="never"
              nestedScrollEnabled={true}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
            >
              {mostrarFoto ? (
                <Image
                  source={{ uri: receta.imagen }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
              ) : null}

              <Text style={[styles.title, { color: tema.tarjetaTexto }]}>
                {receta.nombre}
              </Text>

              {receta.ingredientes ? (
                <View>
                  <Text style={[styles.label, { color: tema.tarjetaTexto }]}>
                    Ingredientes
                  </Text>
                  <Text style={[styles.description, { color: tema.tarjetaDescripcion }]}>
                    {receta.ingredientes}
                  </Text>
                </View>
              ) : null}

              <Text style={[styles.label, { color: tema.tarjetaTexto }]}>
                Preparación
              </Text>
              <Text style={[styles.description, { color: tema.tarjetaDescripcion }]}>
                {receta.descripcion}
              </Text>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.buttonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 18,
    marginBottom: 18,
    overflow: 'hidden',
    elevation: 4,
  },
  image: {
    width: '100%',
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoRespaldo: {
    width: 90,
    height: 90,
    opacity: 0.9,
  },
  heartButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: {
    fontSize: 24,
    color: '#e74c3c',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 21,
    fontWeight: 'bold',
    marginBottom: 7,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 2,
  },
  verMas: {
    color: '#e67e22',
    fontWeight: 'bold',
    fontSize: 15,
    marginTop: 8,
  },
  avisoImagen: {
    position: 'absolute',
    bottom: 6,
    color: '#7a5a3a',
    fontSize: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F5B041',
    color: '#4A3000',
    fontWeight: 'bold',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 8,
  },
  approveButton: {
    backgroundColor: '#27AE60',
    padding: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  pdfButton: {
    backgroundColor: '#2E86C1',
    padding: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
  },
  description: {
    fontSize: 15,
    lineHeight: 21,
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#E67E22',
    padding: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#C0392B',
    padding: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
  },
  modalScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  modalScrollContent: {
    paddingBottom: 8,
  },
  modalImage: {
    width: '100%',
    height: 240,
    borderRadius: 12,
    marginBottom: 14,
  },
  closeButton: {
    backgroundColor: '#E67E22',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
});