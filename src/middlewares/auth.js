// Importamos la librería para verificar los tokens JWT.
const jwt = require('jsonwebtoken');

// Importamos la configuración del microservicio.
const config = require('../config/env');

// Importamos nuestra clase personalizada de errores.
const AppError = require('../errors/AppError');

// Middleware encargado de proteger las rutas.
function auth(req, res, next) {

    // Obtenemos el encabezado de autorización.
    const authorization = req.headers.authorization;

    // Comprobamos que exista un token de tipo Bearer.
    if (
        !authorization ||
        !authorization.startsWith('Bearer ')
    ) {
        return next(
            new AppError('Token requerido', 401)
        );
    }

    // Extraemos el token.
    const token = authorization.slice(7).trim();

    try {

        // Verificamos la firma y la expiración del JWT.
        const usuario = jwt.verify(
            token,
            config.jwtSecret,
            {
                algorithms: ['HS256']
            }
        );

        // Validamos los datos necesarios del usuario.
        if (
            !Number.isInteger(usuario.id) ||
            usuario.id <= 0 ||
            typeof usuario.correo !== 'string' ||
            !usuario.correo.trim()
        ) {
            return next(
                new AppError('Token inválido', 401)
            );
        }

        // Guardamos los datos del usuario autenticado.
        req.usuario = usuario;

        // Conservamos el token para consultar gestión.
        req.token = token;

        // Continuamos hacia la siguiente función.
        next();

    } catch (error) {

        // Identificamos si el token ha expirado.
        if (error.name === 'TokenExpiredError') {
            return next(
                new AppError('Token expirado', 401)
            );
        }

        // Rechazamos cualquier otro token inválido.
        return next(
            new AppError('Token inválido', 401)
        );
    }
}

// Exportamos el middleware.
module.exports = auth;