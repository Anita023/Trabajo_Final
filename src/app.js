
// Importamos las dependencias.
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Importamos las rutas de autenticación.
const authRoutes = require('./routes/authRoutes');
const oauthRoutes = require('./routes/oauthRoutes');

// Importamos el middleware de errores.
const errorHandler = require('./middlewares/errorHandler');

// Creamos la aplicación Express.
const app = express();

// Configuramos CORS.
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*'
}));

// Permitimos recibir datos JSON.
app.use(express.json());

// Permitimos leer las cookies del navegador.
app.use(cookieParser());

// Ruta principal del microservicio.
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Servicio de autenticación activo'
    });
});

// Registramos las rutas de autenticación tradicional.
app.use('/api/auth', authRoutes);

// Registramos las rutas de autenticación OAuth.
app.use('/api/auth', oauthRoutes);

// Manejo de rutas inexistentes.
app.use((req, res) => {
    res.status(404).json({
        error: 'Ruta no encontrada',
        detalles: []
    });
});

// Middleware centralizado de errores.
app.use(errorHandler);

// Exportamos la aplicación.
module.exports = app;
