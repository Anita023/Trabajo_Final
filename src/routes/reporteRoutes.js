// Importamos Express.
const express = require('express');

// Importamos el controlador de reportes.
const reporteController = require('../controllers/reporteController');

// Importamos el middleware de autenticación.
const auth = require('../middlewares/auth');

// Creamos el enrutador.
const router = express.Router();

// Ruta protegida para generar el reporte de personas.
router.get(
    '/personas',
    auth,
    reporteController.generarPersonas
);

// Exportamos las rutas.
module.exports = router;