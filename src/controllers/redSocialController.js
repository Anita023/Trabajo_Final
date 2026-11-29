const service = require('../services/redSocialService');
const manejar = require('./manejar');

module.exports = {
  listar: manejar(async (req, res) => res.json(await service.listar())),
  crear: manejar(async (req, res) => res.status(201).json(await service.crear(req.body))),
  actualizar: manejar(async (req, res) => res.json(await service.actualizar(req.params.id, req.body))),
  eliminar: manejar(async (req, res) => {
    await service.eliminar(req.params.id);
    res.json({ mensaje: 'Red social eliminada' });
  })
};