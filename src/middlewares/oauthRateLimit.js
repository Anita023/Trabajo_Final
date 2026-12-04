
// Importamos la librería para limitar solicitudes.
const { rateLimit } = require('express-rate-limit');

const codigosDiagnostico = new Set([
    'ERR_ERL_UNEXPECTED_X_FORWARDED_FOR',
    'ERR_ERL_PERMISSIVE_TRUST_PROXY',
    'ERR_ERL_FORWARDED_HEADER',
    'ERR_ERL_INVALID_IP_ADDRESS',
    'ERR_ERL_UNDEFINED_IP_ADDRESS'
]);

function registrarDiagnostico(error) {
    const codigo = codigosDiagnostico.has(error?.code) ? error.code : 'AVISO_LIMITADOR';
    console.warn(JSON.stringify({ evento: 'limitador_oauth', codigo }));
}

const logger = { warn: registrarDiagnostico, error: registrarDiagnostico };

// Limita los inicios de autenticación OAuth.
const limitarInicioOAuth = rateLimit({

    // Ventana de tiempo de 15 minutos.
    windowMs: 15 * 60 * 1000,

    // Máximo de 10 solicitudes por dirección IP.
    limit: 10,

    standardHeaders: true,
    legacyHeaders: false,
    logger,

    // Respuesta con el formato de errores del proyecto.
    message: {
        error: 'Demasiadas solicitudes. Intenta más tarde',
        detalles: []
    }
});

// Limita las solicitudes de verificación del correo.
const limitarVerificacionOAuth = rateLimit({

    windowMs: 15 * 60 * 1000,

    // Máximo de 20 solicitudes por dirección IP.
    limit: 20,

    standardHeaders: true,
    legacyHeaders: false,
    logger,

    message: {
        error: 'Demasiados intentos de verificación',
        detalles: []
    }
});

// Exportamos los middlewares.
module.exports = {
    limitarInicioOAuth,
    limitarVerificacionOAuth
};
