const sql = require('../config/db');

module.exports = {
  async listar() {
    return sql`SELECT id, nombre FROM personal_management.red_social ORDER BY nombre`;
  },
  async obtener(id) {
    const [fila] = await sql`SELECT id, nombre FROM personal_management.red_social WHERE id = ${id}`;
    return fila;
  },
  async crear(r) {
    const [fila] = await sql`
      INSERT INTO personal_management.red_social (nombre) VALUES (${r.nombre})
      RETURNING id, nombre`;
    return fila;
  },
  async actualizar(id, r) {
    const [fila] = await sql`
      UPDATE personal_management.red_social SET nombre = ${r.nombre}
      WHERE id = ${id} RETURNING id, nombre`;
    return fila;
  },
  async eliminar(id) {
    const [fila] = await sql`DELETE FROM personal_management.red_social WHERE id = ${id} RETURNING id`;
    return fila;
  }
};