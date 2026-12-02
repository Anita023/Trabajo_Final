
// Importamos la librería para limitar solicitudes.
const { rateLimit } = require('express-rate-limit');

// Limita los inicios de autenticación OAuth.
const limitarInicioOAuth = rateLimit({

    // Ventana de tiempo de 15 minutos.
    windowMs: 15 * 60 * 1000,

    // Máximo de 10 solicitudes por dirección IP.
    limit: 10,

    standardHeaders: true,
    legacyHeaders: false,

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
