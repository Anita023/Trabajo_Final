const service = require('../services/perfilService');
const manejar = require('./manejar');

module.exports = {
  listar: manejar(async (req, res) => res.json(await service.listar())),
  porUsuario: manejar(async (req, res) => res.json(await service.porUsuario(req.params.usuarioId))),
  crear: manejar(async (req, res) => res.status(201).json(await service.crear(req.body))),
  actualizar: manejar(async (req, res) =>
    res.json(await service.actualizar(req.params.redSocialId, req.params.usuarioId, req.body))),
  eliminar: manejar(async (req, res) => {
    await service.eliminar(req.params.redSocialId, req.params.usuarioId);
    res.json({ mensaje: 'Perfil social eliminado' });
  })
};