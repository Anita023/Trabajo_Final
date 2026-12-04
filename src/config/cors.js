const cors = require('cors');

const ORIGEN_VERCEL = 'https://frontend-personal-gamma.vercel.app';
const ORIGENES_LOCALES = ['http://localhost:8081', 'http://127.0.0.1:8081'];
const HOSTS_LOCALES = ['localhost', '127.0.0.1', '[::1]'];

function normalizarOrigen(valor, produccion) {
    const candidato = valor.trim().replace(/\/$/, '');
    let url;
    try {
        url = new URL(candidato);
    } catch {
        throw new Error('CORS requiere orígenes HTTP(S) explícitos, sin comodines ni rutas');
    }

    const local = HOSTS_LOCALES.includes(url.hostname);
    const seguro = produccion
        ? url.protocol === 'https:' && !local
        : url.protocol === 'https:' || (local && url.protocol === 'http:');
    if (!seguro || url.origin !== candidato) {
        throw new Error('Origen CORS inválido para el entorno actual');
    }

    return url.origin;
}

function cargarOrigenesPermitidos({ NODE_ENV, CORS_ORIGINS, CORS_ORIGIN }) {
    const produccion = NODE_ENV === 'production';
    const valor = CORS_ORIGINS?.trim() || CORS_ORIGIN?.trim();
    const configurados = valor?.split(',').map(origen => origen.trim()).filter(Boolean) ?? [];

    if (!produccion && !valor) return [...ORIGENES_LOCALES];

    const origenes = [...new Set(configurados.map(origen => normalizarOrigen(origen, produccion)))];
    if (produccion && !origenes.includes(ORIGEN_VERCEL)) {
        throw new Error(`CORS_ORIGINS o CORS_ORIGIN debe incluir ${ORIGEN_VERCEL} en producción`);
    }
    if (origenes.length === 0) {
        throw new Error('Configura al menos un origen CORS explícito');
    }
    return origenes;
}

function crearCors(origenes, opciones) {
    const permitidos = new Set(origenes);
    const autorizar = cors({
        ...opciones,
        origin: (origen, callback) => callback(null, permitidos.has(origen)),
        allowedHeaders: ['Authorization', 'Content-Type']
    });

    return (req, res, next) => {
        // La respuesta también varía cuando la solicitud no recibe autorización CORS.
        res.vary('Origin');
        return autorizar(req, res, next);
    };
}

module.exports = { cargarOrigenesPermitidos, crearCors };
