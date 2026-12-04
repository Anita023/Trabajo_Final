const { createHash } = require('node:crypto');
const AppError = require('../errors/AppError');

function esHexadecimal(valor) {
    return typeof valor === 'string' && /^[a-f0-9]{64}$/.test(valor);
}

function permitirPostmanLocal() {
    return process.env.NODE_ENV === 'development' &&
        process.env.OAUTH_ALLOW_LEGACY_POSTMAN === 'true';
}

function leerInicio({ plataforma, desafio } = {}) {
    if (
        plataforma === undefined &&
        desafio === undefined &&
        permitirPostmanLocal()
    ) {
        return { plataforma: null, desafio: null };
    }

    const academico = plataforma === 'academico' && process.env.OAUTH_MODO_ACADEMICO === 'true';
    if ((!academico && !['android', 'web'].includes(plataforma)) || !esHexadecimal(desafio)) {
        throw new AppError('Plataforma o desafío OAuth inválido', 400);
    }
    return { plataforma, desafio };
}

function hashVerificador(verificador) {
    if (verificador === undefined && permitirPostmanLocal()) return null;
    if (!esHexadecimal(verificador)) throw new AppError('Verificador OAuth inválido', 400);
    // El cliente genera el mismo SHA-256 sobre el texto del verificador.
    return createHash('sha256').update(verificador, 'utf8').digest('hex');
}

function callbackAutorizado(proveedor, valor) {
    const rutas = {
        google: '/api/auth/google/callback',
        facebook: '/api/auth/facebook/callback'
    };
    const ruta = rutas[proveedor];
    if (!ruta || typeof valor !== 'string') return false;

    try {
        const url = new URL(valor);
        if (url.pathname !== ruta || url.username || url.password ||
            url.search || url.hash) return false;

        if (process.env.NODE_ENV === 'production') {
            return valor ===
                `https://personal-autenticacion.onrender.com${ruta}`;
        }

        return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
            url.protocol === 'http:';
    } catch {
        return false;
    }
}

function destinoAutorizado(plataforma) {
    try {
        if (plataforma === 'android') {
            const destino = process.env.APP_REDIRECT_ANDROID_URL;
            if (destino === 'frontend-personal://oauth-retorno') return new URL(destino);
        } else if (plataforma === 'web') {
            const valor = process.env.APP_REDIRECT_WEB_URL;
            const url = new URL(valor);
            const esLoopback = ['localhost', '127.0.0.1', '[::1]']
                .includes(url.hostname);
            const destinoValido = process.env.NODE_ENV === 'production'
                ? valor === 'https://frontend-personal-gamma.vercel.app/oauth-retorno'
                : esLoopback && url.protocol === 'http:';

            if (
                destinoValido &&
                url.pathname === '/oauth-retorno' &&
                !url.username &&
                !url.password &&
                !url.search &&
                !url.hash
            ) {
                return url;
            }
        } else if (
            (plataforma === 'academico' && process.env.OAUTH_MODO_ACADEMICO === 'true') ||
            (plataforma === null && permitirPostmanLocal())
        ) {
            if (process.env.NODE_ENV === 'production') {
                const destino = 'https://personal-autenticacion.onrender.com/api/auth/oauth/resultado';
                if (process.env.APP_REDIRECT_URL === destino) return new URL(destino);
                throw new Error('Retorno academico no autorizado');
            }
            const url = new URL(process.env.APP_REDIRECT_URL);
            const esLoopback = ['localhost', '127.0.0.1', '[::1]']
                .includes(url.hostname);

            if (
                esLoopback &&
                url.protocol === 'http:' &&
                url.pathname === '/api/auth/oauth/resultado' &&
                !url.username &&
                !url.password &&
                !url.search &&
                !url.hash
            ) {
                return url;
            }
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

module.exports = {
    leerInicio,
    hashVerificador,
    callbackAutorizado,
    destinoAutorizado,
    construirRedirect
};
