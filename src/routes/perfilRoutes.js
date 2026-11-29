const router = require('express').Router();
const c = require('../controllers/perfilController');

router.get('/', c.listar);
router.get('/usuario/:usuarioId', c.porUsuario);
router.post('/', c.crear);
router.put('/:redSocialId/:usuarioId', c.actualizar);
router.delete('/:redSocialId/:usuarioId', c.eliminar);

module.exports = router;