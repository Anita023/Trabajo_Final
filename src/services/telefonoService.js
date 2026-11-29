const repo = require('../repositories/telefonoRepository');
const usuarioRepo = require('../repositories/usuarioRepository');
const Telefono = require('../models/Telefono');
const AppError = require('../errors/AppError');
const { enteroPositivo } = require('../validators/comunes');

async function exigirPersona(usuarioId) {
  if (!(await usuarioRepo.obtener(usuarioId)))
    throw new AppError(400, 'Datos inválidos', [{ campo: 'usuarioId', mensaje: 'la persona no existe' }]);
}

module.exports = {
  async listar() {
    return (await repo.listar()).map(r => Telefono.fromRow(r).toJSON());
  },
  async porUsuario(usuarioIdParam) {
    const usuarioId = enteroPositivo(usuarioIdParam, 'usuarioId');
    if (!(await usuarioRepo.obtener(usuarioId))) throw new AppError(404, 'Persona no encontrada');
    return (await repo.porUsuario(usuarioId)).map(r => Telefono.fromRow(r).toJSON());
  },
  async crear(body) {
    const tel = new Telefono(body);
    await exigirPersona(tel.usuarioId);
    return Telefono.fromRow(await repo.crear(tel)).toJSON();
  },
  async actualizar(idParam, body) {
    const id = enteroPositivo(idParam);
    const existente = await repo.obtener(id);
    if (!existente) throw new AppError(404, 'Teléfono no encontrado');
    // el dueño del teléfono no cambia: se toma de la base, no del cliente
    const tel = new Telefono({ ...body, id, usuarioId: existente.usuarioId });
    return Telefono.fromRow(await repo.actualizar(id, tel)).toJSON();
  },
  async eliminar(idParam) {
    const id = enteroPositivo(idParam);
    if (!(await repo.eliminar(id))) throw new AppError(404, 'Teléfono no encontrado');
  }
};