// Importamos la configuración del microservicio.
const config = require('../config/env');

// Importamos nuestra clase personalizada de errores.
const AppError = require('../errors/AppError');

// Función para consultar las personas registradas.
async function obtenerPersonas(token) {

    // Construimos la URL del microservicio de gestión.
    const url = `${config.gestionUrl}/api/usuarios/completo`;

    try {

        // Realizamos la petición HTTP al servicio de gestión.
        const respuesta = await fetch(url, {
            method: 'GET',

            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            },

            // Establecemos un tiempo máximo de espera.
            signal: AbortSignal.timeout(config.timeout)
        });

        // Verificamos si el servicio no está disponible.
        if (respuesta.status === 503) {
            throw new AppError(
                'El microservicio de gestión no está disponible',
                503
            );
        }

        // Comprobamos si la petición fue exitosa.
        if (!respuesta.ok) {
            throw new AppError(
                'Error al consultar el microservicio de gestión',
                502
            );
        }

        // Convertimos la respuesta a formato JSON.
        const personas = await respuesta.json();

        // Validamos que la respuesta sea una lista.
        if (!Array.isArray(personas)) {
            throw new AppError(
                'Respuesta inválida del microservicio de gestión',
                502
            );
        }

        // Retornamos las personas obtenidas.
        return personas;

    } catch (error) {

        // Conservamos los errores que ya fueron controlados.
        if (error instanceof AppError) {
            throw error;
        }

        // Controlamos los errores por tiempo de espera.
        if (
            error.name === 'TimeoutError' ||
            error.name === 'AbortError'
        ) {
            throw new AppError(
                'El microservicio de gestión tardó demasiado en responder',
                503
            );
        }

        // Controlamos las respuestas JSON inválidas.
        if (error instanceof SyntaxError) {
            throw new AppError(
                'Respuesta inválida del microservicio de gestión',
                502
            );
        }

        // Controlamos los errores de conexión.
        throw new AppError(
            'No fue posible conectar con el microservicio de gestión',
            503
        );
    }
}

// Exportamos la función.
module.exports = {
    obtenerPersonas
};