// Importamos la conexión a PostgreSQL.
const sql = require('../config/db');

// Guarda un estado OAuth con una duración de 10 minutos.
async function crearEstado(state, proveedor, retorno, db = sql) {

    await db`
        INSERT INTO authentication.oauth_state (
            state,
            proveedor,
            plataforma,
            desafio,
            vence_en,
            usado
        )
        VALUES (
            ${state},
            ${proveedor},
            ${retorno.plataforma},
            ${retorno.desafio},
            CURRENT_TIMESTAMP + INTERVAL '10 minutes',
            false
        )
    `;
}

// Valida y consume el estado OAuth una sola vez.
async function consumirEstado(state, proveedor, db = sql) {

    const rows = await db`
        UPDATE authentication.oauth_state
        SET usado = true
        WHERE state = ${state}
        AND proveedor = ${proveedor}
        AND usado = false
        AND vence_en > CURRENT_TIMESTAMP
        RETURNING plataforma, desafio
    `;

    return rows[0] || null;
}

// Busca una identidad registrada mediante Google o Facebook.
async function buscarIdentidad(
    proveedor,
    proveedorId,
    db = sql
) {

    const rows = await db`
        SELECT
            id,
            cuenta_id,
            proveedor,
            proveedor_id
        FROM authentication.identidad_proveedor
        WHERE proveedor = ${proveedor}
        AND proveedor_id = ${proveedorId}
    `;

    return rows[0] || null;
}

// Vincula una identidad externa con una cuenta.
async function crearIdentidad(
    cuentaId,
    proveedor,
    proveedorId,
    db = sql
) {

    const rows = await db`
        INSERT INTO authentication.identidad_proveedor (
            cuenta_id,
            proveedor,
            proveedor_id
        )
        VALUES (
            ${cuentaId},
            ${proveedor},
            ${proveedorId}
        )
        RETURNING id, cuenta_id, proveedor, proveedor_id
    `;

    return rows[0];
}

// Verifica una cuenta mediante OAuth e invalida
// la contraseña anterior si no estaba verificada.
async function verificarCuentaOAuth(id, db = sql) {

    const rows = await db`
        UPDATE authentication.cuenta
        SET
            password_hash = CASE
                WHEN verificada = false THEN NULL
                ELSE password_hash
            END,
            verificada = true
        WHERE id = ${id}
        RETURNING
            id,
            correo,
            nombre,
            password_hash,
            verificada,
            creada_en
    `;

    return rows[0] || null;
}

// Guarda el hash del código temporal.
// El código tiene una duración máxima de cinco minutos.
async function crearCodigoOAuth(
    hashCodigo,
    cuentaId,
    desafio,
    db = sql
) {

    await db`
        INSERT INTO authentication.codigo_oauth (
            hash_codigo,
            cuenta_id,
            desafio,
            vence_en,
            usado
        )
        VALUES (
            ${hashCodigo},
            ${cuentaId},
            ${desafio},
            CURRENT_TIMESTAMP + INTERVAL '5 minutes',
            false
        )
    `;
}

// Consume el código temporal de forma atómica.
// Impide que el mismo código sea utilizado dos veces.
async function consumirCodigoOAuth(hashCodigo, desafio, db = sql) {

    const rows = await db`
        UPDATE authentication.codigo_oauth
        SET usado = true
        WHERE hash_codigo = ${hashCodigo}
        AND desafio IS NOT DISTINCT FROM ${desafio}::text
        AND usado = false
        AND vence_en > CURRENT_TIMESTAMP
        RETURNING cuenta_id
    `;

    return rows[0] || null;
}

// Exportamos las operaciones del repositorio.
module.exports = {
    crearEstado,
    consumirEstado,
    buscarIdentidad,
    crearIdentidad,
    verificarCuentaOAuth,
    crearCodigoOAuth,
    consumirCodigoOAuth
};