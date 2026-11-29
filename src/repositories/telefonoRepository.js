const sql = require('../config/db');

const COLS = sql`id, usuario_id AS "usuarioId", numero, tipo, activo`;

module.exports = {
  async listar() {
    return sql`
      SELECT ${COLS} FROM personal_management.telefono
      WHERE usuario_id IN (SELECT id FROM personal_management.usuario WHERE estado = 1)
      ORDER BY id`;
  },
  async porUsuario(usuarioId) {
    return sql`
      SELECT ${COLS} FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} ORDER BY id`;
  },
  async obtener(id) {
    const [fila] = await sql`SELECT ${COLS} FROM personal_management.telefono WHERE id = ${id}`;
    return fila;
  },
  async crear(t) {
    const [fila] = await sql`
      INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
      VALUES (${t.usuarioId}, ${t.numero}, ${t.tipo}, ${t.activo})
      RETURNING ${COLS}`;
    return fila;
  },
  async actualizar(id, t) {
    const [fila] = await sql`
      UPDATE personal_management.telefono
      SET numero = ${t.numero}, tipo = ${t.tipo}, activo = ${t.activo}
      WHERE id = ${id} RETURNING ${COLS}`;
    return fila;
  },
  async eliminar(id) {
    const [fila] = await sql`DELETE FROM personal_management.telefono WHERE id = ${id} RETURNING id`;
    return fila;
  }
};