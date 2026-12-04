const { performance } = require('node:perf_hooks');

function registrarActividad(prefijos) {
    return (req, res, next) => {
        const inicio = performance.now();

        res.once('finish', () => {
            // Solo se emiten prefijos y plantillas definidos por la aplicación.
            const rutaSolicitada = req.originalUrl.split('?', 1)[0].toLowerCase();
            const prefijo = prefijos.find(base =>
                rutaSolicitada === base || rutaSolicitada.startsWith(base + '/')
            );
            const plantilla = req.route?.path;
            const ruta = typeof plantilla === 'string'
                ? (prefijo && plantilla === '/' ? prefijo : (prefijo ?? '') + plantilla)
                : (prefijo ? prefijo + '/*' : '(sin ruta)');

            console.log(JSON.stringify({
                fecha: new Date().toISOString(),
                metodo: req.method,
                ruta,
                estado: res.statusCode,
                duracionMs: Math.round(performance.now() - inicio)
            }));
        });

        next();
    };
}

module.exports = registrarActividad;
