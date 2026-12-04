const express = require('express');
const { cargarOrigenesPermitidos, crearCors } = require('./config/cors');
const auth = require('./middlewares/auth');
const AppError = require('./errors/AppError');
const errorHandler = require('./middlewares/errorHandler');

const registrarActividad = require('./middlewares/registrarActividad');

const app = express();
app.use(registrarActividad(['/api/usuarios', '/api/telefonos', '/api/redes-sociales', '/api/perfiles-sociales']));

// Configurar CORS
app.use(crearCors(cargarOrigenesPermitidos(process.env), {
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));

// Permitir recibir datos JSON
app.use(express.json());

// Ruta pública para verificar el servidor
app.get('/', (req, res) => {
  res.json({
    mensaje: 'Servicio de gestión activo'
  });
});

// Rutas protegidas mediante JWT
app.use(
  '/api/usuarios',
  auth,
  require('./routes/usuarioRoutes')
);

app.use(
  '/api/telefonos',
  auth,
  require('./routes/telefonoRoutes')
);

app.use(
  '/api/redes-sociales',
  auth,
  require('./routes/redSocialRoutes')
);

app.use(
  '/api/perfiles-sociales',
  auth,
  require('./routes/perfilRoutes')
);

// Manejar rutas inexistentes.
app.use((req, res, next) => next(new AppError(404, 'Ruta no encontrada')));
app.use(errorHandler);

module.exports = app;