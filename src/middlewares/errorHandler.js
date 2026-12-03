// Importamos nuestra clase personalizada de errores.
const AppError = require('../errors/AppError');

// Middleware centralizado para manejar errores.
function errorHandler(err, req, res, next) {

    // Si la respuesta ya comenzó, delegamos el error.
    if (res.headersSent) {
        return next(err);
    }

    // Identificamos si es un error controlado.
    const controlado = err instanceof AppError;

    // Obtenemos el código de estado HTTP.
    const status = controlado ? err.status : 500;

    // Definimos el mensaje que recibirá el usuario.
    const mensaje = controlado
        ? err.message
        : 'Error interno del servidor';

    // Obtenemos los detalles del error.
    const detalles = controlado
        ? err.detalles
        : [];

    // Registramos los errores internos sin mostrar secretos.
    if (status >= 500) {
        console.error('Error en reportes:', status);
    }

    // Respondemos con el formato exigido por el proyecto.
    return res.status(status).json({
        error: mensaje,
        detalles: detalles
    });
}

// Exportamos el middleware.
module.exports = errorHandler;