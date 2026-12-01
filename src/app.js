const express = require('express');
const cors = require('cors');
const auth = require('./middlewares/auth');

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN || '*'
}));

app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        mensaje: 'Servicio de gestión activo'
    });
});

app.use('/api/usuarios', auth, require('./routes/usuarioRoutes'));
app.use('/api/telefonos', auth, require('./routes/telefonoRoutes'));
app.use('/api/redes-sociales', auth, require('./routes/redSocialRoutes'));
app.use('/api/perfiles-sociales', auth, require('./routes/perfilRoutes'));

app.use((req, res) => {
    res.status(404).json({
        error: 'Ruta no encontrada',
        detalles: []
    });
});

app.use((err, req, res, next) => {
  console.error(err);

  const status = err.status || 500;

  res.status(status).json({
    error: status === 500
      ? 'Error interno del servidor'
      : err.message,
    detalles: err.detalles || []
  });
});

module.exports = app;