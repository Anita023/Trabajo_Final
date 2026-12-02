// Importamos la librería de EmailJS.
const emailjs = require('@emailjs/nodejs');

// Importamos la clase personalizada de errores.
const AppError = require('../errors/AppError');

// Envía el código de verificación al correo del usuario.
async function enviarCodigo(correo, nombre, codigo) {

    // Obtenemos las credenciales desde el archivo .env.
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    // Comprobamos que las credenciales estén configuradas.
    if (!serviceId || !templateId || !publicKey || !privateKey) {
        throw new AppError(
            'EmailJS no está configurado correctamente',
            500
        );
    }

    try {

        // Enviamos los datos a la plantilla de EmailJS.
        await emailjs.send(
            serviceId,
            templateId,
            {
                to_email: correo,
                nombre: nombre,
                codigo: codigo
            },
            {
                publicKey: publicKey,
                privateKey: privateKey
            }
        );

        console.log('Correo de verificación enviado correctamente');

    } catch (error) {

        // Registramos el error sin mostrar las credenciales.
        console.error(
            'Error de EmailJS:',
            error.status || error.name
        );

        throw new AppError(
            'No fue posible enviar el correo de verificación',
            503
        );
    }
}

// Exportamos la función para utilizarla en autenticación.
module.exports = {
    enviarCodigo
};