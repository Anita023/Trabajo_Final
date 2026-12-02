
// Importamos la conexión a PostgreSQL.
const sql = require('../config/db');

// Busca una cuenta por correo electrónico.
async function buscarPorCorreo(correo, db = sql, bloquear = false) {
    const rows = await db`
        SELECT id, correo, nombre, password_hash,
               verificada, creada_en
        FROM authentication.cuenta
        WHERE correo = ${correo}
        ${bloquear ? db`FOR UPDATE` : db``}
    `;

    return rows[0] || null;
}

// Busca una cuenta por su identificador.
async function buscarPorId(id, db = sql) {
    const rows = await db`
        SELECT id, correo, nombre, password_hash,
               verificada, creada_en
        FROM authentication.cuenta
        WHERE id = ${id}
    `;

    return rows[0] || null;
}

// Registra una nueva cuenta.
async function crear({
    correo,
    nombre,
    passwordHash = null,
    verificada = false
}, db = sql) {

    const rows = await db`
        INSERT INTO authentication.cuenta (
            correo,
            nombre,
            password_hash,
            verificada
        )
        VALUES (
            ${correo},
            ${nombre},
            ${passwordHash},
            ${verificada}
        )
        RETURNING id, correo, nombre, password_hash,
                  verificada, creada_en
    `;

    return rows[0];
}

// Marca una cuenta como verificada.
async function verificarCuenta(id, db = sql) {
    const rows = await db`
        UPDATE authentication.cuenta
        SET verificada = true
        WHERE id = ${id}
        RETURNING id, correo, nombre, password_hash,
                  verificada, creada_en
    `;

    return rows[0] || null;
}

// Exportamos las operaciones del repositorio.
module.exports = {
    buscarPorCorreo,
    buscarPorId,
    crear,
    verificarCuenta
};
