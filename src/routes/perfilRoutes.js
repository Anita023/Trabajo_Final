const router = require('express').Router();
const c = require('../controllers/perfilController');

// Listar todos los perfiles
router.get('/', c.listar);

// Listar perfiles de una persona
router.get('/usuario/:usuarioId', c.porUsuario);

// Consultar un perfil por su clave compuesta
router.get('/:redSocialId/:usuarioId', c.obtener);

// Crear un perfil social
router.post('/', c.crear);

// Actualizar un perfil social
router.put('/:redSocialId/:usuarioId', c.actualizar);

// Eliminar un perfil social
router.delete('/:redSocialId/:usuarioId', c.eliminar);

module.exports = router;