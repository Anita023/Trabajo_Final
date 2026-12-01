const repo = require('../repositories/perfilRepository');
const redRepo = require('../repositories/redSocialRepository');
const usuarioRepo = require('../repositories/usuarioRepository');
const PerfilSocial = require('../models/PerfilSocial');
const AppError = require('../errors/AppError');
const { enteroPositivo } = require('../validators/comunes');

module.exports = {

  // Listar todos los perfiles sociales
  async listar() {
    return (await repo.listar())
      .map(r => PerfilSocial.fromRow(r).toJSON());
  },

  // Consultar perfiles de una persona
  async porUsuario(usuarioIdParam) {
    const usuarioId = enteroPositivo(
      usuarioIdParam,
      'usuarioId'
    );

    if (!(await usuarioRepo.obtener(usuarioId))) {
      throw new AppError(404, 'Persona no encontrada');
    }

    return (await repo.porUsuario(usuarioId))
      .map(r => PerfilSocial.fromRow(r).toJSON());
  },

  // Consultar un perfil por su clave compuesta
  async obtener(redParam, usuarioParam) {
    const redSocialId = enteroPositivo(
      redParam,
      'redSocialId'
    );

    const usuarioId = enteroPositivo(
      usuarioParam,
      'usuarioId'
    );

    const fila = await repo.obtener(
      redSocialId,
      usuarioId
    );

    if (!fila) {
      throw new AppError(404, 'Perfil social no encontrado');
    }

    return PerfilSocial.fromRow(fila).toJSON();
  },

  // Crear un perfil social
  async crear(body) {
    const perfil = new PerfilSocial(body);
    const errores = [];

    // Validar que la persona exista
    if (!(await usuarioRepo.obtener(perfil.usuarioId))) {
      errores.push({
        campo: 'usuarioId',
        mensaje: 'la persona no existe'
      });
    }

    // Validar que la red social exista
    if (!(await redRepo.obtener(perfil.redSocialId))) {
      errores.push({
        campo: 'redSocialId',
        mensaje: 'la red social no existe'
      });
    }

    if (errores.length) {
      throw new AppError(400, 'Datos inválidos', errores);
    }

    return PerfilSocial.fromRow(
      await repo.crear(perfil)
    ).toJSON();
  },

  // Actualizar la URL de un perfil
  async actualizar(redParam, usuarioParam, body) {
    const redSocialId = enteroPositivo(
      redParam,
      'redSocialId'
    );

    const usuarioId = enteroPositivo(
      usuarioParam,
      'usuarioId'
    );

    const perfil = new PerfilSocial({
      redSocialId,
      usuarioId,
      urlPerfil: (body || {}).urlPerfil
    });

    const fila = await repo.actualizar(
      redSocialId,
      usuarioId,
      perfil.urlPerfil
    );

    if (!fila) {
      throw new AppError(404, 'Perfil social no encontrado');
    }

    return PerfilSocial.fromRow(fila).toJSON();
  },

  // Eliminar un perfil social
  async eliminar(redParam, usuarioParam) {
    const redSocialId = enteroPositivo(
      redParam,
      'redSocialId'
    );

    const usuarioId = enteroPositivo(
      usuarioParam,
      'usuarioId'
    );

    if (!(await repo.eliminar(redSocialId, usuarioId))) {
      throw new AppError(404, 'Perfil social no encontrado');
    }
  }
};