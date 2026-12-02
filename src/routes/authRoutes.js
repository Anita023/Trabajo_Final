
// Importamos Express.
const express = require('express');

// Importamos el controlador de autenticación.
const authController = require('../controllers/authController');

// Importamos el middleware que valida los tokens JWT.
const auth = require('../middlewares/auth');

// Creamos el enrutador.
const router = express.Router();

// Rutas públicas.
router.post('/registro', authController.registrar);

router.post('/verificar', authController.verificar);

router.post(
    '/reenviar-verificacion',
    authController.reenviarVerificacion
);

router.post('/login', authController.login);

// Ruta protegida mediante JWT.
router.get('/perfil', auth, authController.perfil);

// Exportamos las rutas.
module.exports = router;
