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
| Runtime recomendado para ejecutar el conjunto | Node.js `24.22.0` y npm, combinación usada en la revisión local. |
| Backend de autenticación | Express `5.3.0`, `postgres` `4.2.0`, `bcryptjs` `3.0.3`, `jsonwebtoken` `9.0.3`, `google-auth-library` `11.3.4`, `@emailjs/nodejs` `5.0.2`, `cors` `2.8.6`, `cookie-parser` `1.4.7`, `express-rate-limit` `8.7.5`, `dotenv` `18.0.10` |
| Backend de gestión | Express `5.3.0`, `postgres` `4.1.1`, `jsonwebtoken` `9.0.3`, `cors` `2.8.6`, `dotenv` `18.0.10` |
| Backend de reportes | Express `5.3.0`, `pdfkit` `0.21.0`, `jsonwebtoken` `9.0.3`, `cors` `2.8.6`, `dotenv` `18.0.10` |
| Frontend | Expo `58.1.1`, Expo Router `58.0.34`, React `19.3.0`, React Native `0.88.1`, React Native Web `0.21.4`, Axios `1.22.0`, Expo Crypto `58.0.9`, Expo Secure Store `58.0.3`, Expo Web Browser `58.1.0` |
| Base de datos | PostgreSQL administrado en Supabase; conexión desde Node mediante `postgres` |
| Publicación | Render para APIs y Vercel para frontend web |

Node.js `24.22.0` fue el runtime local observado durante la revisión; no significa que Render use esa misma versión. Configura el runtime del proveedor según la versión compatible con las dependencias.

## 4. Arquitectura de los tres microservicios

1. El frontend Expo / React Native, con Expo Router en web y Android, envía las credenciales a autenticación y recibe un JWT tras un inicio de sesión correcto.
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
| `srv-autenticacion` | Código del servicio de autenticación. Commit publicado `b71cccd`. |
| `srv-gestion` | Código del servicio de gestión. Revisión local `93e5338`. |
| `srv-reportes` | Código del servicio de reportes. Revisión local `300142d`. |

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
└── test/               # Validación del formulario de autenticación
```

El código real de reportes se encuentra en la carpeta local `backend-personal`, en la rama `srv-reportes`; no existe una carpeta local llamada `backend-reportes`.

## 8. Requisitos previos de instalación

- Git.
- Node.js y npm. Para reproducir el entorno revisado, usa Node.js `24.22.0`.
- Acceso a Supabase PostgreSQL para los dos servicios que guardan datos.
- Credenciales de EmailJS para probar el envío de códigos de verificación.
- Credenciales OAuth de Google y Facebook para configurar esos proveedores. El flujo productivo no está confirmado; ver las limitaciones.
- Expo CLI incluido en las dependencias del frontend. Usa Expo Go compatible con SDK 58 para el recorrido Android sin OAuth. Una development build para OAuth requiere el entorno de compilación de Android.
- Variables de entorno locales para cada proyecto. No se deben copiar secretos al repositorio.

## 9. Instrucciones para clonar y ejecutar cada servicio

Los siguientes comandos son para PowerShell. Clona cada rama backend por separado y el frontend desde su propio repositorio. Ejecuta cada servicio en una terminal independiente, desde la carpeta que contiene los cuatro repositorios; `npm.cmd start` mantiene el proceso activo. Copia `.env.example` solo al configurar un clon nuevo.

```powershell
git clone --branch srv-autenticacion --single-branch https://github.com/Anita023/Trabajo_Final.git backend-autenticacion
git clone --branch srv-gestion --single-branch https://github.com/Anita023/Trabajo_Final.git backend-gestion
git clone --branch srv-reportes --single-branch https://github.com/Anita023/Trabajo_Final.git backend-personal
git clone --branch main https://github.com/Anita023/frontend-personal.git frontend-personal
```

### Autenticación

```powershell
Set-Location .\backend-autenticacion
npm.cmd ci
Copy-Item .env.example .env
# Completa .env únicamente en tu equipo.
npm.cmd start
```

Autenticación usa el puerto `3001` por defecto. La plantilla `.env.example` usa ese mismo puerto.

### Gestión

```powershell
Set-Location .\backend-gestion
npm.cmd ci
Copy-Item .env.example .env
# Completa .env únicamente en tu equipo.
npm.cmd start
```

El puerto predeterminado local del servicio es `3000`.

### Reportes

```powershell
Set-Location .\backend-personal
npm.cmd ci
Copy-Item .env.example .env
# Completa .env únicamente en tu equipo.
npm.cmd start
```

El puerto de desarrollo predeterminado es `3002`. Para funcionar localmente, `GESTION_API_URL` debe apuntar al servicio de gestión y `JWT_SECRET` debe coincidir con el usado para firmar los JWT.

### Frontend

```powershell
Set-Location .\frontend-personal
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run web
```

El servidor Expo web local usa `http://localhost:8081`. Para crear los artefactos exportados:

```powershell
npm.cmd run build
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
| Autenticación | `OAUTH_MODO_ACADEMICO`, `APP_REDIRECT_URL` | Con `true` y `plataforma=academico`, seleccionan el retorno académico. En producción solo se admite `https://personal-autenticacion.onrender.com/api/auth/oauth/resultado` y se exige PKCE. El modo académico exige PKCE también en desarrollo. |
| Autenticación | `APP_REDIRECT_ANDROID_URL`, `APP_REDIRECT_WEB_URL` | Retornos autorizados para la app nativa y la web. En producción el código exige los destinos aprobados descritos en la sección 13. |
| Gestión | `PORT`, `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET` | Puerto, entorno, conexión PostgreSQL y verificación JWT. El puerto local por defecto es `3000`. |
| Reportes | `PORT`, `REPORTES_PORT`, `NODE_ENV` | En producción usa `PORT`; en local puede usar `REPORTES_PORT` (predeterminado `3002`). |
| Reportes | `JWT_SECRET`, `GESTION_API_URL` | Verificación JWT y URL de gestión. En producción `GESTION_API_URL` debe usar HTTPS. |
| Gestión y reportes | `CORS_ORIGINS`, `CORS_ORIGIN` | Lista explícita separada por comas. `CORS_ORIGIN` es una alternativa si la variable plural está vacía o ausente. En producción la lista debe incluir el origen de Vercel. |
| Frontend | `EXPO_PUBLIC_AUTH_API_URL`, `EXPO_PUBLIC_GESTION_API_URL`, `EXPO_PUBLIC_REPORTES_API_URL` | URLs públicas de las tres APIs. |
| Frontend | `EXPO_PUBLIC_OAUTH_HABILITADO` | Control de interfaz para habilitar OAuth. El ejemplo del repositorio lo deja en `false`. |

El archivo de ejemplo de autenticación usa callbacks localhost y muestra comentarios con los callbacks de producción. Configura los valores reales en el entorno correspondiente; no subas un `.env` con secretos.

## 11. Configuración de PostgreSQL en Supabase

La carpeta `parametrization/` de `main` reúne los scripts SQL iniciales y la migración histórica, según la estructura confirmada en la sección 10 del enunciado.

Autenticación y gestión usan PostgreSQL. El código consulta los esquemas `authentication` y `personal_management`; reportes obtiene sus datos mediante la API de gestión y no necesita una base propia.

1. Crea un proyecto PostgreSQL en Supabase.
2. Configura `DATABASE_URL` en autenticación y gestión con el host/puerto y credenciales de conexión de Supabase. Guarda esa URL como secreto.
3. Asegura que existan los esquemas y tablas que espera cada servicio. Como referencia, el código utiliza entidades de autenticación (`cuenta`, registros de verificación, estados/códigos OAuth e identidades de proveedor) y de gestión (`usuario`, `telefono`, `red_social`, `perfil_social`).
4. En Render utiliza el pooler de Supabase en modo sesión (puerto `5432`) y configura la cadena de conexión correspondiente. El código usa TLS (`ssl: require`), desactiva `prepare` y limita el pool a cinco conexiones.
5. Mantén las tablas en los esquemas `authentication` y `personal_management`, no en `public`; cada servicio consulta únicamente su esquema.
6. No actives Supabase Auth: las cuentas de la aplicación pertenecen al servicio propio de autenticación.

Para inicializar una base vacía, abre el SQL Editor del proyecto de prueba y ejecuta estos archivos por separado, en este orden. Usa el rol `postgres` para reproducir la propiedad de los esquemas, las tablas y las secuencias.

1. [`parametrization/sql/01_authentication.sql`](parametrization/sql/01_authentication.sql) crea las tablas de autenticación, incluidas las columnas vigentes del retorno OAuth y PKCE.
2. [`parametrization/sql/02_personal_management.sql`](parametrization/sql/02_personal_management.sql) crea las tablas de gestión de personal.
3. [`parametrization/sql/03_datos_ficticios.sql`](parametrization/sql/03_datos_ficticios.sql) carga ejemplos de gestión. Ejecútalo una sola vez en el entorno de prueba. Para crear cuentas de prueba, usa el flujo normal de registro y verificación.

Los scripts iniciales habilitan RLS en las diez tablas y lo dejan sin forzar, sin políticas declaradas ni permisos nuevos para `PUBLIC`, `anon` o `authenticated`. La aplicación accede a PostgreSQL mediante los microservicios de autenticación y gestión. Los permisos efectivos dependen del rol de conexión, la herencia de roles y la configuración de PostgreSQL.

La [migración histórica de retorno OAuth](parametrization/migrations/001_retorno_oauth_seguro.sql) solo es necesaria en instalaciones anteriores donde falten esas columnas y ya existan las tablas OAuth. Una instalación nueva ya las incluye en el primer script.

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
| `GET /api/auth/google` | Query: `plataforma` (`web`, `android` o `academico` con el modo habilitado), `desafio` (64 caracteres hexadecimales). | Inicio OAuth; PKCE requerido en los flujos web, Android y académico |
| `GET /api/auth/google/callback` | Query entregada por Google: `code`, `state` (o error); además requiere la cookie de estado del navegador. | Callback OAuth con validación de `state` |
| `GET /api/auth/facebook` | Query: `plataforma` (`web`, `android` o `academico` con el modo habilitado), `desafio` (64 caracteres hexadecimales). | Inicio OAuth; PKCE requerido en los flujos web, Android y académico |
| `GET /api/auth/facebook/callback` | Query entregada por Facebook: `code`, `state` (o error); además requiere la cookie de estado del navegador. | Callback OAuth con validación de `state` |
| `POST /api/auth/oauth/verificar-correo` | JSON: `solicitud`, `codigo` (seis dígitos) y `verificador` PKCE. | Pública con solicitud temporal de verificación |
| `POST /api/auth/oauth/token` | JSON con `codigo` temporal (también admite `code`) y `verificador` PKCE. Devuelve HTTP 401 si el código es inválido, utilizado o vencido. | Pública con código temporal de un solo uso |
| `GET /api/auth/oauth/resultado` | Query: `codigo` o su alias `code`, o `requiereVerificacion=true&solicitud=...`. Muestra el resultado en JSON. | Pública con respuesta sin caché y sin JWT |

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

En el registro, Autenticación valida antes de persistir que el nombre normalizado tenga hasta 100 caracteres y el correo normalizado hasta 150. Si un campo supera el límite, responde HTTP `400` con el detalle correspondiente.

Los códigos de verificación del registro se guardan como HMAC-SHA256, vencen a los 15 minutos y tienen un máximo de cinco intentos. El reenvío invalida los códigos anteriores. Los mensajes de reenvío no revelan si una cuenta existe.

El envío de correo se hace después de crear la cuenta y guardar el hash del código. Si falla el envío por EmailJS, el servicio responde `503` y registra el estado HTTP de la solicitud. La cuenta queda pendiente y puede solicitar un nuevo código mediante el endpoint de reenvío. La plantilla de EmailJS recibe `to_email`, `nombre` y `codigo`; configura `to_email` como destinatario de la plantilla y usa los otros campos para personalizar el mensaje.

El endpoint de verificación devuelve `200` al completar y errores controlados para código inválido o expirado; el login devuelve `200`, `401` para credenciales incorrectas y `403` para cuenta no verificada. El canje OAuth acepta `codigo` o `code` y devuelve `401` si el código es inválido, vencido o utilizado.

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

El modo académico usa `APP_REDIRECT_URL` como destino validado cuando el inicio envía `plataforma=academico` y el desafío PKCE. En producción se admite exclusivamente la ruta HTTPS del propio servicio. Para la revisión en clase con la app, usa `plataforma=android` y `APP_REDIRECT_ANDROID_URL=frontend-personal://oauth-retorno` con una development build. El cliente web conserva su retorno independiente.

## 14. CORS, cookies y encabezados de seguridad

### CORS

- **Autenticación:** usa `CORS_ORIGINS` como lista explícita; en producción exige el origen Vercel autorizado. Admite orígenes localhost en desarrollo. Las solicitudes nativas o sin `Origin` no reciben encabezados CORS; CORS no reemplaza la autorización JWT.
- **Gestión y reportes:** ambos usan una lista explícita. En desarrollo, los orígenes por defecto son `http://localhost:8081` y `http://127.0.0.1:8081`. En producción exigen `https://frontend-personal-gamma.vercel.app` en la lista. Los preflight autorizados permiten `Authorization` y `Content-Type`. Reportes expone `Content-Disposition` al navegador.
- Las solicitudes sin `Origin`, como Android, Postman y la comunicación entre servicios, siguen llegando a las rutas. Las rutas protegidas validan el JWT.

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
- El registro valida y normaliza el correo y exige nombre y una contraseña de al menos ocho caracteres, con una mayúscula, una minúscula y un número, y un máximo de 72 bytes UTF-8. El inicio de sesión conserva su validación para las cuentas existentes.
- Verificación: código de seis dígitos, expiración e intentos limitados.
- Gestión: persona con nombre, apellido, ciudad y fecha `AAAA-MM-DD` válida y no futura; nombre, apellido y ciudad hasta 100 caracteres; nombre de red hasta 60; IDs enteros positivos; teléfono con 7 a 15 dígitos (puede iniciar con `+`); tipo de teléfono dentro de una lista; URL social `http://` o `https://` con máximo 255 caracteres.
- La edad se calcula en el servidor a partir de la fecha de nacimiento; al crear una persona se ignoran los campos de edad y estado que pudiera enviar el cliente. El borrado de persona es lógico (`estado = 0`) y los listados excluyen personas inactivas.
- Los perfiles sociales validan la existencia de la persona y la red. La unicidad y las restricciones relacionales de PostgreSQL producen conflictos controlados; el manejador de gestión traduce errores de clave foránea a `409`.
- Las consultas SQL usan la biblioteca `postgres` y parámetros/plantillas para evitar concatenar valores de usuario directamente.
- Los tres servicios devuelven errores con el formato `{ "error": "...", "detalles": [] }`. Los errores de validación devuelven estado HTTP y detalles; gestión traduce errores comunes de PostgreSQL (duplicado, clave foránea y restricción CHECK) a respuestas controladas.
- Cada servicio centraliza el tratamiento de errores en `src/middlewares/errorHandler.js`. El JSON inválido devuelve `400` con un mensaje fijo y los errores internos ocultan consultas, trazas y datos de conexión.
- `src/middlewares/registrarActividad.js` registra por respuesta finalizada la fecha UTC, el método, la plantilla de ruta, el estado HTTP y la duración en milisegundos. Los registros omiten parámetros, cuerpos, cookies, credenciales y tokens.

## 17. Generación de reportes PDF

`GET /api/reportes/personas` valida el JWT, toma el correo del usuario autenticado y consulta `GET /api/usuarios/completo` por HTTPS con un timeout de 15 segundos. Si gestión no responde o devuelve datos inválidos, reportes responde con `502` o `503` en JSON en lugar de generar un documento incompleto. La ruta devuelve `401` si falta o no es válido el JWT.

PDFKit genera un PDF tamaño A4 que incluye fecha en zona `America/Bogota`, solicitante, total de personas activas, datos personales y perfiles sociales. Para cada persona activa incluye sus teléfonos activos e inactivos con número, tipo y estado explícito. El documento agrega páginas y numeración cuando corresponde; si no hay personas activas muestra un mensaje. El nombre entregado sigue el formato `reporte_personas_AAAA-MM-DD.pdf`. La descarga establece `Content-Type: application/pdf`, `Content-Disposition: attachment` y `Cache-Control: no-store`.

El generador muestra «Sin registros» en cada sección vacía de teléfonos o perfiles sociales. La consulta a gestión conserva la selección de personas activas. El servicio de reportes no mantiene una base de datos propia.

En el frontend web, abre **Informes PDF** y pulsa **Generar y descargar PDF**. El navegador guarda el archivo en Descargas. La descarga está respaldada por la [captura 07](docs/evidencias/07-reportes-descarga-pdf-web.png).

El PDF de ejemplo usa seis personas ficticias y muestra teléfonos activos e inactivos, perfiles sociales y numeración en dos páginas. [Ver PDF de ejemplo](docs/reporte_ejemplo.pdf)

La captura 07 respalda la descarga desde la aplicación desplegada. La copia del PDF de producción queda pendiente hasta disponer de un archivo cuyo contenido sea íntegramente ficticio. [Índice de evidencias](docs/evidencias/README.md)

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

Para PKCE, usa los valores del cliente de prueba. `oauthPlataforma` admite `web`, `android` o `academico` si el modo está habilitado, y `oauthDesafio` es el SHA-256 hexadecimal del verificador original. Las solicitudes de verificación y canje, compartidas en la carpeta de Google, también sirven para Facebook. Si el cliente devuelve una solicitud de verificación, completa `oauthSolicitud`, `codigoVerificacion` y `oauthVerificador`. La respuesta guarda el código temporal. Si el cliente ya devolvió un código temporal, completa `oauthCodigoTemporal` directamente. Canjéalo con el mismo verificador antes de que expire o se consuma. La colección envía `codigo` y guarda el JWT al recibir HTTP 200. En la carpeta de pruebas negativas, un código ficticio mal formado comprueba HTTP 401.

La variante heredada solo se documenta para desarrollo local. Requiere `NODE_ENV=development`, `OAUTH_ALLOW_LEGACY_POSTMAN=true` y un `APP_REDIRECT_URL` local con la ruta `/api/auth/oauth/resultado`. Las solicitudes marcadas **legado local** omiten el verificador y requieren dejar vacío `oauthVerificador`. Usa esta variante únicamente si necesitas comprobar el destino heredado. Las credenciales, códigos y tokens quedan fuera de los archivos exportados.

### Demostración académica con navegador y Postman

Para un entorno local aislado, configura `OAUTH_MODO_ACADEMICO=true`, `APP_REDIRECT_URL=http://localhost:3001/api/auth/oauth/resultado` y conserva `OAUTH_ALLOW_LEGACY_POSTMAN=false`. En un despliegue autorizado, conserva el modo legado deshabilitado y usa exactamente `https://personal-autenticacion.onrender.com/api/auth/oauth/resultado` como `APP_REDIRECT_URL`. Si el navegador muestra una advertencia de seguridad, detén la prueba.

1. Genera un par PKCE para un solo intento en PowerShell. La terminal muestra únicamente la URL de inicio con el desafío.

   ```powershell
   $baseOAuth = 'http://localhost:3001'
   $proveedorOAuth = 'google' # También puede ser facebook
   $pkce = node -e "const c=require('node:crypto');const v=c.randomBytes(32).toString('hex');console.log(JSON.stringify({verificador:v,desafio:c.createHash('sha256').update(v).digest('hex')}));" | ConvertFrom-Json
   "$baseOAuth/api/auth/${proveedorOAuth}?plataforma=academico&desafio=$($pkce.desafio)"
   ```

2. Abre esa URL en el navegador y completa el recorrido en la misma sesión para conservar la cookie de `state`. El destino muestra el JSON de `/api/auth/oauth/resultado`. La URL de retorno lleva `codigo` y el JSON conserva el campo `code` para los clientes existentes.
3. Si el retorno indica `requiereVerificacion`, envía `solicitud`, el `codigo` recibido por correo y el `verificador` original como JSON a `POST /api/auth/oauth/verificar-correo`. Usa el código temporal que devuelve esa respuesta en el paso siguiente.
4. En Postman, envía `POST /api/auth/oauth/token` con `Content-Type: application/json` y el cuerpo `{"codigo":"{{oauthCodigoTemporal}}","verificador":"{{oauthVerificador}}"}`. Guarda los valores solo en variables locales de prueba. Pasa el valor de `$pkce.verificador` de forma privada al cuerpo, fuera de la URL. El canje correcto responde `200` con el JWT en JSON. Un código inválido, vencido o ya canjeado responde `401`. Su vigencia es de cinco minutos.
5. Usa la colección existente en el entorno local aislado. La colección limita las solicitudes de prueba al entorno local. Para una demostración publicada y autorizada, usa una solicitud manual específica de Postman, con las mismas restricciones de PKCE y sin exportar el JWT, el código ni el verificador. Elimina los valores de prueba al terminar.

Si el usuario cancela la autenticación, el retorno académico responde HTTP `400` con el mensaje `Autenticación OAuth cancelada`. Si el acceso no puede completarse, responde HTTP `400` con `No se pudo completar la autenticación OAuth`, sin exponer información interna del proveedor. El endpoint de resultado no acredita por sí solo la validez del código; esta se comprueba durante el canje.

## 20. Despliegue en Render y Vercel

### Render: APIs

Despliega cada rama backend en un servicio Render independiente:

| Servicio Render | Rama backend | Comando de instalación | Comando de inicio |
|---|---|---|---|
| Autenticación | `srv-autenticacion` | `npm install` | `npm start` |
| Gestión | `srv-gestion` | `npm install` | `npm start` |
| Reportes | `srv-reportes` | `npm install` | `npm start` |

En cada servicio configura las variables requeridas para ese microservicio. Render debe proporcionar `PORT`; reportes debe usar la URL HTTPS publicada de gestión; autenticación debe tener los callback URLs de proveedor y retorno web autorizados. No subas secretos al repositorio.

El modo académico se configuró en Render, según la confirmación de la autora, con:

- `OAUTH_MODO_ACADEMICO=true`
- `APP_REDIRECT_URL=https://personal-autenticacion.onrender.com/api/auth/oauth/resultado`
- `OAUTH_ALLOW_LEGACY_POSTMAN=false`

GitHub publica `c1161ce` en `srv-autenticacion` y `c5241cf` en `srv-reportes`. La disponibilidad HTTP registrada el 4 de diciembre de 2026 confirma que Autenticación respondió. El SHA activo en Render y los recorridos OAuth reales requieren comprobaciones independientes.

### Vercel: frontend

Conecta el repositorio `Anita023/frontend-personal`, rama `main`, y configura las variables `EXPO_PUBLIC_*` con las URLs de producción. El proyecto tiene `npm run build` para `expo export --platform all`; verifica en Vercel que la salida web (`dist`) y las reglas de `vercel.json` correspondan a la configuración del proyecto. El archivo de rewrites estático conserva los recursos exportados de Expo y permite resolver las rutas de la app al acceder directamente o actualizar el navegador.

Antes de habilitar el acceso con cada proveedor en producción, valida sus callbacks y el recorrido en las plataformas correspondientes. Detén la prueba si el navegador muestra una advertencia de seguridad.

## 21. Enlaces de los servicios publicados

[Repositorio del backend](https://github.com/Anita023/Trabajo_Final) · [Repositorio del frontend](https://github.com/Anita023/frontend-personal)

| Componente | URL |
|---|---|
| Autenticación | [https://personal-autenticacion.onrender.com](https://personal-autenticacion.onrender.com) |
| Gestión | [https://personal-gestion.onrender.com](https://personal-gestion.onrender.com) |
| Reportes | [https://personal-reportes.onrender.com](https://personal-reportes.onrender.com) |
| Frontend | [https://frontend-personal-gamma.vercel.app/](https://frontend-personal-gamma.vercel.app/) |

## 22. Resultados reales de las pruebas realizadas

Los resultados corresponden a ejecuciones anteriores. Las 94 pruebas automatizadas y las 21 comprobaciones funcionales se presentan por separado de la prueba manual reportada de Google OAuth.

| Grupo | Aprobadas | Alcance |
|---|---:|---|
| Autenticación | 49 | Registro, errores, sesión, seguridad, proxy y retorno académico OAuth con datos ficticios o mocks. |
| Gestión | 12 | Errores, JWT y CORS con pruebas HTTP locales. |
| Reportes | 26 | Contenido y paginación del PDF, fallos de gestión y CORS. |
| Frontend | 7 | Validación del formulario y compatibilidad del inicio de sesión. |
| **Total automatizadas** | **94** | Suites de Node.js. |
| Funcionales web | 10 | Comprobaciones manuales aprobadas. |
| Funcionales Android | 11 | Comprobaciones aprobadas mediante Expo Go, con OAuth deshabilitado. |
| **Total acumulado** | **115** | 94 automatizadas y 21 funcionales. |

Las suites de los tres servicios se ejecutan con `npm.cmd test`. En el frontend, la suite se ejecuta con `node --test test/validacionAuth.test.mjs`.

La comprobación pública del paso 58.1 obtuvo HTTP 200 en los GET de estado y en `/oauth-retorno`, validó el preflight de los tres servicios y comprobó HTTP 401 sin JWT. La revisión del PDF ficticio de dos páginas y la exportación Expo web y Android forman parte de la evidencia previa. El total acumulado de la tabla corresponde únicamente a las suites y a los recorridos funcionales contabilizados.

## 23. Limitaciones y pruebas pendientes

- **Google OAuth:** el inicio de sesión funcionó según la prueba manual reportada. Falta una evidencia publicable de ese recorrido. La prueba reportada no confirma el estado de la revisión de seguridad de Google.
- **Facebook OAuth:** el flujo está implementado. La validación integral en producción sigue pendiente por las restricciones de Meta.
- OAuth en Android requiere una development build. Las comprobaciones de Expo Go se realizaron con OAuth deshabilitado.
- El retorno académico mediante `APP_REDIRECT_URL` está implementado, probado con simulaciones y configurado en Render. Su recorrido completo con proveedores reales continúa pendiente.
- El registro y las operaciones de escritura se probaron anteriormente. Después de las últimas correcciones no se repitió el recorrido integral de escritura. Actualmente no hay una base de datos aislada para repetirlo.
- Los scripts SQL están disponibles para una instalación nueva. Su ejecución integral en una base aislada queda pendiente.
- El [índice de las 18 evidencias seleccionadas](docs/evidencias/README.md) explica qué respalda cada captura y qué validaciones siguen sin captura publicable.
- Una auditoría anterior del frontend registró tres hallazgos moderados transitivos asociados a Expo y `minimatch`. Su estado actual no se volvió a comprobar.

## 24. Autoría y conclusiones

Proyecto académico individual de **Anita023**, aprendiz del SENA. La solución separa autenticación, gestión y reportes, integra una interfaz Expo y documenta los controles que sí existen en el código revisado.

La arquitectura permite desarrollar y desplegar cada API de manera independiente. La entrega distingue las comprobaciones automatizadas, los recorridos funcionales aprobados y las validaciones de OAuth aún pendientes.
