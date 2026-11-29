require('dotenv').config();
const express = require('express');
const sql = require('./config/db');

const app = express();

app.get('/', (req, res) => res.json({ mensaje: 'Servicio de gestión activo' }));

app.get('/db-test', async (req, res) => {
  try {
    res.json(await sql`select id, nombre from personal_management.usuario`);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error de base de datos', detalles: [] });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Activo'));