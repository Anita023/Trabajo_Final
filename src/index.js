// Importamos la configuración del microservicio.
const config = require('./config/env');

// Importamos la aplicación Express.
const app = require('./app');

// Iniciamos el servidor.
app.listen(config.puerto, () => {

    console.log(
        `Servicio de reportes activo en el puerto ${config.puerto}`
    );

    console.log(
        `Microservicio de gestión: ${config.gestionUrl}`
    );
});