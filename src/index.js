// Cargamos las variables de entorno.
require('dotenv').config();

// Importamos la aplicación.
const app = require('./app');

// Definimos el puerto del microservicio.
const PORT = process.env.PORT || 3001;

// Iniciamos el servidor.
app.listen(PORT, () => {
    console.log(
        `Servicio de autenticación activo en el puerto ${PORT}`
    );
});