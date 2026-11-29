const postgresModule = require('postgres');
const postgres = postgresModule.default || postgresModule;

const sql = postgres(process.env.DATABASE_URL, {
  ssl: 'require',
  prepare: false,
  max: 5,
  types: {
    bigint: {
      to: 20,
      from: [20],
      parse: (x) => Number(x),
      serialize: (x) => String(x)
    }
  }
});

module.exports = sql;