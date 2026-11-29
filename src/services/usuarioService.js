const repo = require('../repositories/usuarioRepository');
const Usuario = require('../models/Usuario');
const AppError = require('../errors/AppError');
const { validarUsuario } = require('../validators/usuarioChain');

function validarId(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0)
    throw new AppError(400, 'Datos inválidos', [{ campo: 'id', mensaje: 'debe ser un entero positivo' }]);
  return n;
}

module.exports = {
  async listar() {
    return (await repo.listar()).map(r => Usuario.fromRow(r).toJSON());
  },
  async obtener(idParam) {
    const id = validarId(idParam);
    const fila = await repo.obtener(id);
    if (!fila) throw new AppError(404, 'Persona no encontrada');
    return {
      ...Usuario.fromRow(fila).toJSON(),
      telefonos: await repo.telefonos(id),
      perfiles: await repo.perfiles(id)
    };
  },
  async crear(body) {
    validarUsuario(body);
    const usuario = new Usuario(body); // ignora edad o estado si el cliente los envía
    return Usuario.fromRow(await repo.crear(usuario)).toJSON();
  },
  async actualizar(idParam, body) {
    const id = validarId(idParam);
    validarUsuario(body);
    const fila = await repo.actualizar(id, new Usuario(body));
    if (!fila) throw new AppError(404, 'Persona no encontrada');
    return Usuario.fromRow(fila).toJSON();
  },
  async eliminar(idParam) {
    const id = validarId(idParam);
    if (!(await repo.eliminarLogico(id))) throw new AppError(404, 'Persona no encontrada');
  },
    async listarCompleto() {
    // 3 consultas en total, sin una consulta por cada persona
    const [personas, telefonos, perfiles] = await Promise.all([
      repo.listar(), repo.todosTelefonos(), repo.todosPerfiles()
    ]);
    const mapa = new Map(personas.map(p => [
      Number(p.id), { ...Usuario.fromRow(p).toJSON(), telefonos: [], perfiles: [] }
    ]));
    for (const t of telefonos) {
      mapa.get(Number(t.usuarioId))?.telefonos.push(
        { id: t.id, numero: t.numero, tipo: t.tipo, activo: t.activo });
    }
    for (const p of perfiles) {
      mapa.get(Number(p.usuarioId))?.perfiles.push({ red: p.red, urlPerfil: p.urlPerfil });
    }
    return [...mapa.values()];
  },
};