const sql = require('../config/db');

const COLS = sql`id, nombre, apellido, fecha_nacimiento::text AS fecha_nacimiento, ciudad`;

module.exports = {
  async listar() {
    return sql`SELECT ${COLS} FROM personal_management.usuario WHERE estado = 1 ORDER BY id`;
  },
  async obtener(id) {
    const [fila] = await sql`
      SELECT ${COLS} FROM personal_management.usuario WHERE id = ${id} AND estado = 1`;
    return fila;
  },
  async telefonos(usuarioId) {
    return sql`
      SELECT id, numero, tipo, activo
      FROM personal_management.telefono WHERE usuario_id = ${usuarioId} ORDER BY id`;
  },
  async perfiles(usuarioId) {
    return sql`
      SELECT p.red_social_id AS "redSocialId", r.nombre AS red, p.url_perfil AS "urlPerfil"
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${usuarioId} ORDER BY r.nombre`;
  },
  async crear(u) {
    const [fila] = await sql`
      INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
      VALUES (${u.nombre}, ${u.apellido}, ${u.fechaNacimiento}, ${u.ciudad})
      RETURNING ${COLS}`;
    return fila;
  },
  async actualizar(id, u) {
    const [fila] = await sql`
      UPDATE personal_management.usuario
      SET nombre = ${u.nombre}, apellido = ${u.apellido},
          fecha_nacimiento = ${u.fechaNacimiento}, ciudad = ${u.ciudad}
      WHERE id = ${id} AND estado = 1
      RETURNING ${COLS}`;
    return fila;
  },
  async eliminarLogico(id) {
    const [fila] = await sql`
      UPDATE personal_management.usuario SET estado = 0
      WHERE id = ${id} AND estado = 1 RETURNING id`;
    return fila;
  },
    async todosTelefonos() {
    return sql`
      SELECT id, usuario_id AS "usuarioId", numero, tipo, activo
      FROM personal_management.telefono
      WHERE usuario_id IN (SELECT id FROM personal_management.usuario WHERE estado = 1)
      ORDER BY id`;
  },
  async todosPerfiles() {
    return sql`
      SELECT p.usuario_id AS "usuarioId", r.nombre AS red, p.url_perfil AS "urlPerfil"
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id IN (SELECT id FROM personal_management.usuario WHERE estado = 1)
      ORDER BY r.nombre`;
  }
};