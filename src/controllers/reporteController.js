// Importamos el servicio de reportes.
const reporteService = require('../services/reporteService');

// Controlador encargado de descargar el reporte de personas.
async function generarPersonas(req, res, next) {

    try {

        // Obtenemos el token validado por el middleware.
        const token = req.token;

        // Obtenemos el correo del usuario autenticado.
        const correo = req.usuario.correo;

        // Solicitamos la generación del reporte.
        const resultado =
            await reporteService.generarReportePersonas(
                token,
                correo
            );

        // Indicamos que la respuesta contiene un PDF.
        res.setHeader(
            'Content-Type',
            'application/pdf'
        );

        // Indicamos que el archivo debe descargarse.
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${resultado.nombreArchivo}"`
        );

        // Indicamos el tamaño del documento.
        res.setHeader(
            'Content-Length',
            resultado.pdf.length
        );

        // Evitamos almacenar información personal en caché.
        res.setHeader(
            'Cache-Control',
            'no-store'
        );

        // Enviamos el documento PDF.
        return res.status(200).send(resultado.pdf);

    } catch (error) {

        // Enviamos el error al middleware centralizado.
        next(error);
    }
}

// Exportamos el controlador.
module.exports = {
    generarPersonas
};