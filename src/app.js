// Importamos las dependencias.
const express = require('express');
const { crearCors } = require('./config/cors');

// Importamos la configuración.
const config = require('./config/env');

// Importamos las rutas de reportes.
const reporteRoutes = require('./routes/reporteRoutes');

// Importamos el middleware de errores.
const errorHandler = require('./middlewares/errorHandler');

// Importamos nuestra clase personalizada de errores.
const AppError = require('./errors/AppError');

// Creamos la aplicación Express.
const registrarActividad = require('./middlewares/registrarActividad');

const app = express();
app.use(registrarActividad(['/api/reportes']));

// Configuramos los permisos de acceso.
app.use(crearCors(config.origenesCors, {
    methods: ['GET', 'HEAD', 'OPTIONS'],
    exposedHeaders: ['Content-Disposition']
}));

// Permitimos recibir datos en formato JSON.
app.use(express.json());

// Ruta principal para comprobar el estado del servicio.
app.get('/', (req, res) => {

    res.status(200).json({
        mensaje: 'Servicio de reportes activo',
        servicio: 'srv-reportes'
    });
});

// Registramos las rutas del microservicio.
app.use('/api/reportes', reporteRoutes);

// Controlamos las rutas que no existen.
app.use((req, res, next) => {

    next(new AppError('Ruta no encontrada', 404));
});

// Registramos el middleware centralizado de errores.
app.use(errorHandler);

// Exportamos la aplicación.
module.exports = app;