const ORIGEN_FRONTEND_PRODUCCION =
    'https://frontend-personal-gamma.vercel.app';

const ORIGENES_DESARROLLO = [
    'http://localhost:8081',
    'http://127.0.0.1:8081'
];

function normalizarOrigen(valor) {
    const candidato = valor.trim().replace(/\/$/, '');
    let url;

    try {
        url = new URL(candidato);
    } catch {
        throw new Error(`Origen CORS inválido: ${valor}`);
    }

    const esLoopback = ['localhost', '127.0.0.1', '[::1]']
        .includes(url.hostname);
    const protocoloValido = url.protocol === 'https:' ||
        (esLoopback && url.protocol === 'http:');

    if (
        url.origin !== candidato ||
        !protocoloValido ||
        url.username ||
        url.password
    ) {
        throw new Error(`Origen CORS inválido: ${valor}`);
    }

    return url.origin;
}

function cargarOrigenesPermitidos(valor, entorno) {
    const configurados = typeof valor === 'string' ?
        valor.split(',').map((origen) => origen.trim()).filter(Boolean) :
        [];

    if (entorno === 'production') {
        if (configurados.length === 0) {
            throw new Error('CORS_ORIGINS debe configurarse en producción');
        }

        const origenes = [...new Set(configurados.map(normalizarOrigen))];
        if (!origenes.includes(ORIGEN_FRONTEND_PRODUCCION)) {
            throw new Error(
                `CORS_ORIGINS debe incluir ${ORIGEN_FRONTEND_PRODUCCION}`
            );
        }
        return origenes;
    }

    return [...new Set(
        (configurados.length ? configurados : ORIGENES_DESARROLLO)
            .map(normalizarOrigen)
    )];
}

function crearValidadorOrigen(origenesPermitidos) {
    return (origen, callback) => {
        if (!origen) {
            return callback(null, false);
        }

        return callback(null, origenesPermitidos.includes(origen));
    };
}

module.exports = {
    ORIGEN_FRONTEND_PRODUCCION,
    cargarOrigenesPermitidos,
    crearValidadorOrigen
};
