const router = require('express').Router();
const c = require('../controllers/telefonoController');

router.get('/', c.listar);
router.get('/usuario/:usuarioId', c.porUsuario);
router.post('/', c.crear);
router.put('/:id', c.actualizar);
router.delete('/:id', c.eliminar);

module.exports = router;