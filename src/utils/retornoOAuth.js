const { createHash } = require('node:crypto');
const AppError = require('../errors/AppError');

function esHexadecimal(valor) {
    return typeof valor === 'string' && /^[a-f0-9]{64}$/.test(valor);
}

function leerInicio({ plataforma, desafio } = {}) {
    // Postman conserva el retorno de pruebas cuando omite ambos campos.
    if (plataforma === undefined && desafio === undefined) return { plataforma: null, desafio: null };
    if (!['android', 'web'].includes(plataforma) || !esHexadecimal(desafio)) {
        throw new AppError('Plataforma o desafío OAuth inválido', 400);
    }
    return { plataforma, desafio };
}

function hashVerificador(verificador) {
    if (verificador === undefined) return null;
    if (!esHexadecimal(verificador)) throw new AppError('Verificador OAuth inválido', 400);
    // El cliente genera el mismo SHA-256 sobre el texto del verificador.
    return createHash('sha256').update(verificador, 'utf8').digest('hex');
}

function destinoAutorizado(plataforma) {
    try {
        if (plataforma === 'android') {
            const destino = process.env.APP_REDIRECT_ANDROID_URL;
            if (destino === 'frontend-personal://oauth-retorno') return new URL(destino);
        } else if (plataforma === 'web' || plataforma === null) {
            const web = plataforma === 'web';
            const valor = web
                ? process.env.APP_REDIRECT_WEB_URL
                : process.env.APP_REDIRECT_URL || 'https://personal-autenticacion.onrender.com/api/auth/oauth/resultado';
            const url = new URL(valor);
            const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
            const protocoloValido = url.protocol === 'https:' || (local && url.protocol === 'http:');
            const ruta = web ? '/oauth-retorno' : '/api/auth/oauth/resultado';
            if (protocoloValido && url.pathname === ruta && !url.username &&
                !url.password && !url.search && !url.hash) return url;
        }
    } catch {
        // Evita exponer la configuración inválida en la respuesta.
    }
    throw new AppError('Destino OAuth sin configurar o inválido', 500);
}

function construirRedirect(plataforma, datos) {
    const url = destinoAutorizado(plataforma);
    for (const [clave, valor] of Object.entries(datos)) url.searchParams.set(clave, String(valor));
    return url.toString();
}

module.exports = { leerInicio, hashVerificador, destinoAutorizado, construirRedirect };
