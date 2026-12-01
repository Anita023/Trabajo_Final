const service = require('../services/redSocialService');
const manejar = require('./manejar');

module.exports = {

  // Listar redes sociales
  listar: manejar(async (req, res) => {
    res.json(await service.listar());
  }),

  // Consultar una red social por ID
  obtener: manejar(async (req, res) => {
    res.json(await service.obtener(req.params.id));
  }),

  // Crear una red social
  crear: manejar(async (req, res) => {
    res.status(201).json(await service.crear(req.body));
  }),

  // Actualizar una red social
  actualizar: manejar(async (req, res) => {
    res.json(
      await service.actualizar(req.params.id, req.body)
    );
  }),

  // Eliminar una red social
  eliminar: manejar(async (req, res) => {
    await service.eliminar(req.params.id);

    res.json({
      mensaje: 'Red social eliminada'
    });
  })
};