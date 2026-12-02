// Importamos el módulo criptográfico de Node.js.
const crypto = require('crypto');

// Genera un código aleatorio de seis dígitos.
function generarCodigo() {
    return crypto.randomInt(0, 1000000)
        .toString()
        .padStart(6, '0');
}

// Genera un hash seguro del código de verificación.
function hashCodigo(codigo) {
    return crypto
        .createHmac('sha256', process.env.JWT_SECRET)
        .update(String(codigo))
        .digest('hex');
}

// Genera códigos aleatorios para OAuth.
function generarCodigoOAuth() {
    return crypto.randomBytes(32).toString('hex');
}

module.exports = {
    generarCodigo,
    hashCodigo,
    generarCodigoOAuth
};