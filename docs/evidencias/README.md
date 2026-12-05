# Evidencias de Gestión de Personal

Selección de capturas históricas del 1 al 4 de diciembre de 2026. Las solicitudes de Postman a `localhost` corresponden a pruebas anteriores. Los paneles de Render muestran el estado en el momento de cada captura.

| Captura | Categoría | Fecha | Qué demuestra |
| --- | --- | --- | --- |
| [01-autenticacion-formulario-correo.png](01-autenticacion-formulario-correo.png) | autenticacion | 2026-12-04 | Formulario de acceso por correo con los campos vacíos e identificación del proyecto académico. |
| [02-autenticacion-perfil-sin-token.png](02-autenticacion-perfil-sin-token.png) | autenticacion | 2026-12-01 | Postman local. El perfil protegido responde HTTP 401 sin JWT. |
| [03-gestion-eliminacion-persona.png](03-gestion-eliminacion-persona.png) | gestion | 2026-12-01 | Postman local. La API de gestión confirma la eliminación de una ficha de persona con HTTP 200. |
| [04-gestion-eliminacion-telefono.png](04-gestion-eliminacion-telefono.png) | gestion | 2026-12-01 | Postman local. La API confirma la eliminación de un teléfono con HTTP 200. |
| [05-gestion-creacion-red-social.png](05-gestion-creacion-red-social.png) | gestion | 2026-12-01 | Postman local. La creación de una red de prueba devuelve HTTP 201. |
| [06-gestion-creacion-perfil-social.png](06-gestion-creacion-perfil-social.png) | gestion | 2026-12-01 | Postman local. La API crea un perfil con una URL de ejemplo y devuelve HTTP 201. |
| [07-reportes-descarga-pdf-web.png](07-reportes-descarga-pdf-web.png) | reportes | 2026-12-04 | El navegador confirma la descarga de un reporte PDF. La captura muestra el nombre del archivo y la descarga completada. |
| [08-reportes-rechazo-token-invalido.png](08-reportes-rechazo-token-invalido.png) | reportes | 2026-12-02 | Postman local. La ruta de reportes devuelve HTTP 401 ante un token inválido. |
| [09-base-de-datos-rls-authentication.png](09-base-de-datos-rls-authentication.png) | base-de-datos | 2026-12-03 | Consulta histórica del catálogo. Muestra el estado de RLS de parte del esquema authentication. |
| [10-base-de-datos-rls-oauth.png](10-base-de-datos-rls-oauth.png) | base-de-datos | 2026-12-03 | Continuación de la consulta del catálogo. Muestra RLS en oauth_state y verificacion_oauth. |
| [11-base-de-datos-rls-personal-management.png](11-base-de-datos-rls-personal-management.png) | base-de-datos | 2026-12-03 | Consulta histórica del catálogo. Muestra las tablas de personal_management y el estado de RLS. |
| [12-frontend-menu-cuenta-de-prueba.png](12-frontend-menu-cuenta-de-prueba.png) | frontend | 2026-12-04 | Menú de la cuenta de prueba con acceso a gestión, reportes y cierre de sesión. |
| [13-frontend-pantalla-retorno.png](13-frontend-pantalla-retorno.png) | frontend | 2026-12-02 | Pantalla de retorno de inicio de sesión. Evidencia visual de la ruta, sin validación del recorrido de Google o Facebook. |
| [14-despliegues-render-autenticacion.png](14-despliegues-render-autenticacion.png) | despliegues | 2026-12-02 | Consulta histórica al servicio público de autenticación en Render con respuesta HTTP 200. |
| [15-despliegues-render-gestion.png](15-despliegues-render-gestion.png) | despliegues | 2026-12-02 | Panel de Render con un despliegue exitoso de Gestión y su URL pública. |
| [16-despliegues-render-reportes.png](16-despliegues-render-reportes.png) | despliegues | 2026-12-02 | Panel de Render con un despliegue exitoso de Reportes y referencia a Gestión. |
| [17-pruebas-conflicto-red-vinculada.png](17-pruebas-conflicto-red-vinculada.png) | pruebas | 2026-12-01 | Postman local. HTTP 409 al intentar eliminar una red con registros relacionados. |
| [18-pruebas-conflicto-perfil-duplicado.png](18-pruebas-conflicto-perfil-duplicado.png) | pruebas | 2026-12-01 | Postman local. HTTP 409 al intentar crear un perfil social duplicado. |

El [PDF de ejemplo ficticio](../reporte_ejemplo.pdf) permite revisar el contenido y el formato. La captura 07 acredita la descarga en el navegador. Queda pendiente adjuntar un PDF del despliegue con datos íntegramente ficticios verificados.

## Cobertura pendiente de capturas publicables

- Registro, recepción y verificación por correo, y consulta exitosa del perfil. Las capturas candidatas con credenciales, códigos o datos identificables quedaron excluidas.
- OAuth real de Google y Facebook en producción, incluido el canje del código temporal. La pantalla de retorno solo respalda la existencia de esa pantalla.
- Ejecución funcional en Android y compartición del PDF desde Android.
- Capturas de las suites automatizadas y de las validaciones posteriores a las últimas correcciones. Los 94 resultados automatizados aprobados y las 21 comprobaciones funcionales anteriores se detallan en el [README principal](../../README.md).
- Panel de Vercel sin identificadores personales y cobertura visual completa de altas, consultas y actualizaciones de personas y teléfonos.
