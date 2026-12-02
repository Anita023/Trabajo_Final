// Middleware centralizado para manejar errores.
function errorHandler(err, req, res, next) {

    // Detectamos registros duplicados en PostgreSQL.
    if (err.code === '23505') {
        return res.status(409).json({
            error: 'El registro ya existe',
            detalles: []
        });
    }

    const status = err.status || 500;

    if (status === 500) {
        console.error('Error interno:', err.code || err.name);
    }

    // Devolvemos una respuesta uniforme.
    return res.status(status).json({
        error: status === 500
            ? 'Error interno del servidor'
            : err.message,
        detalles: err.detalles || []
    });
}

module.exports = errorHandler;