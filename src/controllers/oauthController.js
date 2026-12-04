
// Importamos el servicio de autenticación OAuth.
const oauthService = require('../services/oauthService');

// Importamos la clase personalizada de errores.
const AppError = require('../errors/AppError');

// Configuración de seguridad de las cookies OAuth.
const opcionesCookie = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/api/auth'
};

// Configura las cabeceras de seguridad.
function protegerRespuesta(res) {

    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
}

// Función reutilizable para iniciar la autenticación OAuth.
async function iniciarProveedor(proveedor, req, res, next) {

    try {

        protegerRespuesta(res);

        const resultado =
            await oauthService.iniciarOAuth(proveedor, req.query);

        // Guardamos una cookie independiente por proveedor.
        res.cookie(
            `oauth_state_${proveedor}`,
            resultado.state,
            opcionesCookie
        );

        // Redireccionamos al proveedor correspondiente.
        res.redirect(resultado.url);

    } catch (error) {
        next(error);
    }
}

// Función reutilizable para procesar respuestas OAuth.
async function procesarProveedor(proveedor, req, res, next) {

    try {

        protegerRespuesta(res);

        // Identificamos la cookie del proveedor.
        const nombreCookie = `oauth_state_${proveedor}`;

        // Recuperamos el estado guardado en el navegador.
        const estadoNavegador = req.cookies?.[nombreCookie];

        // Eliminamos la cookie después de recuperarla.
        res.clearCookie(nombreCookie, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/api/auth'
        });

        // Validamos la respuesta del proveedor.
        const url = await oauthService.procesarCallback(
            proveedor,
            req.query,
            estadoNavegador
        );

        // Redireccionamos con el resultado del proceso.
        res.redirect(url);

    } catch (error) {
        next(error);
    }
}

// Inicia la autenticación mediante Google.
async function google(req, res, next) {

    return iniciarProveedor(
        'google',
        req,
        res,
        next
    );
}

// Procesa la respuesta de Google.
async function googleCallback(req, res, next) {

    return procesarProveedor(
        'google',
        req,
        res,
        next
    );
}

// Inicia la autenticación mediante Facebook.
async function facebook(req, res, next) {

    return iniciarProveedor(
        'facebook',
        req,
        res,
        next
    );
}

// Procesa la respuesta de Facebook.
async function facebookCallback(req, res, next) {

    return procesarProveedor(
        'facebook',
        req,
        res,
        next
    );
}

// Verifica el correo electrónico de una identidad OAuth.
async function verificarCorreoOAuth(req, res, next) {

    try {

        protegerRespuesta(res);

        // Enviamos los datos al servicio de verificación.
        const resultado =
            await oauthService.verificarCorreoOAuth(req.body);

        // Devolvemos el código temporal de intercambio.
        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Intercambia el código temporal por un token JWT.
async function intercambiarCodigo(req, res, next) {

    try {

        protegerRespuesta(res);

        const resultado =
            await oauthService.intercambiarCodigo(req.body);

        // Devolvemos el token y los datos públicos.
        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Muestra el resultado del proceso OAuth.
// Permite realizar pruebas sin un frontend.
function resultadoOAuth(req, res, next) {

    try {

        protegerRespuesta(res);

        const {
            codigo,
            code,
            solicitud,
            requiereVerificacion,
            error
        } = req.query;

        // Controlamos la cancelación o el acceso incompleto.
        if (error !== undefined) {
            if (error === 'cancelado') {
                throw new AppError(
                    'Autenticación OAuth cancelada',
                    400
                );
            }

            throw new AppError(
                'No se pudo completar la autenticación OAuth',
                400
            );
        }

        // Comprobamos si se requiere verificar el correo.
        if (requiereVerificacion === 'true') {

            // Validamos el identificador de la solicitud.
            if (
                typeof solicitud !== 'string' ||
                !/^[a-f0-9]{64}$/.test(solicitud)
            ) {
                throw new AppError(
                    'Solicitud de verificación inválida',
                    400
                );
            }

            // Indicamos que debe comprobarse el correo.
            return res.status(200).json({
                mensaje: 'Revisa tu correo electrónico',
                requiereVerificacion: true,
                solicitud,
                instrucciones:
                    'Envía la solicitud y el código recibido en POST /api/auth/oauth/verificar-correo'
            });
        }

        // El retorno académico admite el nombre de campo original como alias.
        const codigoTemporal = codigo ?? code;
        if (
            (codigo !== undefined && code !== undefined && codigo !== code) ||
            typeof codigoTemporal !== 'string' ||
            !/^[a-f0-9]{64}$/.test(codigoTemporal)
        ) {
            throw new AppError(
                'Código OAuth requerido o inválido',
                400
            );
        }

        // Mostramos el resultado de la autenticación.
        res.status(200).json({
            mensaje: 'Autenticación OAuth completada',
            code: codigoTemporal,
            instrucciones:
                'Intercambia el código en POST /api/auth/oauth/token'
        });

    } catch (error) {
        next(error);
    }
}

// Exportamos las funciones del controlador.
module.exports = {
    google,
    googleCallback,
    facebook,
    facebookCallback,
    verificarCorreoOAuth,
    intercambiarCodigo,
    resultadoOAuth
};
