const repo = require('../repositories/perfilRepository');
const redRepo = require('../repositories/redSocialRepository');
const usuarioRepo = require('../repositories/usuarioRepository');
const PerfilSocial = require('../models/PerfilSocial');
const AppError = require('../errors/AppError');
const { enteroPositivo } = require('../validators/comunes');

module.exports = {
  async listar() {
    return (await repo.listar()).map(r => PerfilSocial.fromRow(r).toJSON());
  },
  async porUsuario(usuarioIdParam) {
    const usuarioId = enteroPositivo(usuarioIdParam, 'usuarioId');
    if (!(await usuarioRepo.obtener(usuarioId))) throw new AppError(404, 'Persona no encontrada');
    return (await repo.porUsuario(usuarioId)).map(r => PerfilSocial.fromRow(r).toJSON());
  },
  async crear(body) {
    const perfil = new PerfilSocial(body);
    const errores = [];
    if (!(await usuarioRepo.obtener(perfil.usuarioId)))
      errores.push({ campo: 'usuarioId', mensaje: 'la persona no existe' });
    if (!(await redRepo.obtener(perfil.redSocialId)))
      errores.push({ campo: 'redSocialId', mensaje: 'la red social no existe' });
    if (errores.length) throw new AppError(400, 'Datos inválidos', errores);
    // perfil repetido (misma persona y red) -> 23505 -> 409
    return PerfilSocial.fromRow(await repo.crear(perfil)).toJSON();
  },
  async actualizar(redParam, usuarioParam, body) {
    const redSocialId = enteroPositivo(redParam, 'redSocialId');
    const usuarioId = enteroPositivo(usuarioParam, 'usuarioId');
    const perfil = new PerfilSocial({ redSocialId, usuarioId, urlPerfil: (body || {}).urlPerfil });
    const fila = await repo.actualizar(redSocialId, usuarioId, perfil.urlPerfil);
    if (!fila) throw new AppError(404, 'Perfil social no encontrado');
    return PerfilSocial.fromRow(fila).toJSON();
  },
  async eliminar(redParam, usuarioParam) {
    const redSocialId = enteroPositivo(redParam, 'redSocialId');
    const usuarioId = enteroPositivo(usuarioParam, 'usuarioId');
    if (!(await repo.eliminar(redSocialId, usuarioId)))
      throw new AppError(404, 'Perfil social no encontrado');
  }
};