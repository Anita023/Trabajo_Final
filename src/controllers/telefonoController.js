const service = require('../services/telefonoService');
const manejar = require('./manejar');

module.exports = {

  // Listar todos los teléfonos
  listar: manejar(async (req, res) => {
    res.json(await service.listar());
  }),

  // Listar teléfonos de una persona
  porUsuario: manejar(async (req, res) => {
    res.json(await service.porUsuario(req.params.usuarioId));
  }),

  // Consultar un teléfono por ID
  obtener: manejar(async (req, res) => {
    res.json(await service.obtener(req.params.id));
  }),

  // Crear un teléfono
  crear: manejar(async (req, res) => {
    res.status(201).json(await service.crear(req.body));
  }),

  // Actualizar un teléfono
  actualizar: manejar(async (req, res) => {
    res.json(await service.actualizar(req.params.id, req.body));
  }),

  // Eliminar un teléfono
  eliminar: manejar(async (req, res) => {
    await service.eliminar(req.params.id);
    res.json({ mensaje: 'Teléfono eliminado' });
  })
};