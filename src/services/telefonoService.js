const repo = require('../repositories/telefonoRepository');
const usuarioRepo = require('../repositories/usuarioRepository');
const Telefono = require('../models/Telefono');
const AppError = require('../errors/AppError');
const { enteroPositivo } = require('../validators/comunes');

// Verificar que la persona exista y esté activa
async function exigirPersona(usuarioId) {
  if (!(await usuarioRepo.obtener(usuarioId))) {
    throw new AppError(400, 'Datos inválidos', [
      {
        campo: 'usuarioId',
        mensaje: 'la persona no existe'
      }
    ]);
  }
}

module.exports = {

  // Listar todos los teléfonos
  async listar() {
    return (await repo.listar())
      .map(r => Telefono.fromRow(r).toJSON());
  },

  // Listar teléfonos asociados a una persona
  async porUsuario(usuarioIdParam) {
    const usuarioId = enteroPositivo(
      usuarioIdParam,
      'usuarioId'
    );

    if (!(await usuarioRepo.obtener(usuarioId))) {
      throw new AppError(404, 'Persona no encontrada');
    }

    return (await repo.porUsuario(usuarioId))
      .map(r => Telefono.fromRow(r).toJSON());
  },

  // Consultar un teléfono por su ID
  async obtener(idParam) {
    const id = enteroPositivo(idParam);

    const fila = await repo.obtener(id);

    // Verificar que el teléfono exista
    if (!fila) {
      throw new AppError(404, 'Teléfono no encontrado');
    }

    // Verificar que su propietario siga activo
    if (!(await usuarioRepo.obtener(fila.usuarioId))) {
      throw new AppError(404, 'Teléfono no encontrado');
    }

    return Telefono.fromRow(fila).toJSON();
  },

  // Registrar un teléfono
  async crear(body) {
    const tel = new Telefono(body);

    await exigirPersona(tel.usuarioId);

    return Telefono.fromRow(
      await repo.crear(tel)
    ).toJSON();
  },

  // Actualizar un teléfono existente
  async actualizar(idParam, body) {
    const id = enteroPositivo(idParam);

    const existente = await repo.obtener(id);

    if (!existente) {
      throw new AppError(404, 'Teléfono no encontrado');
    }

    // Conservar el propietario original del teléfono
    const tel = new Telefono({
      ...body,
      id,
      usuarioId: existente.usuarioId
    });

    return Telefono.fromRow(
      await repo.actualizar(id, tel)
    ).toJSON();
  },

  // Eliminar un teléfono
  async eliminar(idParam) {
    const id = enteroPositivo(idParam);

    if (!(await repo.eliminar(id))) {
      throw new AppError(404, 'Teléfono no encontrado');
    }
  }
};