const repo = require('../repositories/redSocialRepository');
const RedSocial = require('../models/RedSocial');
const AppError = require('../errors/AppError');
const { enteroPositivo } = require('../validators/comunes');

module.exports = {

  // Listar todas las redes sociales
  async listar() {
    return (await repo.listar())
      .map(r => RedSocial.fromRow(r).toJSON());
  },

  // Consultar una red social por ID
  async obtener(idParam) {
    const id = enteroPositivo(idParam);
    const fila = await repo.obtener(id);

    if (!fila) {
      throw new AppError(404, 'Red social no encontrada');
    }

    return RedSocial.fromRow(fila).toJSON();
  },

  // Crear una red social
  async crear(body) {
    const red = new RedSocial(body);

    return RedSocial.fromRow(
      await repo.crear(red)
    ).toJSON();
  },

  // Actualizar una red social
  async actualizar(idParam, body) {
    const id = enteroPositivo(idParam);

    const fila = await repo.actualizar(
      id,
      new RedSocial(body)
    );

    if (!fila) {
      throw new AppError(404, 'Red social no encontrada');
    }

    return RedSocial.fromRow(fila).toJSON();
  },

  // Eliminar una red social
  async eliminar(idParam) {
    const id = enteroPositivo(idParam);

    // PostgreSQL debe impedir eliminar redes
    // que tengan perfiles asociados.
    if (!(await repo.eliminar(id))) {
      throw new AppError(404, 'Red social no encontrada');
    }
  }
};  