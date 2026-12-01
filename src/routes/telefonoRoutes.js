const router = require('express').Router();
const c = require('../controllers/telefonoController');

// Listar todos los teléfonos
router.get('/', c.listar);

// Listar los teléfonos de una persona
router.get('/usuario/:usuarioId', c.porUsuario);

// Consultar un teléfono por su ID
router.get('/:id', c.obtener);

// Registrar un teléfono
router.post('/', c.crear);

// Actualizar un teléfono
router.put('/:id', c.actualizar);

// Eliminar un teléfono
router.delete('/:id', c.eliminar);

// Exportar las rutas
module.exports = router;