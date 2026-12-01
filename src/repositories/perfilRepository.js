const sql = require('../config/db');

// Columnas para las consultas con JOIN
const BASE = sql`
  p.red_social_id AS "redSocialId",
  p.usuario_id AS "usuarioId",
  r.nombre AS red,
  p.url_perfil AS "urlPerfil"
`;

// Columnas para devolver registros modificados
const RET = sql`
  red_social_id AS "redSocialId",
  usuario_id AS "usuarioId",
  url_perfil AS "urlPerfil"
`;

module.exports = {

  // Listar perfiles de personas activas
  async listar() {
    return sql`
      SELECT ${BASE}
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r
        ON r.id = p.red_social_id
      WHERE p.usuario_id IN (
        SELECT id
        FROM personal_management.usuario
        WHERE estado = 1
      )
      ORDER BY p.usuario_id, r.nombre
    `;
  },

  // Consultar perfiles de una persona
  async porUsuario(usuarioId) {
    return sql`
      SELECT ${BASE}
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r
        ON r.id = p.red_social_id
      WHERE p.usuario_id = ${usuarioId}
      ORDER BY r.nombre
    `;
  },

  // Consultar un perfil por su clave compuesta
  async obtener(redSocialId, usuarioId) {
    const [fila] = await sql`
      SELECT ${BASE}
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r
        ON r.id = p.red_social_id
      JOIN personal_management.usuario u
        ON u.id = p.usuario_id
      WHERE p.red_social_id = ${redSocialId}
        AND p.usuario_id = ${usuarioId}
        AND u.estado = 1
    `;

    return fila;
  },

  // Registrar un perfil social
  async crear(p) {
    const [fila] = await sql`
      INSERT INTO personal_management.perfil_social
        (red_social_id, usuario_id, url_perfil)
      VALUES
        (${p.redSocialId}, ${p.usuarioId}, ${p.urlPerfil})
      RETURNING ${RET}
    `;

    return fila;
  },

  // Actualizar la URL del perfil
  async actualizar(redSocialId, usuarioId, urlPerfil) {
    const [fila] = await sql`
      UPDATE personal_management.perfil_social
      SET url_perfil = ${urlPerfil}
      WHERE red_social_id = ${redSocialId}
        AND usuario_id = ${usuarioId}
      RETURNING ${RET}
    `;

    return fila;
  },

  // Eliminar un perfil social
  async eliminar(redSocialId, usuarioId) {
    const [fila] = await sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId}
        AND usuario_id = ${usuarioId}
      RETURNING usuario_id
    `;

    return fila;
  }
};