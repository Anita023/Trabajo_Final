const router = require('express').Router();
const c = require('../controllers/usuarioController');

router.get('/', c.listar);
router.get('/:id', c.obtener);
router.post('/', c.crear);
router.put('/:id', c.actualizar);
router.delete('/:id', c.eliminar);
router.get('/completo', c.completo);

module.exports = router;