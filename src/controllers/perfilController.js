const service = require('../services/perfilService');
const manejar = require('./manejar');

module.exports = {

  // Listar todos los perfiles
  listar: manejar(async (req, res) => {
    res.json(await service.listar());
  }),

  // Listar perfiles de una persona
  porUsuario: manejar(async (req, res) => {
    res.json(
      await service.porUsuario(req.params.usuarioId)
    );
  }),

  // Consultar un perfil específico
  obtener: manejar(async (req, res) => {
    res.json(
      await service.obtener(
        req.params.redSocialId,
        req.params.usuarioId
      )
    );
  }),

  // Crear un perfil social
  crear: manejar(async (req, res) => {
    res.status(201).json(
      await service.crear(req.body)
    );
  }),

  // Actualizar un perfil social
  actualizar: manejar(async (req, res) => {
    res.json(
      await service.actualizar(
        req.params.redSocialId,
        req.params.usuarioId,
        req.body
      )
    );
  }),

  // Eliminar un perfil social
  eliminar: manejar(async (req, res) => {
    await service.eliminar(
      req.params.redSocialId,
      req.params.usuarioId
    );

    res.json({
      mensaje: 'Perfil social eliminado'
    });
  })
};