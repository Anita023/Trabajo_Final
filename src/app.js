
// Importamos las dependencias.
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const {
    cargarOrigenesPermitidos,
    crearValidadorOrigen
} = require('./config/cors');

// Importamos las rutas de autenticación.
const authRoutes = require('./routes/authRoutes');
const oauthRoutes = require('./routes/oauthRoutes');

// Importamos el middleware de errores.
const errorHandler = require('./middlewares/errorHandler');
const AppError = require('./errors/AppError');
const securityHeaders = require('./middlewares/securityHeaders');

// Creamos la aplicación Express.
const registrarActividad = require('./middlewares/registrarActividad');

const app = express();
// El servicio web usa la entrada pública de Render con su balanceador inmediato.
if (process.env.RENDER === 'true' && process.env.RENDER_SERVICE_TYPE === 'web') {
    app.set('trust proxy', 1);
}
app.use(registrarActividad(['/api/auth']));
app.disable('x-powered-by');

// Configuramos CORS.
app.use(securityHeaders);

app.use(cors({
    origin: crearValidadorOrigen(
        cargarOrigenesPermitidos(
            process.env.CORS_ORIGINS,
            process.env.NODE_ENV
        )
    )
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

// Archivo público de verificación de Google Search Console.
app.get('/google3b1a74add89c312a.html', (req, res) => {
    res.sendFile('verification/google3b1a74add89c312a.html', {
        root: __dirname,
        cacheControl: false
    });
});

// Registramos las rutas de autenticación tradicional.
app.use('/api/auth', authRoutes);

// Registramos las rutas de autenticación OAuth.
app.use('/api/auth', oauthRoutes);

// Manejo de rutas inexistentes.
app.use((req, res, next) => next(new AppError('Ruta no encontrada', 404)));

// Middleware centralizado de errores.
app.use(errorHandler);

// Exportamos la aplicación.
module.exports = app;
