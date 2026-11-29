app.use('/api/usuarios', auth, require('./routes/usuarioRoutes'));
app.use('/api/usuarios', auth, require('./routes/usuarioRoutes'));
app.use('/api/telefonos', auth, require('./routes/telefonoRoutes'));
app.use('/api/redes-sociales', auth, require('./routes/redSocialRoutes'));
app.use('/api/perfiles-sociales', auth, require('./routes/perfilRoutes'));