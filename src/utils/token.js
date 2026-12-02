// Importamos la librería JWT.
const jwt = require('jsonwebtoken');

// Genera un token para una cuenta autenticada.
function generarToken(cuenta) {

    return jwt.sign(
        {
            id: cuenta.id,
            correo: cuenta.correo
        },
        process.env.JWT_SECRET,
        {
            algorithm: 'HS256',
            expiresIn: process.env.JWT_EXPIRES_IN || '1h'
        }
    );
}

module.exports = {
    generarToken
};