import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import AppTitle from './components/AppTitle';
import BuscadorRecetas from './components/BuscadorRecetas';
import LoginForm from './components/LoginForm';
import RecetasGrid from './components/RecetasGrid';
import RecipeForm from './components/RecipeForm';
import UserAdminPanel from './components/UserAdminPanel';
import { loginConServicio } from './services/loginSocial';
import {
  cambiarRolUsuarioApi,
  eliminarUsuarioApi,
  iniciarSesionApi,
  listarUsuariosApi,
  obtenerUsuarioActualApi,
  registrarseApi,
} from './services/sesionApi';
import {
  actualizarRecetaApi,
  aprobarRecetaApi,
  cambiarFavoritoApi,
  cargarDatosRecetas,
  crearRecetaApi,
  eliminarRecetaApi,
  type RecetaApp,
} from './services/recetasApi';
import { temas } from './theme';
import { Alert } from './utils/alerta';
import { buscarRecetas } from './utils/buscador';

interface Usuario {
  id_usuario: number;
  nombre: string;
  correo?: string;
  id_rol: 1 | 2 | 3;
}

interface UsuarioAdmin {
  id_usuario: number;
  nombre: string;
  correo?: string;
  id_rol: number;
}

export default function App() {
  const scrollRef = useRef<ScrollView>(null);

  const { width: anchoPantalla } = useWindowDimensions();
  const columnas = anchoPantalla >= 1100 ? 3 : anchoPantalla >= 700 ? 2 : 1;

  const [usuarioLogueado, setUsuarioLogueado] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [recetas, setRecetas] = useState<RecetaApp[]>([]);
  const [correo, setCorreo] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [cargando, setCargando] = useState(false);

  const [nombreReceta, setNombreReceta] = useState('');
  const [descripcionReceta, setDescripcionReceta] = useState('');
  const [ingredientesReceta, setIngredientesReceta] = useState('');
  const [imagenReceta, setImagenReceta] = useState('');
  const [mostrandoFormulario, setMostrandoFormulario] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const [recetaEditando, setRecetaEditando] = useState<RecetaApp | null>(null);
  const [mostrandoEdicion, setMostrandoEdicion] = useState(false);

  const [modoOscuro, setModoOscuro] = useState(true);
  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [actualizando, setActualizando] = useState(false);
  const [soloFavoritos, setSoloFavoritos] = useState(false);
  const [soloPendientes, setSoloPendientes] = useState(false);

  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [mostrandoUsuarios, setMostrandoUsuarios] = useState(false);

  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombreRegistro, setNombreRegistro] = useState('');

  const errorDeRed = (error: unknown) => {
    console.log(error);
    Alert.alert('Error', 'No se pudo conectar con el servidor');
  };

  const cargarDatos = async () => {
    try {
      const datos = await cargarDatosRecetas(token);
      if (datos.recetas) setRecetas(datos.recetas);
      if (datos.favoritosIds) setFavoritos(datos.favoritosIds);
    } catch (error) {
      console.log('ERROR AL CARGAR DATOS:', error);
    }
  };

  useEffect(() => {
    if (!token) return;
    cargarDatos();
    const reloj = setInterval(cargarDatos, 15000);
    return () => clearInterval(reloj);
  }, [token]);

  const actualizar = async () => {
    setActualizando(true);
    await cargarDatos();
    setActualizando(false);
  };

  const resultadoBusqueda = buscarRecetas<RecetaApp>(recetas, busqueda);

  const recetasFiltradas = resultadoBusqueda.exactas.filter(
    (receta) =>
      (!soloFavoritos || favoritos.includes(receta.id_receta)) &&
      (!soloPendientes || receta.aprobada === false)
  );

  const tema = modoOscuro ? temas.oscuro : temas.claro;

  const botonTema = (
    <TouchableOpacity
      style={styles.themeButton}
      onPress={() => setModoOscuro(!modoOscuro)}
    >
      <Text style={styles.themeButtonText}>
        {modoOscuro ? 'Modo claro' : 'Modo oscuro'}
      </Text>
    </TouchableOpacity>
  );

  const iniciarSesion = async () => {
    if (!correo || !contraseña) {
      Alert.alert('Error', 'Completá el correo y la contraseña');
      return;
    }
    try {
      setCargando(true);
      const { ok, datos } = await iniciarSesionApi(correo, contraseña);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo iniciar sesión');
        return;
      }
      if ([1, 2, 3].includes(datos.usuario.id_rol)) {
        setToken(datos.token);
        setUsuarioLogueado(datos.usuario);
      }
    } catch (error) {
      errorDeRed(error);
    } finally {
      setCargando(false);
    }
  };

  const registrarse = async () => {
    if (!nombreRegistro.trim() || !correo.trim() || !contraseña) {
      Alert.alert('Error', 'Completá nombre, correo y contraseña');
      return;
    }
    if (contraseña.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');
      return;
    }
    try {
      setCargando(true);
      const { ok, datos } = await registrarseApi(nombreRegistro, correo, contraseña);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo registrar');
        return;
      }
      Alert.alert('Éxito', 'Cuenta creada. Ya podés iniciar sesión');
      setNombreRegistro('');
      setContraseña('');
      setModoRegistro(false);
    } catch (error) {
      errorDeRed(error);
    } finally {
      setCargando(false);
    }
  };

  const finalizarLoginSocial = async (
    nuevoToken: string | null,
    errorDelServicio?: string | null
  ) => {
    try {
      setCargando(true);
      if (errorDelServicio || !nuevoToken) {
        Alert.alert('Error', errorDelServicio || 'No se pudo iniciar sesión');
        return;
      }
      const { ok, datos } = await obtenerUsuarioActualApi(nuevoToken);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo iniciar sesión');
        return;
      }
      setToken(nuevoToken);
      setUsuarioLogueado(datos.usuario);
    } catch (error) {
      errorDeRed(error);
    } finally {
      setCargando(false);
    }
  };

  const entrarConServicio = async (servicio: string) => {
    try {
      const { token: nuevoToken, error, cancelado, redirigiendo } =
        await loginConServicio(servicio);
      if (cancelado || redirigiendo) return;
      const tokenTexto = Array.isArray(nuevoToken) ? nuevoToken[0] ?? null : nuevoToken;
      const errorTexto = Array.isArray(error) ? error.join(', ') : error;
      await finalizarLoginSocial(tokenTexto, errorTexto);
    } catch (error) {
      errorDeRed(error);
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const parametros = new URLSearchParams(window.location.search);
    const tokenWeb = parametros.get('token');
    const errorWeb = parametros.get('error');
    if (!tokenWeb && !errorWeb) return;
    window.history.replaceState({}, '', window.location.pathname);
    finalizarLoginSocial(tokenWeb, errorWeb);
  }, []);

  const cerrarSesion = () => {
    setToken(null);
    setUsuarioLogueado(null);
    setRecetas([]);
    setFavoritos([]);
    setSoloFavoritos(false);
    setSoloPendientes(false);
    setCorreo('');
    setContraseña('');
  };

  const abrirUsuarios = async () => {
    try {
      const { ok, datos } = await listarUsuariosApi(token);
      if (!ok) {
        Alert.alert('Error', (datos as any).error || 'No se pudieron cargar los usuarios');
        return;
      }
      setUsuarios(datos);
      setMostrandoUsuarios(true);
    } catch (error) {
      errorDeRed(error);
    }
  };

  const cambiarRolUsuario = async (id_usuario: number, id_rol: number) => {
    try {
      const { ok, datos } = await cambiarRolUsuarioApi(token, id_usuario, id_rol);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo cambiar el rol');
        return;
      }
      setUsuarios(
        usuarios.map((u) => (u.id_usuario === id_usuario ? datos.usuario : u))
      );
    } catch (error) {
      errorDeRed(error);
    }
  };

  const eliminarUsuario = (usuario: UsuarioAdmin) => {
    Alert.alert(
      'Eliminar usuario',
      `¿Seguro que querés eliminar a ${usuario.nombre}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { ok, datos } = await eliminarUsuarioApi(token, usuario.id_usuario);
              if (!ok) {
                Alert.alert('Error', datos.error || 'No se pudo eliminar');
                return;
              }
              setUsuarios(usuarios.filter((u) => u.id_usuario !== usuario.id_usuario));
            } catch (error) {
              errorDeRed(error);
            }
          },
        },
      ]
    );
  };

  const toggleFavorito = async (receta: RecetaApp) => {
    const esFavorito = favoritos.includes(receta.id_receta);
    try {
      const { ok, datos } = await cambiarFavoritoApi(token, receta.id_receta, esFavorito);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo actualizar favoritos');
        return;
      }
      setFavoritos(
        esFavorito
          ? favoritos.filter((id) => id !== receta.id_receta)
          : [...favoritos, receta.id_receta]
      );
    } catch (error) {
      errorDeRed(error);
    }
  };

  const aprobarReceta = async (receta: RecetaApp) => {
    try {
      const { ok, datos } = await aprobarRecetaApi(token, receta.id_receta);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo aprobar la receta');
        return;
      }
      setRecetas(
        recetas.map((item) =>
          item.id_receta === datos.receta.id_receta ? datos.receta : item
        )
      );
      Alert.alert('Éxito', 'Receta aprobada');
    } catch (error) {
      errorDeRed(error);
    }
  };

  const crearReceta = async () => {
    if (!nombreReceta || !descripcionReceta) {
      Alert.alert('Error', 'Completá el nombre y la preparación');
      return;
    }
    try {
      const { ok, datos } = await crearRecetaApi(token, {
        nombre: nombreReceta,
        descripcion: descripcionReceta,
        ingredientes: ingredientesReceta,
        imagen: imagenReceta,
      });
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo crear la receta');
        return;
      }
      Alert.alert(
        'Éxito',
        usuarioLogueado?.id_rol === 3
          ? 'Receta creada correctamente'
          : 'Receta enviada. Un administrador tiene que aprobarla para que otros la vean'
      );
      setNombreReceta('');
      setDescripcionReceta('');
      setIngredientesReceta('');
      setImagenReceta('');
      setRecetas([datos.receta, ...recetas]);
      setMostrandoFormulario(false);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } catch (error) {
      errorDeRed(error);
    }
  };

  const editarReceta = (receta: RecetaApp) => {
    setRecetaEditando(receta);
    setMostrandoEdicion(true);
  };

  const actualizarReceta = async () => {
    if (!recetaEditando) return;
    if (!recetaEditando.nombre || !recetaEditando.descripcion) {
      Alert.alert('Error', 'Completá el nombre y la preparación');
      return;
    }
    try {
      const { ok, datos } = await actualizarRecetaApi(token, recetaEditando);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo actualizar');
        return;
      }
      setRecetas(
        recetas.map((receta) =>
          receta.id_receta === datos.receta.id_receta ? datos.receta : receta
        )
      );
      setRecetaEditando(null);
      setMostrandoEdicion(false);
      Alert.alert('Éxito', 'Receta actualizada correctamente');
    } catch (error) {
      errorDeRed(error);
    }
  };

  const eliminarReceta = async (receta: RecetaApp) => {
    try {
      const { ok, datos } = await eliminarRecetaApi(token, receta.id_receta);
      if (!ok) {
        Alert.alert('Error', datos.error || 'No se pudo eliminar la receta');
        return;
      }
      setRecetas(recetas.filter((item) => item.id_receta !== receta.id_receta));
      setFavoritos(favoritos.filter((id) => id !== receta.id_receta));
      Alert.alert('Éxito', 'Receta eliminada correctamente');
    } catch (error) {
      errorDeRed(error);
    }
  };

  if (usuarioLogueado) {
    const rol = usuarioLogueado.id_rol;
    const puedeCrear = rol === 2 || rol === 3;
    const puedeModificar = (receta: RecetaApp) =>
      rol === 3 || (rol === 2 && receta.id_usuario === usuarioLogueado.id_usuario);
    const tituloPanel: Record<1 | 2 | 3, string> = {
      1: 'Panel de Usuario',
      2: 'Panel de Cocinero',
      3: 'Panel de Administrador',
    };

    return (
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: tema.fondo }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        refreshControl={
          <RefreshControl refreshing={actualizando} onRefresh={actualizar} />
        }
      >
        <View
          style={[
            styles.container,
            { backgroundColor: tema.fondo, maxWidth: columnas === 1 ? 600 : 1200 },
          ]}
        >
          <StatusBar style={modoOscuro ? 'light' : 'dark'} />

          <View style={styles.columnaCentral}>
            {botonTema}
            <AppTitle tema={tema} />
            <Text style={[styles.subtitle, { color: tema.textoSuave }]}>
              Hola, {usuarioLogueado.nombre}
            </Text>

            <BuscadorRecetas
              busqueda={busqueda}
              setBusqueda={(valor: string | string[]) =>
                setBusqueda(Array.isArray(valor) ? String(valor[0] ?? '') : String(valor ?? ''))
              }
              resultado={resultadoBusqueda}
              tema={tema}
            />

            <Text style={[styles.homeText, { color: tema.texto }]}>
              {tituloPanel[rol]}
            </Text>

            <Text style={[styles.sectionTitle, { color: tema.texto }]}>
              {soloPendientes
                ? 'Posteos pendientes'
                : soloFavoritos
                ? 'Mis favoritos'
                : 'Recetas en tendencia'}
            </Text>

            {rol === 3 && (
              <TouchableOpacity
                style={styles.button}
                onPress={() =>
                  mostrandoUsuarios ? setMostrandoUsuarios(false) : abrirUsuarios()
                }
              >
                <Text style={styles.buttonText}>
                  {mostrandoUsuarios ? 'Ocultar usuarios' : 'Administrar usuarios'}
                </Text>
              </TouchableOpacity>
            )}

            {rol === 3 && mostrandoUsuarios && (
              <UserAdminPanel
                usuarios={usuarios}
                tema={tema}
                cambiarRolUsuario={cambiarRolUsuario}
                eliminarUsuario={eliminarUsuario}
              />
            )}

            {rol === 3 && (
              <TouchableOpacity
                style={[styles.button, styles.botonSeparado]}
                onPress={() => setSoloPendientes(!soloPendientes)}
              >
                <Text style={styles.buttonText}>
                  {soloPendientes
                    ? 'Ver todas las recetas'
                    : `Posteos pendientes (${recetas.filter((r) => r.aprobada === false).length})`}
                </Text>
              </TouchableOpacity>
            )}

            {soloFavoritos &&
              recetasFiltradas.length === 0 &&
              !resultadoBusqueda.hayBusqueda && (
                <Text style={[styles.subtitle, { color: tema.textoSuave }]}>
                  Todavía no tenés recetas favoritas
                </Text>
              )}
          </View>

          <RecetasGrid
            recetas={recetasFiltradas}
            columnas={columnas}
            tema={tema}
            favoritos={favoritos}
            rol={rol}
            mostrandoEdicion={mostrandoEdicion}
            recetaEditando={recetaEditando}
            setRecetaEditando={setRecetaEditando}
            setMostrandoEdicion={setMostrandoEdicion}
            editarReceta={editarReceta}
            actualizarReceta={actualizarReceta}
            eliminarReceta={eliminarReceta}
            puedeModificar={puedeModificar}
            toggleFavorito={toggleFavorito}
            aprobarReceta={aprobarReceta}
          />

          <View style={styles.columnaCentral}>
            {puedeCrear && !mostrandoFormulario && (
              <TouchableOpacity
                style={styles.button}
                onPress={() => setMostrandoFormulario(true)}
              >
                <Text style={styles.buttonText}>Crear receta</Text>
              </TouchableOpacity>
            )}

            {mostrandoFormulario && (
              <RecipeForm
                nombreReceta={nombreReceta}
                descripcionReceta={descripcionReceta}
                setNombreReceta={setNombreReceta}
                setDescripcionReceta={setDescripcionReceta}
                ingredientesReceta={ingredientesReceta}
                setIngredientesReceta={setIngredientesReceta}
                imagenReceta={imagenReceta}
                setImagenReceta={setImagenReceta}
                crearReceta={crearReceta}
                cerrarFormulario={() => setMostrandoFormulario(false)}
                tema={tema}
              />
            )}

            <View style={[styles.footer, { backgroundColor: tema.pie }]}>
              <TouchableOpacity
                style={styles.footerButton}
                onPress={() => setSoloFavoritos(!soloFavoritos)}
              >
                <Text style={styles.footerButtonText}>
                  {soloFavoritos ? 'Ver todas' : 'Mis favoritos'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.footerButton, styles.footerButtonSalir]}
                onPress={cerrarSesion}
              >
                <Text style={styles.footerButtonText}>Cerrar sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tema.fondo }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={[styles.container, { backgroundColor: tema.fondo }]}>
        <StatusBar style={modoOscuro ? 'light' : 'dark'} />
        {botonTema}
        <LoginForm
          modoRegistro={modoRegistro}
          setModoRegistro={setModoRegistro}
          nombreRegistro={nombreRegistro}
          setNombreRegistro={setNombreRegistro}
          correo={correo}
          setCorreo={setCorreo}
          contraseña={contraseña}
          setContraseña={setContraseña}
          cargando={cargando}
          onEnviar={modoRegistro ? registrarse : iniciarSesion}
          onEntrarConServicio={entrarConServicio}
          tema={tema}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    backgroundColor: '#1e1e1e',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
    paddingTop: 60,
  },
  columnaCentral: {
    width: '100%',
    maxWidth: 600,
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#bbbbbb',
    marginBottom: 35,
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#e67e22',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  botonSeparado: {
    marginBottom: 18,
  },
  themeButton: {
    alignSelf: 'center',
    backgroundColor: '#e67e22',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginBottom: 20,
  },
  themeButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  footer: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 24,
    marginTop: 25,
  },
  footerButton: {
    flex: 1,
    backgroundColor: '#e67e22',
    paddingVertical: 13,
    borderRadius: 20,
    alignItems: 'center',
  },
  footerButtonSalir: {
    backgroundColor: '#C0392B',
  },
  footerButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  homeText: {
    color: '#ffffff',
    fontSize: 18,
    marginBottom: 20,
  },
  sectionTitle: {
    width: '100%',
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
  },
});