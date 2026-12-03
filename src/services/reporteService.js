// Importamos el cliente del microservicio de gestión.
const gestionClient = require('../clients/gestionClient');

// Importamos la clase encargada de generar documentos PDF.
const GeneradorPDF = require('../utils/generadorPDF');

// Importamos nuestra clase personalizada de errores.
const AppError = require('../errors/AppError');

// Función encargada de generar el reporte de personas.
async function generarReportePersonas(token, correo) {

    // Consultamos las personas en el microservicio de gestión.
    const personas = await gestionClient.obtenerPersonas(token);

    try {

        // Creamos una instancia del generador PDF.
        const generador = new GeneradorPDF(personas, correo);

        // Generamos el documento.
        const pdf = await generador.generar();

        // Obtenemos la fecha actual en Colombia.
        const fecha = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Bogota',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        // Construimos el nombre del archivo.
        const nombreArchivo = `reporte_personas_${fecha}.pdf`;

        // Retornamos el documento y su nombre.
        return {
            pdf,
            nombreArchivo
        };

    } catch (error) {

        // Controlamos los errores de generación del PDF.
        throw new AppError(
            'No fue posible generar el reporte PDF',
            500
        );
    }
}

// Exportamos las funciones del servicio.
module.exports = {
    generarReportePersonas
};