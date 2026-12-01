const express = require('express');
const cors = require('cors');
const auth = require('./middlewares/auth');

const app = express();

// Configurar CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*'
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

// Manejar rutas inexistentes
app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    detalles: []
  });
});

// Manejador centralizado de errores
app.use((err, req, res, next) => {

  // JSON incorrecto
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'JSON inválido',
      detalles: []
    });
  }

  // PostgreSQL: registro duplicado
  if (err.code === '23505') {
    return res.status(409).json({
      error: 'El registro ya existe',
      detalles: []
    });
  }

  // PostgreSQL: restricción de clave foránea
  if (err.code === '23503') {
    return res.status(409).json({
      error: 'La operación entra en conflicto con registros relacionados',
      detalles: []
    });
  }

  // PostgreSQL: restricción de validación
  if (err.code === '23514') {
    return res.status(400).json({
      error: 'Datos inválidos',
      detalles: []
    });
  }

  // Errores controlados de la aplicación
  const status = err.status || 500;

  // Registrar errores internos sin exponerlos al cliente
  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status >= 500
      ? 'Error interno del servidor'
      : err.message,
    detalles: err.detalles || []
  });
});

module.exports = app;