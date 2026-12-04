// Cargamos las variables de entorno.
require('dotenv').config();
const { cargarOrigenesPermitidos } = require('./cors');

// Configuración del microservicio de reportes.
const config = {
    puerto: Number(
    process.env.NODE_ENV === 'production'
        ? process.env.PORT || 3002
        : process.env.REPORTES_PORT || 3002
),

    jwtSecret: process.env.JWT_SECRET,

    gestionUrl: (
        process.env.GESTION_API_URL ||
        'http://localhost:3000'
    ).replace(/\/+$/, ''),

    origenesCors: cargarOrigenesPermitidos(process.env),

    timeout: 15000
};

// Validamos que exista la clave para verificar los JWT.
if (!config.jwtSecret) {
    throw new Error('La variable JWT_SECRET es obligatoria');
}

// Validamos el puerto del servidor.
if (
    !Number.isInteger(config.puerto) ||
    config.puerto < 1 ||
    config.puerto > 65535
) {
    throw new Error('El puerto configurado no es válido');
}

// Validamos la dirección del microservicio de gestión.
const url = new URL(config.gestionUrl);

// En producción exigimos una conexión segura HTTPS.
if (
    process.env.NODE_ENV === 'production' &&
    url.protocol !== 'https:'
) {
    throw new Error('La API de gestión debe utilizar HTTPS');
}

// Permitimos HTTP únicamente para desarrollo local.
if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('La URL de gestión no es válida');
}

// Exportamos la configuración para reutilizarla.
module.exports = Object.freeze(config);