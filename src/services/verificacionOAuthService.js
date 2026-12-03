
// Importamos las dependencias.
const crypto = require('crypto');
const { hashVerificador } = require('../utils/retornoOAuth');

// Importamos la conexión a PostgreSQL.
const sql = require('../config/db');

// Importamos la clase personalizada de errores.
const AppError = require('../errors/AppError');

// Importamos el repositorio de verificación OAuth.
const verificacionOAuthRepository =
    require('../repositories/verificacionOAuthRepository');

// Importamos el servicio de correo electrónico.
const emailService = require('./emailService');

// Importamos las utilidades de seguridad.
const {
    generarCodigo,
    generarCodigoOAuth,
    hashCodigo
} = require('../utils/codigo');

// Inicia la verificación del correo de una identidad OAuth.
async function iniciarVerificacion(perfil, desafio) {

    // Validamos la información recibida del proveedor.
    if (
        perfil.proveedor !== 'facebook' ||
        !perfil.proveedorId ||
        !perfil.correo ||
        !perfil.nombre
    ) {
        throw new AppError(
            'Identidad OAuth inválida',
            400
        );
    }

    // Generamos un identificador temporal y un código.
    const solicitud = generarCodigoOAuth();
    const codigo = generarCodigo();

    // Guardamos la solicitud dentro de una transacción.
    await sql.begin(async (db) => {

        // Serializamos las solicitudes de una misma identidad.
        await db`
            SELECT pg_advisory_xact_lock(
                hashtextextended(
                    ${perfil.proveedor + ':' + perfil.proveedorId},
                    0
                )
            )
        `;
        // Consultamos las solicitudes de los últimos 15 minutos.
        const totalSolicitudes =
            await verificacionOAuthRepository.contarSolicitudesRecientes(
                perfil.proveedor,
                perfil.proveedorId,
                db
            );

        // Permitimos un máximo de tres solicitudes por identidad.
        if (totalSolicitudes >= 3) {
            throw new AppError(
                'Demasiadas solicitudes de verificación. Intenta más tarde',
                429
            );
        }

        // Invalidamos las solicitudes anteriores.
        await verificacionOAuthRepository.invalidarAnteriores(
            perfil.proveedor,
            perfil.proveedorId,
            db
        );

        // Guardamos únicamente los hashes.
        await verificacionOAuthRepository.crear({
            desafio,
            hashSolicitud: hashCodigo(solicitud),
            proveedor: perfil.proveedor,
            proveedorId: perfil.proveedorId,
            correo: perfil.correo,
            nombre: perfil.nombre,
            hashCodigo: hashCodigo(solicitud + ':' + codigo)
        }, db);
    });

    // Enviamos el código mediante EmailJS.
    await emailService.enviarCodigo(
        perfil.correo,
        perfil.nombre,
        codigo
    );

    // Devolvemos el identificador temporal.
    // Nunca devolvemos el código enviado al correo.
    return {
        mensaje: 'Revisa tu correo electrónico',
        solicitud,
        requiereVerificacion: true
    };
}

// Comprueba el código de verificación.
// Debe ejecutarse dentro de una transacción.
async function comprobarCodigo(datos, db) {

    const { solicitud, codigo, verificador } = datos || {};

    // Validamos el formato de los datos recibidos.
    if (
        typeof solicitud !== 'string' ||
        !/^[a-f0-9]{64}$/.test(solicitud) ||
        typeof codigo !== 'string' ||
        !/^\d{6}$/.test(codigo)
    ) {
        return {
            error: 'Solicitud o código inválido',
            status: 400
        };
    }

    // Buscamos la solicitud y bloqueamos el registro.
    const registro =
        await verificacionOAuthRepository.buscarSolicitud(
            hashCodigo(solicitud),
            hashVerificador(verificador),
            db
        );

    // Comprobamos que exista.
    if (!registro) {
        return {
            error: 'Solicitud no disponible',
            status: 400
        };
    }

    // Comprobamos el límite de intentos.
    if (registro.intentos >= 5) {
        return {
            error: 'Se superó el límite de intentos',
            status: 429
        };
    }

    // Impedimos reutilizar solicitudes.
    if (registro.usado) {
        return {
            error: 'La solicitud ya fue utilizada',
            status: 400
        };
    }

    // Comprobamos el vencimiento.
    if (registro.expirado) {

        await verificacionOAuthRepository.marcarUsado(
            registro.id,
            db
        );

        return {
            error: 'El código ha expirado',
            status: 400
        };
    }

    // Comparamos los hashes de forma segura.
    const recibido = Buffer.from(
        hashCodigo(solicitud + ':' + codigo),
        'hex'
    );

    const guardado = Buffer.from(
        registro.hash_codigo,
        'hex'
    );

    const coincide =
        recibido.length === guardado.length &&
        crypto.timingSafeEqual(recibido, guardado);

    // Registramos los intentos incorrectos.
    if (!coincide) {

        await verificacionOAuthRepository.aumentarIntentos(
            registro.id,
            db
        );

        if (registro.intentos + 1 >= 5) {
            return {
                error: 'Se superó el límite de intentos',
                status: 429
            };
        }

        return {
            error: 'Código de verificación incorrecto',
            status: 400
        };
    }

    // Marcamos la solicitud como utilizada.
    await verificacionOAuthRepository.marcarUsado(
        registro.id,
        db
    );

    // Devolvemos la identidad con el correo comprobado.
    return {
        desafio: registro.desafio,
        perfil: {
            proveedor: registro.proveedor,
            proveedorId: registro.proveedor_id,
            correo: registro.correo,
            nombre: registro.nombre,
            correoVerificado: true
        }
    };
}

// Exportamos las operaciones del servicio.
module.exports = {
    iniciarVerificacion,
    comprobarCodigo
};
