
// Importamos Express y el controlador OAuth.
const express = require('express');
const oauthController = require('../controllers/oauthController');

// Importamos los middlewares de seguridad.
const {
    limitarInicioOAuth,
    limitarVerificacionOAuth
} = require('../middlewares/oauthRateLimit');

// Creamos el enrutador.
const router = express.Router();

// Inicia la autenticación con Google.
router.get(
    '/google',
    limitarInicioOAuth,
    oauthController.google
);

// Recibe la respuesta de Google.
router.get(
    '/google/callback',
    oauthController.googleCallback
);

// Inicia la autenticación con Facebook.
router.get(
    '/facebook',
    limitarInicioOAuth,
    oauthController.facebook
);

// Recibe la respuesta de Facebook.
router.get(
    '/facebook/callback',
    oauthController.facebookCallback
);

// Verifica el correo electrónico de una identidad OAuth.
router.post(
    '/oauth/verificar-correo',
    limitarVerificacionOAuth,
    oauthController.verificarCorreoOAuth
);

// Intercambia el código temporal por un JWT.
router.post(
    '/oauth/token',
    limitarVerificacionOAuth,
    oauthController.intercambiarCodigo
);

// Muestra el resultado de la autenticación.
router.get(
    '/oauth/resultado',
    oauthController.resultadoOAuth
);

// Exportamos las rutas.
module.exports = router;
