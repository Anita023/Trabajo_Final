
// Importamos el servicio de autenticación.
const authService = require('../services/authService');

// Controlador para registrar una cuenta.
async function registrar(req, res, next) {
    try {

        const resultado = await authService.registrar(req.body);
        res.status(201).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Controlador para verificar el correo.
async function verificar(req, res, next) {
    try {

        const resultado = await authService.verificar(req.body);
        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Controlador para reenviar el código.
async function reenviarVerificacion(req, res, next) {
    try {

        const resultado = await authService.reenviarVerificacion(
            req.body
        );

        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Controlador para iniciar sesión.
async function login(req, res, next) {
    try {

        const resultado = await authService.login(req.body);
        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Controlador para consultar el perfil autenticado.
async function perfil(req, res, next) {
    try {

        const resultado = await authService.perfil(req.usuario.id);
        res.status(200).json(resultado);

    } catch (error) {
        next(error);
    }
}

// Exportamos los controladores.
module.exports = {
    registrar,
    verificar,
    reenviarVerificacion,
    login,
    perfil
};
