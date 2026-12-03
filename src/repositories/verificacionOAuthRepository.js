
// Importamos la conexión a PostgreSQL.
const sql = require('../config/db');

// Invalida las solicitudes anteriores de una identidad OAuth.
async function invalidarAnteriores(
    proveedor,
    proveedorId,
    db = sql
) {

    await db`
        UPDATE authentication.verificacion_oauth
        SET usado = true
        WHERE proveedor = ${proveedor}
        AND proveedor_id = ${proveedorId}
        AND usado = false
    `;
}

// Crea una solicitud de verificación OAuth.
// El código tendrá una duración de 15 minutos.
async function crear(datos, db = sql) {

    const rows = await db`
        INSERT INTO authentication.verificacion_oauth (
            hash_solicitud,
            proveedor,
            proveedor_id,
            correo,
            nombre,
            hash_codigo,
            desafio,
            vence_en,
            intentos,
            usado
        )
        VALUES (
            ${datos.hashSolicitud},
            ${datos.proveedor},
            ${datos.proveedorId},
            ${datos.correo},
            ${datos.nombre},
            ${datos.hashCodigo},
            ${datos.desafio},
            CURRENT_TIMESTAMP + INTERVAL '15 minutes',
            0,
            false
        )
        RETURNING id
    `;

    return rows[0];
}

// Busca una solicitud de verificación.
// Bloqueamos el registro dentro de una transacción
// para evitar verificaciones simultáneas.
async function buscarSolicitud(
    hashSolicitud,
    desafio,
    db = sql
) {

    const rows = await db`
        SELECT
            id,
            proveedor,
            proveedor_id,
            correo,
            nombre,
            hash_codigo,
            desafio,
            intentos,
            usado,
            vence_en <= CURRENT_TIMESTAMP AS expirado
        FROM authentication.verificacion_oauth
        WHERE hash_solicitud = ${hashSolicitud}
        AND desafio IS NOT DISTINCT FROM ${desafio}::text
        FOR UPDATE
    `;

    return rows[0] || null;
}

// Registra un intento incorrecto.
// Invalida la solicitud al alcanzar cinco intentos.
async function aumentarIntentos(id, db = sql) {

    await db`
        UPDATE authentication.verificacion_oauth
        SET
            intentos = intentos + 1,
            usado = (intentos + 1 >= 5)
        WHERE id = ${id}
        AND usado = false
        AND intentos < 5
    `;
}

// Marca una solicitud como utilizada.
// Impide reutilizar un código de verificación.
async function marcarUsado(id, db = sql) {

    await db`
        UPDATE authentication.verificacion_oauth
        SET usado = true
        WHERE id = ${id}
    `;
}

// Cuenta las solicitudes realizadas durante los últimos 15 minutos.
async function contarSolicitudesRecientes(
    proveedor,
    proveedorId,
    db = sql
) {

    const rows = await db`
        SELECT COUNT(*)::integer AS total
        FROM authentication.verificacion_oauth
        WHERE proveedor = ${proveedor}
        AND proveedor_id = ${proveedorId}
        AND creado_en > CURRENT_TIMESTAMP - INTERVAL '15 minutes'
    `;

    return rows[0].total;
}

// Exportamos las operaciones del repositorio.
module.exports = {
    invalidarAnteriores,
    crear,
    buscarSolicitud,
    aumentarIntentos,
    marcarUsado,
    contarSolicitudesRecientes
};