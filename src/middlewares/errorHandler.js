const AppError = require('../errors/AppError');

const erroresDeSolicitud = new Map([
    ['entity.parse.failed', [400, 'JSON inválido']],
    ['entity.too.large', [413, 'El cuerpo de la solicitud es demasiado grande']],
    ['charset.unsupported', [415, 'Codificación de texto no admitida']],
    ['encoding.unsupported', [415, 'Codificación del cuerpo no admitida']],
    ['request.size.invalid', [400, 'Solicitud inválida']]
]);

const erroresDeDatos = new Map([
    ['23505', [409, 'El registro ya existe']],
    ['23503', [409, 'La operación entra en conflicto con registros relacionados']],
    ['23514', [400, 'Datos inválidos']]
]);

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        // Una respuesta iniciada no puede cambiar a JSON. Cierra sin propagar el error original.
        return res.destroy();
    }

    const conocido = erroresDeSolicitud.get(err.type) ?? erroresDeDatos.get(err.code);
    if (conocido) {
        const [status, error] = conocido;
        return res.status(status).json({ error, detalles: [] });
    }

    if (err instanceof URIError && err.status === 400) {
        return res.status(400).json({ error: 'Ruta inválida', detalles: [] });
    }

    const controlado = err instanceof AppError &&
        Number.isInteger(err.status) && err.status >= 400 && err.status <= 599;
    const status = controlado ? err.status : 500;
    // Los mensajes controlados de 502/503 forman parte del contrato de las APIs.
    const mensajePublico = controlado && (status < 500 || status === 502 || status === 503);

    return res.status(status).json({
        error: mensajePublico ? err.message : 'Error interno del servidor',
        detalles: mensajePublico && Array.isArray(err.detalles) ? err.detalles : []
    });
}

module.exports = errorHandler;
