# Sistema de gestión de personal

Proyecto académico para registrar y consultar personas, administrar sus teléfonos y perfiles en redes sociales, autenticar usuarios y generar reportes PDF. Está compuesto por tres microservicios Node.js/Express y una aplicación web/móvil hecha con Expo y React Native.

> **Estado de esta documentación:** describe el código revisado en las ramas indicadas y los resultados de pruebas registrados. No sustituye la configuración de secretos en los servicios de despliegue. No se incluyen credenciales reales.

Repositorio backend: [Anita023/Trabajo_Final](https://github.com/Anita023/Trabajo_Final)

Repositorio frontend: [Anita023/frontend-personal](https://github.com/Anita023/frontend-personal)

## 1. Título y descripción del proyecto

El sistema separa responsabilidades para que cada servicio tenga un propósito definido:

- **Autenticación:** registro, inicio de sesión, verificación de correo, sesión JWT e inicio de OAuth con Google y Facebook.
- **Gestión:** operaciones CRUD protegidas para personas, teléfonos, redes sociales y perfiles sociales.
- **Reportes:** obtiene datos del servicio de gestión con el JWT del usuario y devuelve un documento PDF.
- **Frontend:** interfaz Expo Router que consume las tres APIs y presenta las pantallas de acceso, gestión y reportes.

Los servicios backend se mantienen en ramas distintas del repositorio backend. La aplicación frontend vive en un repositorio separado.

## 2. Objetivos generales y específicos

### Objetivo general

Construir una aplicación académica para administrar información de personal con servicios separados, autenticación de usuarios e informes descargables.

### Objetivos específicos

1. Permitir registrar una cuenta, verificar el correo e iniciar sesión.
2. Proteger las operaciones de gestión y reportes con tokens JWT.
3. Administrar datos personales, teléfonos y perfiles en redes sociales.
4. Generar un PDF con información de personas activas.
5. Integrar una interfaz web y móvil usando React Native y Expo.
6. Aplicar validaciones, separación por capas y controles de seguridad acordes con el código implementado.

## 3. Tecnologías utilizadas y versiones reales

Las versiones de dependencias corresponden a las instaladas/resueltas en los proyectos revisados. Los `package.json` usan rangos para varias de ellas; por eso se recomienda conservar también el `package-lock.json`.

| Componente | Tecnología y versiones |
|---|---|
| Runtime local revisado | Node.js `24.22.0`, npm `11.19.1` |
| Requisito de referencia del proyecto | Node.js `20.12` o superior; los `package.json` no fijan `engines.node` |
| Backend de autenticación | Express `5.3.0`, `postgres` `4.2.0`, `bcryptjs` `3.0.3`, `jsonwebtoken` `9.0.3`, `google-auth-library` `11.3.4`, `@emailjs/nodejs` `5.0.2`, `cors` `2.8.6`, `cookie-parser` `1.4.7`, `express-rate-limit` `8.7.5`, `dotenv` `18.0.10` |
| Backend de gestión | Express `5.3.0`, `postgres` `4.1.1`, `jsonwebtoken` `9.0.3`, `cors` `2.8.6`, `dotenv` `18.0.10` |
| Backend de reportes | Express `5.3.0`, `pdfkit` `0.21.0`, `jsonwebtoken` `9.0.3`, `cors` `2.8.6`, `dotenv` `18.0.10` |
| Frontend | Expo `58.1.1`, Expo Router `58.0.34`, React `19.3.0`, React Native `0.88.1`, React Native Web `0.21.4`, Axios `1.22.0`, Expo Crypto `58.0.9`, Expo Secure Store `58.0.3`, Expo Web Browser `58.1.0` |
| Base de datos | PostgreSQL administrado en Supabase; conexión desde Node mediante `postgres` |
| Publicación | Render para APIs y Vercel para frontend web |

Node.js `24.22.0` fue el runtime local observado durante la revisión; no significa que Render use esa misma versión. Configura el runtime del proveedor según la versión compatible con las dependencias.

## 4. Arquitectura de los tres microservicios

1. El frontend envía credenciales a autenticación y recibe un JWT tras un inicio de sesión correcto.
2. El frontend adjunta `Authorization: Bearer <JWT>` a las solicitudes de gestión y reportes.
3. Gestión valida el JWT y consulta el esquema `personal_management` de PostgreSQL.
4. Reportes valida el mismo tipo de JWT y solicita `GET /api/usuarios/completo` a gestión por HTTPS, reenviando el token. Reportes no tiene conexión propia a PostgreSQL.
5. Autenticación accede al esquema `authentication`; utiliza EmailJS para el envío de códigos y los proveedores OAuth configurados para Google y Facebook.

El backend no usa Supabase Auth: la autenticación de cuentas se implementa en el microservicio de autenticación.

## 5. Diagrama de arquitectura

```mermaid
flowchart LR
    P[Persona usuaria] --> FE[Frontend Expo / React Native]
    FE -->|Registro, login y OAuth| AUTH[Microservicio de autenticación]
    FE -->|Bearer JWT / CRUD| MGMT[Microservicio de gestión]
    FE -->|Bearer JWT / PDF| REP[Microservicio de reportes]
    AUTH -->|SQL sobre TLS| DBA[(Supabase PostgreSQL<br/>authentication)]
    MGMT -->|SQL sobre TLS| DBM[(Supabase PostgreSQL<br/>personal_management)]
    REP -->|HTTPS + Bearer JWT| MGMT
    AUTH --> EMAIL[EmailJS]
    AUTH --> GOOGLE[Google OAuth 2.0]
    AUTH --> FACEBOOK[Facebook OAuth 2.0]
```

## 6. Organización de las ramas de GitHub

El repositorio backend organiza los servicios en ramas independientes:

| Rama | Contenido |
|---|---|
| `main` | README general, scripts SQL y colección Postman. |
| `srv-autenticacion` | Código del servicio de autenticación; revisión local en el commit `e87f2c9`. |
| `srv-gestion` | Código del servicio de gestión; revisión local en el commit `445d87f`. |
| `srv-reportes` | Código del servicio de reportes; revisión local en el commit `3b1f6c9`. |

El frontend está en el repositorio separado y su rama revisada es `main`. No se deben fusionar las ramas de servicios como si fueran una única aplicación: cada rama corresponde a una configuración de servicio independiente.

## 7. Estructura de carpetas de cada servicio

Árbol resumido de las carpetas relevantes inspeccionadas:

```text
backend-autenticacion/
├── migrations/
├── src/
│   ├── config/          # CORS y conexión
│   ├── controllers/     # Adaptación de HTTP a servicios
│   ├── errors/
│   ├── middlewares/     # JWT, límites OAuth y encabezados
│   ├── models/
│   ├── repositories/    # Consultas PostgreSQL
│   ├── routes/
│   ├── services/        # Login, correo y OAuth
│   ├── strategies/      # Google y Facebook
│   ├── utils/
│   └── validators/
└── test/

backend-gestion/
└── src/
    ├── config/
    ├── controllers/
    ├── errors/
    ├── middlewares/
    ├── models/
    ├── repositories/
    ├── routes/
    ├── services/
    └── validators/

backend-personal/        # Rama srv-reportes
└── src/
    ├── clients/         # Cliente HTTP de gestión
    ├── config/
    ├── controllers/
    ├── errors/
    ├── middlewares/
    ├── routes/
    ├── services/
    └── utils/           # Generación PDF

frontend-personal/
├── app/                 # Rutas Expo Router
├── components/
├── context/
├── services/
├── utils/
└── assets/
```

El código real de reportes se encuentra en la carpeta local `backend-personal`, en la rama `srv-reportes`; no existe una carpeta local llamada `backend-reportes`.

## 8. Requisitos previos de instalación

- Git.
- Node.js `20.12` o superior y npm. La ejecución local documentada en esta revisión se hizo con Node.js `24.22.0`.
- Acceso a Supabase PostgreSQL para los dos servicios que guardan datos.
- Credenciales de EmailJS para probar el envío de códigos de verificación.
- Credenciales OAuth de Google y Facebook para configurar esos proveedores. El flujo productivo no está confirmado; ver las limitaciones.
- Expo CLI, instalado mediante los comandos del proyecto (`npx expo`), y Android SDK/emulador si se desea ejecutar Android. La exportación Android generada no equivale a una prueba física.
- Variables de entorno locales para cada proyecto. No se deben copiar secretos al repositorio.

## 9. Instrucciones para clonar y ejecutar cada servicio

Los siguientes comandos son para PowerShell. Clona cada rama backend por separado y el frontend desde su propio repositorio. Ejecuta cada servicio en una terminal independiente, desde la carpeta que contiene los cuatro repositorios; `npm start` mantiene el proceso activo.

```powershell
git clone --branch srv-autenticacion --single-branch https://github.com/Anita023/Trabajo_Final.git backend-autenticacion
git clone --branch srv-gestion --single-branch https://github.com/Anita023/Trabajo_Final.git backend-gestion
git clone --branch srv-reportes --single-branch https://github.com/Anita023/Trabajo_Final.git backend-personal
git clone --branch main https://github.com/Anita023/frontend-personal.git frontend-personal
```

### Autenticación

```powershell
Set-Location .\backend-autenticacion
npm install
Copy-Item .env.example .env
# Completa .env únicamente en tu equipo.
npm start
```

El código usa `PORT` si está definido y, en caso contrario, tiene un puerto de desarrollo predeterminado. **Diferencia observada:** `.env.example` contiene `PORT=3000`, mientras el fallback de `src/index.js` es `3001`; al copiar el ejemplo, el servicio escucha en `3000`.

### Gestión

```powershell
Set-Location .\backend-gestion
npm install
# Este proyecto no incluye un .env.example rastreado.
# Crea .env localmente con las variables de la sección 10.
npm start
```

El puerto predeterminado local del servicio es `3000`.

### Reportes

```powershell
Set-Location .\backend-personal
npm install
Copy-Item .env.example .env
# Completa .env únicamente en tu equipo.
npm start
```

El puerto de desarrollo predeterminado es `3002`. Para funcionar localmente, `GESTION_API_URL` debe apuntar al servicio de gestión y `JWT_SECRET` debe coincidir con el usado para firmar los JWT.

### Frontend

```powershell
Set-Location .\frontend-personal
npm install
Copy-Item .env.example .env
npm run web
```

El servidor Expo web local usa `http://localhost:8081`. Para crear los artefactos exportados:

```powershell
npm run build
```

El script existente ejecuta `expo export --platform all`; esto construye los artefactos configurados por Expo, pero no prueba la aplicación en un dispositivo Android.

## 10. Variables de entorno necesarias

Los valores secretos se configuran localmente o en el panel del proveedor. Las variables `EXPO_PUBLIC_*` son públicas y se incorporan al bundle del frontend: nunca deben contener contraseñas, secretos de proveedores ni claves privadas.

| Servicio | Variable | Uso |
|---|---|---|
| Autenticación | `PORT`, `NODE_ENV` | Puerto y entorno (`development` o `production`). Render proporciona `PORT`. |
| Autenticación | `DATABASE_URL` | Cadena de conexión PostgreSQL de Supabase. |
| Autenticación, gestión y reportes | `JWT_SECRET` | Firma/verificación JWT. Debe ser el mismo valor seguro en los tres servicios. |
| Autenticación | `JWT_EXPIRES_IN` | Vigencia del JWT; el valor predeterminado del código es `1h`. |
| Autenticación | `CORS_ORIGINS` | Orígenes web permitidos separados por comas. En producción debe incluir `https://frontend-personal-gamma.vercel.app`. |
| Autenticación | `OAUTH_ALLOW_LEGACY_POSTMAN` | Permite el inicio legado para Postman solo con `NODE_ENV=development`; está deshabilitado por defecto. No activarlo en producción. |
| Autenticación | `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | Envío de códigos de verificación por correo. |
| Autenticación | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Cliente y callback de Google OAuth. |
| Autenticación | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_GRAPH_VERSION`, `FACEBOOK_CALLBACK_URL` | Cliente, versión Graph y callback de Facebook. |
| Autenticación | `APP_REDIRECT_URL` | Retorno legado local para Postman; usar solo con la opción local habilitada. |
| Autenticación | `APP_REDIRECT_ANDROID_URL`, `APP_REDIRECT_WEB_URL` | Retornos autorizados para la app nativa y la web. En producción el código exige los destinos aprobados descritos en la sección 13. |
| Gestión | `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` | Puerto, PostgreSQL, validación JWT y origen CORS. El servicio usa `3000` localmente si no se define el puerto. |
| Reportes | `PORT`, `REPORTES_PORT`, `NODE_ENV` | En producción usa `PORT`; en local puede usar `REPORTES_PORT` (predeterminado `3002`). |
| Reportes | `JWT_SECRET`, `GESTION_API_URL`, `CORS_ORIGIN` | Verificación JWT, URL de gestión y origen CORS. En producción `GESTION_API_URL` debe usar HTTPS. |
| Frontend | `EXPO_PUBLIC_AUTH_API_URL`, `EXPO_PUBLIC_GESTION_API_URL`, `EXPO_PUBLIC_REPORTES_API_URL` | URLs públicas de las tres APIs. |
| Frontend | `EXPO_PUBLIC_OAUTH_HABILITADO` | Control de interfaz para habilitar OAuth. El ejemplo del repositorio lo deja en `false`. |

El archivo de ejemplo de autenticación usa callbacks localhost y muestra comentarios con los callbacks de producción. Configura los valores reales en el entorno correspondiente; no subas un `.env` con secretos.

## 11. Configuración de PostgreSQL en Supabase

Autenticación y gestión usan PostgreSQL. El código consulta los esquemas `authentication` y `personal_management`; reportes obtiene sus datos mediante la API de gestión y no necesita una base propia.

1. Crea un proyecto PostgreSQL en Supabase.
2. Configura `DATABASE_URL` en autenticación y gestión con el host/puerto y credenciales de conexión de Supabase. Guarda esa URL como secreto.
3. Asegura que existan los esquemas y tablas que espera cada servicio. Como referencia, el código utiliza entidades de autenticación (`cuenta`, registros de verificación, estados/códigos OAuth e identidades de proveedor) y de gestión (`usuario`, `telefono`, `red_social`, `perfil_social`).
4. En Render utiliza el pooler de Supabase en modo sesión (puerto `5432`) y configura la cadena de conexión correspondiente. El código usa TLS (`ssl: require`), desactiva `prepare` y limita el pool a cinco conexiones.
5. Mantén las tablas en los esquemas `authentication` y `personal_management`, no en `public`; cada servicio consulta únicamente su esquema.
6. No actives Supabase Auth: las cuentas de la aplicación pertenecen al servicio propio de autenticación.

Para inicializar una base vacía, abre el SQL Editor del proyecto de prueba y ejecuta estos archivos por separado, en este orden. Usa el rol `postgres` para reproducir la propiedad de los esquemas, las tablas y las secuencias.

1. [`sql/01_authentication.sql`](sql/01_authentication.sql) crea las tablas de autenticación, incluidas las columnas vigentes del retorno OAuth y PKCE.
2. [`sql/02_personal_management.sql`](sql/02_personal_management.sql) crea las tablas de gestión de personal.
3. [`sql/03_datos_ficticios.sql`](sql/03_datos_ficticios.sql) carga ejemplos de gestión. Ejecútalo una sola vez en el entorno de prueba. Para crear cuentas de prueba, usa el flujo normal de registro y verificación.

Los scripts iniciales habilitan RLS en las diez tablas y lo dejan sin forzar, sin políticas declaradas ni permisos nuevos para `PUBLIC`, `anon` o `authenticated`. La aplicación accede a PostgreSQL mediante los microservicios de autenticación y gestión. Los permisos efectivos dependen del rol de conexión, la herencia de roles y la configuración de PostgreSQL.

La [migración histórica de retorno OAuth](migrations/001_retorno_oauth_seguro.sql) solo es necesaria en instalaciones anteriores donde falten esas columnas y ya existan las tablas OAuth. Una instalación nueva ya las incluye en el primer script.

## 12. Endpoints, parámetros y autenticación requerida

Las tablas muestran las rutas montadas por las aplicaciones. Los tres servicios exponen `GET /` como comprobación pública de estado y responden `200` con un mensaje de servicio activo. Para las rutas protegidas se debe enviar `Authorization: Bearer <JWT>`. Los endpoints de OAuth son públicos en el sentido de que no requieren un JWT previo, pero validan `state`, cookies, códigos y/o PKCE según la operación.

### Autenticación (`/api/auth`)

| Método y ruta | Parámetros / cuerpo | Autenticación |
|---|---|---|
| `POST /api/auth/registro` | JSON: `correo`, `nombre`, `password`. | Pública |
| `POST /api/auth/verificar` | JSON: `correo`, `codigo` (seis dígitos). | Pública |
| `POST /api/auth/reenviar-verificacion` | JSON: `correo`. | Pública |
| `POST /api/auth/login` | JSON: `correo`, `password`. | Pública |
| `GET /api/auth/perfil` | Sin parámetros; identifica la cuenta desde el JWT. | Bearer JWT |
| `GET /api/auth/google` | Query: `plataforma` (`web` o `android`), `desafio` (64 caracteres hexadecimales). | Inicio OAuth; PKCE requerido en flujos web/nativos de producción |
| `GET /api/auth/google/callback` | Query entregada por Google: `code`, `state` (o error); además requiere la cookie de estado del navegador. | Callback OAuth con validación de `state` |
| `GET /api/auth/facebook` | Query: `plataforma` (`web` o `android`), `desafio` (64 caracteres hexadecimales). | Inicio OAuth; PKCE requerido en flujos web/nativos de producción |
| `GET /api/auth/facebook/callback` | Query entregada por Facebook: `code`, `state` (o error); además requiere la cookie de estado del navegador. | Callback OAuth con validación de `state` |
| `POST /api/auth/oauth/verificar-correo` | JSON: `solicitud`, `codigo` (seis dígitos) y `verificador` PKCE. | Pública con solicitud temporal de verificación |
| `POST /api/auth/oauth/token` | JSON con `codigo` temporal (también admite `code`) y `verificador` PKCE. Devuelve HTTP 401 si el código es inválido, utilizado o vencido. | Pública con código temporal de un solo uso |
| `GET /api/auth/oauth/resultado` | Query: `code` o `requiereVerificacion=true&solicitud=...`. Endpoint de asistencia del flujo manual. | Pública; reservar las pruebas manuales para desarrollo |

Las rutas para iniciar OAuth tienen limitación de frecuencia. El endpoint de resultado no sustituye al intercambio seguro de código por JWT.

### Gestión

Todas las rutas siguientes están protegidas por JWT:

| Método y ruta | Parámetros / cuerpo |
|---|---|
| `GET /api/usuarios` | Lista personas. |
| `GET /api/usuarios/completo` | Lista personas con datos relacionados para el reporte. |
| `GET /api/usuarios/:id` | `id` entero positivo; devuelve la persona con sus teléfonos y perfiles sociales. |
| `POST /api/usuarios` | JSON: `nombre`, `apellido`, `fechaNacimiento` (`AAAA-MM-DD`), `ciudad`. |
| `PUT /api/usuarios/:id` | `id` y JSON con los campos de persona. |
| `DELETE /api/usuarios/:id` | `id` entero positivo. |
| `GET /api/telefonos` | Lista teléfonos. |
| `GET /api/telefonos/usuario/:usuarioId` | `usuarioId` entero positivo. |
| `GET /api/telefonos/:id` | `id` entero positivo. |
| `POST /api/telefonos` | JSON: `usuarioId`, `numero`, `tipo`, `activo`. Tipos permitidos: `Celular`, `Fijo`, `Trabajo`, `Otro`. |
| `PUT /api/telefonos/:id` | `id` y JSON de teléfono. |
| `DELETE /api/telefonos/:id` | `id` entero positivo. |
| `GET /api/redes-sociales` | Lista redes. |
| `GET /api/redes-sociales/:id` | `id` entero positivo. |
| `POST /api/redes-sociales` | JSON: `nombre`. |
| `PUT /api/redes-sociales/:id` | `id` y JSON con `nombre`. |
| `DELETE /api/redes-sociales/:id` | `id` entero positivo. |
| `GET /api/perfiles-sociales` | Lista perfiles sociales. |
| `GET /api/perfiles-sociales/usuario/:usuarioId` | `usuarioId` entero positivo. |
| `GET /api/perfiles-sociales/:redSocialId/:usuarioId` | IDs de red social y persona. |
| `POST /api/perfiles-sociales` | JSON: `redSocialId`, `usuarioId`, `urlPerfil`. |
| `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` | IDs compuestos y JSON de perfil. |
| `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | IDs compuestos. |

### Reportes

| Método y ruta | Parámetros | Autenticación |
|---|---|---|
| `GET /api/reportes/personas` | Sin parámetros de ruta; entrega un PDF. | Bearer JWT |

## 13. Registro, correo, JWT y OAuth 2.0

### Registro e inicio de sesión tradicional

1. `POST /api/auth/registro` valida el correo, el nombre y la contraseña.
2. La contraseña se transforma con bcrypt (12 rondas) antes de guardarse.
3. El sistema genera un código numérico de seis dígitos y lo envía por EmailJS.
4. `POST /api/auth/verificar` compara el hash del código, marca la cuenta verificada y consume el código.
5. `POST /api/auth/login` valida las credenciales y bloquea el acceso si el correo aún no está verificado.
6. El login devuelve un JWT firmado con HS256, con los claims `id`, `correo` y `exp` (vencimiento). `GET /api/auth/perfil`, gestión y reportes lo validan.

Los códigos de verificación del registro se guardan como HMAC-SHA256, vencen a los 15 minutos y tienen un máximo de cinco intentos. El reenvío invalida los códigos anteriores. Los mensajes de reenvío no revelan si una cuenta existe.

El envío de correo se hace después de crear la cuenta y guardar el hash del código. Si EmailJS falla, el servicio registra un error acotado y responde `503`; la cuenta queda pendiente y puede solicitar un nuevo código mediante el endpoint de reenvío. La plantilla de EmailJS recibe `to_email`, `nombre` y `codigo`; configura `to_email` como destinatario de la plantilla y usa los otros campos para personalizar el mensaje.

El endpoint de verificación devuelve `200` al completar y errores controlados para código inválido o expirado; el login devuelve `200`, `401` para credenciales incorrectas y `403` para cuenta no verificada. Un código OAuth de intercambio inválido, vencido o reutilizado se rechaza con `400`.

### Google y Facebook

El servicio crea URLs de autorización para Google (`openid`, `email`, `profile`) y Facebook (`email`, `public_profile`). Los callbacks intercambian el código de autorización con el proveedor y procesan los datos recibidos mediante estrategias separadas. Google aporta una verificación de correo validada por su biblioteca; si Facebook no entrega correo, el backend rechaza la identidad. Las identidades nuevas de Facebook pueden requerir verificación adicional por correo antes de crear o vincular una cuenta.

El servicio reutiliza una cuenta con el mismo correo en vez de crear otra identidad duplicada. Si la cuenta previa aún no estaba verificada, el flujo OAuth la verifica e invalida su contraseña anterior antes de enlazar la identidad del proveedor.

El parámetro `state` es aleatorio, se guarda temporalmente, se vincula con una cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción, y se comprueba y consume una sola vez. La cookie tiene vigencia de diez minutos.

Al finalizar el callback, el backend no redirige el JWT. Crea un código temporal aleatorio de intercambio, almacena su hash, lo limita a cinco minutos y permite consumirlo una vez en `POST /api/auth/oauth/token`. La aplicación intercambia ese código por el JWT.

### PKCE y destinos de retorno

En el flujo de la aplicación, el cliente genera un verificador aleatorio de 32 bytes representado como hexadecimal y calcula su desafío SHA-256. El servidor guarda el desafío asociado al flujo y, al intercambiar el código temporal, exige el verificador correspondiente. Esto vincula el código de intercambio a la instancia que inició el flujo. Es importante distinguir este vínculo de PKCE del código de autorización interno del proveedor: no se afirma aquí que el proveedor Google/Facebook reciba el desafío generado por la aplicación.

El backend valida explícitamente los destinos y callbacks:

- Callback de Google y Facebook: `https://personal-autenticacion.onrender.com/api/auth/{google|facebook}/callback` en producción.
- Retorno web: `https://frontend-personal-gamma.vercel.app/oauth-retorno`.
- Retorno Android configurado: `frontend-personal://oauth-retorno`.
- Destinos localhost se admiten para desarrollo bajo las validaciones del código.
- El retorno legado de Postman requiere `NODE_ENV=development` y `OAUTH_ALLOW_LEGACY_POSTMAN=true`; la opción está deshabilitada por defecto.

No uses URLs arbitrarias para callbacks ni redirecciones. La rúbrica describe `APP_REDIRECT_URL` como retorno de entrega; el código revisado separa los retornos web y Android y reserva `APP_REDIRECT_URL` para el flujo legado local opt-in. OAuth en producción todavía no está confirmado mediante una prueba completa de proveedor y cliente.

## 14. CORS, cookies y encabezados de seguridad

### CORS

- **Autenticación:** usa `CORS_ORIGINS` como lista explícita; en producción exige el origen Vercel autorizado. Admite orígenes localhost en desarrollo. Las solicitudes nativas o sin `Origin` no reciben encabezados CORS; CORS no reemplaza la autorización JWT.
- **Gestión y reportes:** el código actual usa `CORS_ORIGIN || '*'`. Para producción se debe configurar el origen frontend exacto en cada servicio; el valor comodín por defecto es una limitación pendiente de endurecimiento.

### Cookies y sesión

El sistema no guarda la sesión JWT en una cookie del backend: los endpoints protegidos usan Bearer JWT. La cookie de OAuth se usa solamente para enlazar el navegador con el `state`; es `HttpOnly`, `SameSite=Lax`, `Secure` bajo `NODE_ENV=production` y se elimina en el callback.

### Encabezados

El middleware global de autenticación establece `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` y `Cache-Control: no-store`; en producción añade `Strict-Transport-Security: max-age=31536000`. Las respuestas de inicio/callback OAuth también evitan caché y filtración de referrer.

## 15. Patrones de diseño implementados

| Patrón | Servicio | Archivo(s) | Problema que resuelve | Justificación |
|---|---|---|---|---|
| Strategy | Autenticación | `src/strategies/GoogleStrategy.js`, `FacebookStrategy.js`; selección en `src/services/oauthService.js` | Evita mezclar en un único flujo las diferencias de Google y Facebook. | El servicio selecciona la estrategia por proveedor y ambas entregan perfiles normalizados. |
| Adapter | Autenticación | Estrategias Google/Facebook y `src/services/oauthService.js` | Evita que el resto del servicio dependa del formato particular de cada proveedor. | Convierte respuestas externas a los campos comunes usados al vincular cuentas. |
| Repository | Autenticación y gestión | `backend-autenticacion/src/repositories/cuentaRepository.js`, `backend-gestion/src/repositories/usuarioRepository.js` | Separa las consultas y operaciones PostgreSQL de la lógica de negocio. | Los servicios delegan persistencia en repositorios; los controladores no contienen SQL. |
| Chain of Responsibility | Gestión | `src/validators/usuarioChain.js` | Mantiene las reglas de validación de persona separadas y ejecutadas en secuencia. | `Requeridos`, `Longitud` y `FormatoFecha` se enlazan mediante `setNext`. |

No se atribuyen patrones como Singleton o Facade porque no son necesarios para explicar la implementación observada.

## 16. Encapsulamiento, validaciones y manejo de errores

- Los modelos de dominio usan campos privados (`#`) y exponen getters, setters y serialización controlada.
- La cuenta de autenticación no incluye contraseña ni hash en su representación pública.
- Registro: correo validado y normalizado, nombre obligatorio y contraseña de al menos ocho caracteres y hasta 72 bytes. El código no exige una combinación específica de mayúsculas, minúsculas o números.
- Verificación: código de seis dígitos, expiración e intentos limitados.
- Gestión: persona con nombre, apellido, ciudad y fecha `AAAA-MM-DD` válida y no futura; nombre, apellido y ciudad hasta 100 caracteres; nombre de red hasta 60; IDs enteros positivos; teléfono con 7 a 15 dígitos (puede iniciar con `+`); tipo de teléfono dentro de una lista; URL social `http://` o `https://` con máximo 255 caracteres.
- La edad se calcula en el servidor a partir de la fecha de nacimiento; al crear una persona se ignoran los campos de edad y estado que pudiera enviar el cliente. El borrado de persona es lógico (`estado = 0`) y los listados excluyen personas inactivas.
- Los perfiles sociales validan la existencia de la persona y la red. La unicidad y las restricciones relacionales de PostgreSQL producen conflictos controlados; el manejador de gestión traduce errores de clave foránea a `409`.
- Las consultas SQL usan la biblioteca `postgres` y parámetros/plantillas para evitar concatenar valores de usuario directamente.
- Los tres servicios devuelven errores con el formato `{ "error": "...", "detalles": [] }`. Los errores de validación devuelven estado HTTP y detalles; gestión traduce errores comunes de PostgreSQL (duplicado, clave foránea y restricción CHECK) a respuestas controladas.
- Las respuestas de error ocultan las trazas y los detalles internos al cliente. Gestión registra el objeto de error con `console.error`; hay que revisar la política de logs del despliegue y no registrar contraseñas, JWT, códigos temporales ni secretos.

## 17. Generación de reportes PDF

`GET /api/reportes/personas` valida el JWT, toma el correo del usuario autenticado y consulta `GET /api/usuarios/completo` por HTTPS con un timeout de 15 segundos. Si gestión no responde o devuelve datos inválidos, reportes responde con `502` o `503` en JSON en lugar de generar un documento incompleto. La ruta devuelve `401` si falta o no es válido el JWT.

PDFKit genera un PDF tamaño A4 que incluye fecha en zona `America/Bogota`, solicitante, total de personas activas, datos personales, teléfonos activos y perfiles sociales. El documento agrega páginas y numeración cuando corresponde; si no hay personas activas muestra un mensaje. El nombre entregado sigue el formato `reporte_personas_AAAA-MM-DD.pdf`. La descarga establece `Content-Type: application/pdf`, `Content-Disposition: attachment` y `Cache-Control: no-store`.

**Diferencia frente a la rúbrica:** el generador filtra y muestra únicamente teléfonos activos, sin imprimir el estado de cada teléfono ni los inactivos. La rúbrica pide el número, tipo y estado de todos los teléfonos; esta parte del contenido no está completa. El servicio de reportes no mantiene una base de datos propia.

## 18. Integración con el frontend React Native

El frontend usa Expo Router y organiza las pantallas como rutas de la carpeta `app/`, incluyendo acceso, registro/verificación, personas, teléfonos, redes, perfiles sociales y reportes. `context/AuthContext.js` centraliza el estado de autenticación; `services/` agrupa las llamadas Axios a las APIs.

Las llamadas a endpoints privados envían el Bearer JWT. En la app nativa Android el token se guarda con Expo Secure Store; en web se usa `sessionStorage` y se conserva durante la sesión de la pestaña, incluidas sus recargas.

La ruta `app/oauth-retorno.js` recibe el retorno web, y `vercel.json` contiene reglas específicas para que la exportación de Expo Router atienda rutas directas y actualizaciones del navegador sin reescribir los archivos estáticos. Las reglas no eliminan los parámetros de consulta OAuth. El frontend conserva el interruptor `EXPO_PUBLIC_OAUTH_HABILITADO=false` en su `.env.example`; la configuración productiva de OAuth no se considera validada por el mero hecho de que exista esa ruta.

## 19. Instrucciones de pruebas con Postman

1. Abre **Import** en Postman e importa la [colección Trabajo Final](postman/Trabajo_Final.postman_collection.json).
2. Importa el [entorno Local](postman/Local.postman_environment.json) y selecciónalo. El [entorno Producción](postman/Produccion.postman_environment.json) contiene las URL del despliegue como referencia. La colección limita las solicitudes de prueba al entorno local. Los tres GET de estado son públicos.
3. Confirma que los tres servicios locales apuntan a una base aislada con datos ficticios y que el envío de correos llega a un buzón exclusivo de pruebas. Solo entonces cambia `pruebasAisladas` a `true`. Completa `correoPrueba` y `passwordPrueba` con valores exclusivos de prueba. Usa valores locales de Postman y evita compartir o exportar un entorno con los campos sensibles llenos.

### Orden recomendado

- **Conexión y cuenta.** Envía las tres solicitudes de estado y registra una cuenta ficticia. Ejecuta el caso de cuenta sin verificar antes de verificarla, y el de correo duplicado después del registro. Si reenvías el código, usa el último recibido. Introduce manualmente los seis dígitos en `codigoVerificacion`, verifica la cuenta e inicia sesión. La prueba de login guarda `token` y `cuentaId`. Las solicitudes protegidas reutilizan `token` como Bearer. Si caduca, vuelve a iniciar sesión.
- **Gestión.** Crea primero una persona, luego el teléfono y la red social, y por último el perfil. Los scripts guardan `usuarioId`, `telefonoId` y `redSocialId`. El perfil se identifica por los dos ID y su creación queda registrada en `perfilCreado`. No pegues identificadores de registros preexistentes. Usa nombres de red distintos para cada corrida si conservas los registros de prueba.
- **Consultas, cambios y errores.** Usa los ID capturados para consultar y actualizar. Prueba el duplicado de red antes de renombrarla. Prueba el perfil duplicado y el borrado de una red vinculada mientras exista el perfil ficticio. Para el 404 de persona, indica en `usuarioIdInexistente` un entero positivo confirmado como ausente en la base aislada.
- **PDF.** Antes de limpiar, abre **Generar y descargar reporte PDF**. Usa la opción **Send and Download** o guarda la respuesta en un archivo `.pdf`. La prueba comprueba HTTP 200, el tipo de contenido, la disposición de descarga y la firma del PDF.
- **Limpieza.** Envía las solicitudes individualmente. Tras verificar que los ID pertenecen a esta corrida, cambia `limpiezaAislada` a `true` y elimina el perfil, el teléfono y la red, en ese orden. Elimina la persona al final. Su eliminación es lógica. Vuelve a dejar vacía la confirmación de limpieza. Cada eliminación exitosa limpia el ID o el indicador de perfil asociado.

### OAuth en el navegador

Las carpetas de Google y Facebook incluyen el inicio y el callback de cada proveedor. La comprobación del inicio en Postman valida el 302 sin seguir la redirección. El flujo interactivo debe comenzar en un cliente local de prueba y continuar en el mismo navegador para conservar la cookie de estado. El proveedor invoca el callback automáticamente. Las solicitudes de callback en la colección sirven de referencia y omiten el envío desde Postman.

Para PKCE, usa los valores del cliente de prueba. `oauthPlataforma` admite `web` o `android`, y `oauthDesafio` es el SHA-256 hexadecimal del verificador original. Las solicitudes de verificación y canje, compartidas en la carpeta de Google, también sirven para Facebook. Si el cliente devuelve una solicitud de verificación, completa `oauthSolicitud`, `codigoVerificacion` y `oauthVerificador`. La respuesta guarda el código temporal. Si el cliente ya devolvió un código temporal, completa `oauthCodigoTemporal` directamente. Canjéalo con el mismo verificador antes de que expire o se consuma. La colección envía `codigo` y guarda el JWT al recibir HTTP 200. En la carpeta de pruebas negativas, un código ficticio mal formado comprueba HTTP 401.

La variante heredada solo se documenta para desarrollo local. Requiere `NODE_ENV=development`, `OAUTH_ALLOW_LEGACY_POSTMAN=true` y un `APP_REDIRECT_URL` local con la ruta `/api/auth/oauth/resultado`. Las solicitudes marcadas **legado local** omiten el verificador y requieren dejar vacío `oauthVerificador`. Usa esta variante únicamente si necesitas comprobar el destino heredado. Las credenciales, códigos y tokens quedan fuera de los archivos exportados.

## 20. Despliegue en Render y Vercel

### Render: APIs

Despliega cada rama backend en un servicio Render independiente:

| Servicio Render | Rama backend | Comando de instalación | Comando de inicio |
|---|---|---|---|
| Autenticación | `srv-autenticacion` | `npm install` | `npm start` |
| Gestión | `srv-gestion` | `npm install` | `npm start` |
| Reportes | `srv-reportes` | `npm install` | `npm start` |

En cada servicio configura las variables requeridas para ese microservicio. Render debe proporcionar `PORT`; reportes debe usar la URL HTTPS publicada de gestión; autenticación debe tener los callback URLs de proveedor y retorno web autorizados. No subas secretos al repositorio.

### Vercel: frontend

Conecta el repositorio `Anita023/frontend-personal`, rama `main`, y configura las variables `EXPO_PUBLIC_*` con las URLs de producción. El proyecto tiene `npm run build` para `expo export --platform all`; verifica en Vercel que la salida web (`dist`) y las reglas de `vercel.json` correspondan a la configuración del proyecto. El archivo de rewrites estático conserva los recursos exportados de Expo y permite resolver las rutas de la app al acceder directamente o actualizar el navegador.

No actives OAuth en producción hasta validar configuración de proveedores, callbacks y retorno real desde la web/app. La publicación no debe utilizarse para evadir avisos del navegador.

## 21. Enlaces de los servicios publicados

| Componente | URL |
|---|---|
| Autenticación | [https://personal-autenticacion.onrender.com](https://personal-autenticacion.onrender.com) |
| Gestión | [https://personal-gestion.onrender.com](https://personal-gestion.onrender.com) |
| Reportes | [https://personal-reportes.onrender.com](https://personal-reportes.onrender.com) |
| Frontend | [https://frontend-personal-gamma.vercel.app/](https://frontend-personal-gamma.vercel.app/) |

## 22. Resultados reales de las pruebas realizadas

| Comprobación | Resultado registrado | Alcance |
|---|---|---|
| Disponibilidad de enlaces publicados | **HTTP 200** en `GET /` de las tres APIs y en la página inicial de Vercel, comprobado el 2 de diciembre de 2026. | Solo confirma que las URLs responden; no valida registro, OAuth, CRUD ni descarga del PDF. |
| Pruebas unitarias de seguridad del backend de autenticación | **11 aprobadas** con `node --test` / `npm test`. | Validaciones de sesión, OAuth, PKCE, destinos, CORS y encabezados cubiertos por la suite del servicio. |
| Comprobaciones de producción del servicio de autenticación | **8 aprobadas** después del despliegue informado con commit `e87f2c9`. | HTTP redirige a HTTPS y HTTPS responde; HSTS; CORS con el origen Vercel autorizado y sin permiso para origen ajeno; `X-Content-Type-Options`; `X-Frame-Options`; `Referrer-Policy`; `Cache-Control`. |
| `npm audit` de autenticación | **0 vulnerabilidades** en el resultado registrado. | Auditoría de dependencias del backend de autenticación; no representa auditoría de todos los repositorios. |
| `npm audit` del frontend | **3 vulnerabilidades moderadas** transitivas asociadas a la cadena Expo/`minimatch` en el resultado registrado. | No se aplicó `npm audit fix --force` ni un downgrade incompatible de Expo. Se requiere revisar futuras actualizaciones compatibles. |
| Exportación Expo web y Android | Ambas exportaciones completaron correctamente. | La exportación Android no es una prueba en dispositivo físico. |
| Pruebas completas OAuth en producción | **Pendientes.** | No se inició un flujo OAuth real para esta comprobación de documentación. |
| Google Safe Browsing | **Pendiente de revisión.** | No se declara resuelto ni se recomienda eludir la advertencia del navegador. |

Los servicios de gestión y reportes no tienen una suite automatizada de pruebas configurada en sus scripts `npm test` actuales.

## 23. Limitaciones y pruebas pendientes

- Google Safe Browsing sigue pendiente de revisión; el informe sin datos no confirma por sí solo que el dominio sea seguro o inseguro.
- El login OAuth de Google/Facebook en producción no está confirmado mediante una prueba end-to-end.
- No se ha afirmado que Android haya sido probado físicamente.
- Quedan pendientes `parametrization/`, `docs/evidencias/` y `docs/reporte_ejemplo.pdf`.
- La rúbrica describe `APP_REDIRECT_URL` como el retorno de prueba de entrega, mientras el código reserva esa variable para Postman local y usa `APP_REDIRECT_WEB_URL` / `APP_REDIRECT_ANDROID_URL` para los clientes. Confirmar con el instructor si este contrato distinto es aceptable antes de la entrega.
- Los servicios de gestión y reportes permiten `CORS_ORIGIN='*'` como valor por defecto en el código. Debe configurarse explícitamente el origen del frontend en producción y verificarse su comportamiento.
- La contraseña tiene mínimo de ocho caracteres, pero el código no impone reglas de mayúscula/minúscula/número.
- El `.env.example` de autenticación declara `PORT=3000`, aunque el fallback de código es `3001`; el valor del archivo prevalece cuando se copia.
- El servicio de gestión no incluye un `.env.example` rastreado.
- La auditoría frontend registró tres hallazgos moderados; resolverlos requiere una actualización compatible evaluada, no un downgrade forzado.
- No se reportan como realizadas pruebas de entrega de correo a destinatarios reales, un recorrido OAuth completo con Google/Facebook, regresión CRUD integral, validación visual completa del PDF ni pruebas de carga.

## 24. Autoría y conclusiones

Proyecto académico individual de **Anita023**, aprendiz del SENA. La solución separa autenticación, gestión y reportes, integra una interfaz Expo y documenta los controles que sí existen en el código revisado.

La arquitectura permite desarrollar y desplegar cada API de manera independiente. Para sustentar el proyecto con rigor, conviene completar los pendientes indicados —especialmente las evidencias, las pruebas automatizadas de gestión y reportes y la validación controlada de OAuth— y volver a comprobar la configuración productiva antes de afirmar que esas capacidades están verificadas.
