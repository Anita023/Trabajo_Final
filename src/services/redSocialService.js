const repo = require('../repositories/redSocialRepository');
const RedSocial = require('../models/RedSocial');
const AppError = require('../errors/AppError');
const { enteroPositivo } = require('../validators/comunes');

module.exports = {
  async listar() {
    return (await repo.listar()).map(r => RedSocial.fromRow(r).toJSON());
  },
  async crear(body) {
    // nombre repetido -> 23505 -> 409 en el manejador central
    return RedSocial.fromRow(await repo.crear(new RedSocial(body))).toJSON();
  },
  async actualizar(idParam, body) {
    const id = enteroPositivo(idParam);
    const fila = await repo.actualizar(id, new RedSocial(body));
    if (!fila) throw new AppError(404, 'Red social no encontrada');
    return RedSocial.fromRow(fila).toJSON();
  },
  async eliminar(idParam) {
    const id = enteroPositivo(idParam);
    // con perfiles asociados -> 23503 en DELETE -> 409 en el manejador central
    if (!(await repo.eliminar(id))) throw new AppError(404, 'Red social no encontrada');
  }
};