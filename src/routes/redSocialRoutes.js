const router = require('express').Router();
const c = require('../controllers/redSocialController');

// Listar todas las redes sociales
router.get('/', c.listar);

// Consultar una red social por ID
router.get('/:id', c.obtener);

// Crear una red social
router.post('/', c.crear);

// Actualizar una red social
router.put('/:id', c.actualizar);

// Eliminar una red social
router.delete('/:id', c.eliminar);

module.exports = router;