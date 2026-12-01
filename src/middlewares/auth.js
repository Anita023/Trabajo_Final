const jwt = require('jsonwebtoken');

function auth(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'Token requerido',
                detalles: []
            });
        }

        const token = authorization.split(' ')[1];

        req.usuario = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });

        next();

    } catch (error) {
        return res.status(401).json({
            error: 'Token inválido o expirado',
            detalles: []
        });
    }
}

module.exports = auth;