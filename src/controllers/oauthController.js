
// Importamos el servicio de autenticación OAuth.
const oauthService = require('../services/oauthService');

// Importamos la clase personalizada de errores.
const AppError = require('../errors/AppError');

// Configuración de seguridad de la cookie OAuth.
const opcionesCookie = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/api/auth'
};

// Inicia la autenticación mediante Google.
async function google(req, res, next) {

    try {

        const resultado =
            await oauthService.iniciarOAuth('google');

        // Guardamos el estado en una cookie protegida.
        res.cookie(
            'oauth_state',
            resultado.state,
            opcionesCookie
        );

        // Redireccionamos al usuario hacia Google.
        res.redirect(resultado.url);

    } catch (error) {
        next(error);
    }
}

// Procesa la respuesta de Google.
async function googleCallback(req, res, next) {

    try {

        // Recuperamos el estado guardado en el navegador.
        const estadoNavegador = req.cookies?.oauth_state;

        // Eliminamos la cookie después de recuperarla.
        res.clearCookie('oauth_state', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/api/auth'
        });

        // Validamos la respuesta del proveedor.
        const url = await oauthService.procesarCallback(
            'google',
            req.query,
            estadoNavegador
        );

        // Evitamos almacenar respuestas de autenticación.
        res.set('Cache-Control', 'no-store');
        res.set('Referrer-Policy', 'no-referrer');

        // Redireccionamos con el código temporal.
        res.redirect(url);

    } catch (error) {
        next(error);
    }
}

// Intercambia el código temporal por un token JWT.
async function intercambiarCodigo(req, res, next) {

    try {

        const resultado =
            await oauthService.intercambiarCodigo(req.body);

        // Evitamos almacenar respuestas con tokens.
        res.set('Cache-Control', 'no-store');

        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Muestra el resultado del proceso OAuth.
// Esta ruta permite realizar pruebas sin un frontend.
function resultadoOAuth(req, res, next) {

    try {

        const { code } = req.query;

        if (
            typeof code !== 'string' ||
            !/^[a-f0-9]{64}$/.test(code)
        ) {
            throw new AppError(
                'Código OAuth requerido o inválido',
                400
            );
        }

        res.set('Cache-Control', 'no-store');
        res.set('Referrer-Policy', 'no-referrer');

        res.status(200).json({
            mensaje: 'Autenticación OAuth completada',
            code,
            instrucciones: 'Intercambia el código en POST /api/auth/oauth/token'
        });

    } catch (error) {
        next(error);
    }
}

// Exportamos las funciones del controlador.
module.exports = {
    google,
    googleCallback,
    intercambiarCodigo,
    resultadoOAuth
};
