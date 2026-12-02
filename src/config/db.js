// Importamos la librería para conectar con PostgreSQL.
const postgresModule = require('postgres');
const postgres = postgresModule.default || postgresModule;

// Creamos una conexión reutilizable con Supabase.
const sql = postgres(process.env.DATABASE_URL, {
    ssl: 'require',
    prepare: false,
    max: 5,

    // Convertimos los identificadores bigint a números.
    types: {
        bigint: {
            to: 20,
            from: [20],
            parse: x => Number(x),
            serialize: x => String(x)
        }
    }
});

// Exportamos la conexión para utilizarla en los repositorios.
module.exports = sql;