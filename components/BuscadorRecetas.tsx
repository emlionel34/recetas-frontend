import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { temas } from '../theme';
import type { Receta, ResultadoBusqueda } from '../utils/buscador';

const MAXIMO_SUGERENCIAS = 5;

interface TemaBuscador {
  tarjeta: string;
  tarjetaTexto: string;
  textoSuave: string;
  borde?: string;
}

interface BuscadorRecetasProps {
  busqueda: string;
  setBusqueda: (valor: string) => void;
  resultado: ResultadoBusqueda<Receta>;
  tema?: TemaBuscador;
}

export default function BuscadorRecetas({
  busqueda,
  setBusqueda,
  resultado,
  tema = temas.oscuro,
}: BuscadorRecetasProps) {
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const contenedorRef = useRef<View>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { exactas, relacionadas, hayBusqueda, correccion } = resultado;

  const sugerencias = (exactas.length > 0 ? exactas : relacionadas).slice(0, MAXIMO_SUGERENCIAS);
  const sinCoincidencias = hayBusqueda && exactas.length === 0 && relacionadas.length === 0;

  // Cierra sugerencias al hacer clic fuera en web.
  useEffect(() => {
    if (Platform.OS !== 'web' || !mostrarSugerencias) return;

    const manejarClickFuera = (event: MouseEvent) => {
      const nodo = contenedorRef.current as unknown as {
        contains?: (target: EventTarget | null) => boolean;
      } | null;

      if (nodo?.contains && !nodo.contains(event.target)) {
        setMostrarSugerencias(false);
      }
    };

    document.addEventListener('pointerdown', manejarClickFuera);
    return () => document.removeEventListener('pointerdown', manejarClickFuera);
  }, [mostrarSugerencias]);

  useEffect(() => {
    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  const elegir = (nombre: string) => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    setBusqueda(nombre);
    setMostrarSugerencias(false);
  };

  const manejarBlur = () => {
    if (Platform.OS === 'web') return;
    blurTimerRef.current = setTimeout(() => {
      setMostrarSugerencias(false);
    }, 150);
  };

  return (
    <View ref={contenedorRef} style={styles.contenedor}>
      <View style={styles.barraFila}>
        <Text style={styles.iconoLupa}>🔍</Text>

        <TextInput
          style={styles.input}
          placeholder="Buscar recetas..."
          placeholderTextColor="#999"
          value={busqueda}
          onFocus={() => {
            if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
            if (busqueda.trim().length > 0) {
              setMostrarSugerencias(true);
            }
          }}
          onChangeText={(texto) => {
            setBusqueda(texto);
            setMostrarSugerencias(texto.trim().length > 0);
          }}
          onBlur={manejarBlur}
          onSubmitEditing={() => setMostrarSugerencias(false)}
        />

        {busqueda.length > 0 && (
          <TouchableOpacity
            onPress={() => elegir('')}
            style={styles.botonLimpiar}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.textoLimpiar}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {mostrarSugerencias && hayBusqueda && sugerencias.length > 0 && (
        <View
          style={[
            styles.desplegable,
            {
              backgroundColor: tema.tarjeta,
              borderColor: tema.borde || '#d9cdbb',
            },
          ]}
        >
          {sugerencias.map((receta, index) => {
            const esUltimo = index === sugerencias.length - 1;
            const clave = receta.id_receta ?? receta.id ?? index;
            return (
              <TouchableOpacity
                key={clave}
                style={[
                  styles.itemDesplegable,
                  { borderBottomColor: tema.borde || '#e5dccf' },
                  esUltimo && styles.sinBordeInferior,
                ]}
                onPress={() => elegir(receta.nombre || '')}
              >
                <Text style={styles.itemLupa}>🔎</Text>
                <Text
                  numberOfLines={1}
                  style={[styles.itemTexto, { color: tema.tarjetaTexto }]}
                >
                  {receta.nombre}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {hayBusqueda && correccion && exactas.length === 0 && (
        <TouchableOpacity
          onPress={() => elegir(correccion.nombre || '')}
          style={styles.avisoFila}
        >
          <Text style={[styles.aviso, { color: tema.textoSuave }]}>
            ¿Quisiste decir <Text style={styles.destacado}>{correccion.nombre}</Text>?
          </Text>
        </TouchableOpacity>
      )}

      {sinCoincidencias && (
        <View
          style={[
            styles.sinResultados,
            {
              backgroundColor: tema.tarjeta,
              borderColor: tema.borde || '#d9cdbb',
            },
          ]}
        >
          <Text style={[styles.sinResultadosTitulo, { color: tema.tarjetaTexto }]}>
            No existe esta receta
          </Text>
          <Text style={[styles.aviso, { color: tema.textoSuave }]}>
            Probá con otro nombre o borrá la búsqueda para ver todas.
          </Text>
        </View>
      )}

      {hayBusqueda && exactas.length > 0 && !mostrarSugerencias && (
        <Text style={[styles.aviso, { color: tema.textoSuave }]}>
          {exactas.length === 1 ? '1 resultado' : `${exactas.length} resultados`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    width: '100%',
    marginBottom: 12,
    zIndex: 50,
    position: 'relative',
  },

  barraFila: {
    width: '100%',
    height: 48,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d9cdbb',
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  iconoLupa: {
    fontSize: 15,
    marginRight: 8,
  },

  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#222222',
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingVertical: 0,
    ...(Platform.OS === 'web'
      ? ({
          outlineStyle: 'none',
          outlineWidth: 0,
          boxShadow: 'none',
        } as Record<string, string | number>)
      : {}),
  },

  botonLimpiar: {
    paddingLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoLimpiar: {
    fontSize: 15,
    color: '#666666',
    fontWeight: 'bold',
  },

  desplegable: {
    width: '100%',
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({
          position: 'absolute',
          top: 52,
          left: 0,
          right: 0,
          zIndex: 999,
          boxShadow: '0 8px 20px rgba(0, 0, 0, 0.35)',
        } as Record<string, string | number>)
      : {}),
  },

  itemDesplegable: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },

  sinBordeInferior: {
    borderBottomWidth: 0,
  },

  itemLupa: {
    fontSize: 13,
    marginRight: 10,
    opacity: 0.75,
  },

  itemTexto: {
    flex: 1,
    fontSize: 15,
  },

  avisoFila: {
    marginTop: 6,
  },

  aviso: {
    fontSize: 14,
    marginTop: 6,
  },

  destacado: {
    color: '#e67e22',
    fontWeight: 'bold',
  },

  sinResultados: {
    width: '100%',
    marginTop: 8,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },

  sinResultadosTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});