# Aplicación de Recetas

Proyecto final. Aplicación móvil y web para ver, buscar y administrar recetas de cocina, con tres tipos de usuario y acceso con correo o con servicios externos.

## Tecnologías

| Parte | Tecnología |
|---|---|
| App (frontend) | React Native + Expo (TypeScript) |
| Servidor (backend) | Node.js + Express (API REST) |
| Base de datos | PostgreSQL, alojada en Supabase |
| Autenticación | JWT (token de 2 horas), bcrypt para contraseñas y OAuth2 para Google, GitHub y Discord |

## Dónde está cada pieza

| Pieza | Dónde está |
|---|---|
| Base de datos | Supabase |
| Servidor (API) | Render |
| App en el celular | APK de Android para instalar (EAS CLI); Expo Go para probar |
| App en la computadora | Versión web (Expo para web), publicada en Netlify |

La app (en el celular o en el navegador) se conecta por internet al servidor y este a la base, así que funciona desde cualquier red sin depender de la computadora de desarrollo. Como el servidor no guarda sesiones (cada pedido lleva su token), varios usuarios pueden usarlo a la vez desde distintos dispositivos. El plan gratuito de Render se duerme tras unos minutos sin uso: el primer pedido puede tardar hasta un minuto.

## Roles y permisos

| Rol | id_rol | Permisos |
|---|---|---|
| Usuario | 1 | Ver y buscar recetas aprobadas, marcar favoritas, descargar el PDF de una receta |
| Cocinero | 2 | Lo anterior + crear recetas (quedan **pendientes** hasta que un administrador las apruebe), editar y eliminar **solo las suyas** |
| Administrador | 3 | Todo lo anterior + aprobar recetas, editar/eliminar cualquier receta y administrar usuarios (cambiar rol, eliminar) |

Quien se registra siempre queda con rol 1, sea por correo o por un servicio externo. Solo un administrador puede cambiar roles.

## Funciones

- Inicio de sesión con correo y contraseña, o con Google, GitHub y Discord (OAuth2).
- Registro de usuarios con validaciones.
- Recetas con nombre, ingredientes, preparación e imagen opcional (por enlace; si no hay, se muestra el logo).
- Modal de lectura completa en tarjetas largas, con scroll ajustado en móvil y botón de cierre fijo.
- Moderación: la receta de un cocinero la ve solo su autor y los administradores hasta que se aprueba.
- Buscador con sugerencias mientras se escribe, corrección de errores de tipeo ("¿Quisiste decir...?"), recetas relacionadas y aviso cuando no hay resultados.
- Versión web para la computadora, con las recetas en varias columnas en pantallas anchas.
- Los datos se actualizan solos cada 15 segundos: lo que hace un usuario (por ejemplo, el administrador aprobando una receta) lo ve otro en su dispositivo sin volver a entrar.
- Favoritos guardados en la base de datos.
- Descarga de la receta en PDF (con `expo-print` y `expo-sharing` en nativo, e impresión con fallback en pestaña nueva para navegadores web/móviles).
- Modo claro y oscuro (estado y alternador en `App.tsx`, paletas en `theme.ts`), y diseño adaptable a distintos tamaños de pantalla.
- Panel de administración de usuarios.

## Estructura del proyecto

```text
ProyectoFinalRecetas/
├── backend/                      Servidor (en Render)
│   ├── server.js                 Arranca Express y registra las rutas
│   ├── config/db.js              Conexión a PostgreSQL (Supabase o local)
│   ├── config/origenes.js        Direcciones de la versión web permitidas
│   ├── middleware/auth.js        verificarToken y verificarRol
│   ├── middleware/cors.js        Permite que la versión web use la API
│   ├── routes/                   auth, recipes, favorites, users, oauth
│   └── controllers/              authController, recipeController,
│                                 favoriteController, userController,
│                                 oauthController
└── fronted/                      App móvil y web (Expo + TypeScript)
    ├── App.tsx                   Estado, acciones, cambio de tema y pantallas
    ├── config.ts                 Dirección del servidor
    ├── theme.ts                  Colores del modo claro y oscuro
    ├── eas.json                  Perfiles de compilación para EAS Build
    ├── services/                 sesionApi.ts (sesión y auth),
    │                             recetasApi.ts (recetas, favoritos y usuarios)
    │                             y loginSocial.ts (acceso con servicios externos)
    ├── utils/                    recetaPdf.ts (PDF + fallback web),
    │                             buscador.ts (búsqueda con tolerancia a errores),
    │                             alerta.ts (avisos para celular y web)
    ├── components/               LoginForm, RecipeCard, RecipeForm,
    │                             RecipeEditForm, UserAdminPanel, AppTitle,
    │                             BuscadorRecetas
    └── assets/                   Logo e íconos