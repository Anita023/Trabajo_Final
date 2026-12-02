// Importamos la conexión a PostgreSQL.
const sql = require('../config/db');

// Invalida los códigos anteriores de una cuenta.
async function invalidarAnteriores(cuentaId, db = sql) {
    await db`
        UPDATE authentication.codigo_verificacion
        SET usado = true
        WHERE cuenta_id = ${cuentaId}
        AND usado = false
    `;
}

// Crea un código con una duración de 15 minutos.
async function crear(cuentaId, hashCodigo, db = sql) {
    const rows = await db`
        INSERT INTO authentication.codigo_verificacion (
            cuenta_id,
            tipo,
            hash_codigo,
            intentos,
            vence_en,
            usado,
            creado_en
        )
        VALUES (
            ${cuentaId},
            'codigo',
            ${hashCodigo},
            0,
            CURRENT_TIMESTAMP + INTERVAL '15 minutes',
            false,
            CURRENT_TIMESTAMP
        )
        RETURNING id, cuenta_id, vence_en
    `;

    return rows[0];
}

// Busca el último código disponible.
// El bloqueo evita verificaciones simultáneas.
async function buscarActivo(cuentaId, db) {
    const rows = await db`
        SELECT
            *,
            vence_en <= CURRENT_TIMESTAMP AS expirado
        FROM authentication.codigo_verificacion
        WHERE cuenta_id = ${cuentaId}
        AND tipo = 'codigo'
        AND usado = false
        ORDER BY id DESC
        LIMIT 1
        FOR UPDATE
    `;

    return rows[0] || null;
}

// Aumenta los intentos y bloquea el código al llegar a cinco.
async function aumentarIntentos(id, db = sql) {
    await db`
        UPDATE authentication.codigo_verificacion
        SET
            intentos = intentos + 1,
            usado = (intentos + 1 >= 5)
        WHERE id = ${id}
        AND usado = false
    `;
}

// Marca un código como utilizado.
async function marcarUsado(id, db = sql) {
    await db`
        UPDATE authentication.codigo_verificacion
        SET usado = true
        WHERE id = ${id}
    `;
}

// Exportamos las operaciones del repositorio.
module.exports = {
    invalidarAnteriores,
    crear,
    buscarActivo,
    aumentarIntentos,
    marcarUsado
};