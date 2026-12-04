const jwt = require('jsonwebtoken');
const AppError = require('../errors/AppError');

function auth(req, res, next) {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
        return next(new AppError('Token requerido', 401));
    }

    const token = authorization.split(' ')[1];
    try {
        req.usuario = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return next(new AppError('Token inválido o expirado', 401));
    }

    return next();
}

module.exports = auth;
