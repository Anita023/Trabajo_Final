// Importamos Express y el controlador OAuth.
const express = require('express');
const oauthController = require('../controllers/oauthController');

// Creamos el enrutador.
const router = express.Router();

// Inicia la autenticación con Google.
router.get('/google', oauthController.google);

// Recibe la respuesta de Google.
router.get('/google/callback', oauthController.googleCallback);

// Intercambia el código temporal por un JWT.
router.post('/oauth/token', oauthController.intercambiarCodigo);

// Muestra el resultado de la autenticación.
router.get('/oauth/resultado', oauthController.resultadoOAuth);

// Exportamos las rutas.
module.exports = router;