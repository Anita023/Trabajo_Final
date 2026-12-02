// Importamos la librería para validar tokens JWT.
const jwt = require('jsonwebtoken');

// Middleware de autenticación.
function auth(req, res, next) {

    const authorization = req.headers.authorization;

    // Verificamos que exista un token Bearer.
    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Token requerido',
            detalles: []
        });
    }

    const token = authorization.split(' ')[1];

    try {

        // Validamos la firma y la expiración del token.
        req.usuario = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        next();

    } catch (error) {

        return res.status(401).json({
            error: 'Token inválido o expirado',
            detalles: []
        });
    }
}

module.exports = auth;