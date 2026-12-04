const assert = require('node:assert/strict');
const { createServer, request } = require('node:http');
const { once } = require('node:events');
const { test, mock } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'clave-ficticia-de-la-suite';
process.env.DATABASE_URL = 'postgres://prueba:prueba@127.0.0.1:1/prueba';
process.env.GESTION_API_URL = 'http://gestion.example.com';
process.env.CORS_ORIGINS = '';
const cargaEntorno = mock.method(require('dotenv'), 'config', () => ({}));
const app = require('../src/app');
cargaEntorno.mock.restore();

const marcas = ['cuerpo-privado', 'cookie-privada', 'oauth-privado', 'ruta-privada', 'jwt-invalido', 'dato-interno'];
const PREFIJO = '/api/usuarios';
const RUTA_JSON = '/api/usuarios';
const RUTA_PROTEGIDA = '/api/usuarios';
const RUTA_LOG_401 = '/api/usuarios/*';
const TOKEN_INVALIDO = 'Token inválido o expirado';
const cabeceras = { Cookie: 'sesion=cookie-privada' };

async function iniciar(t) {
    const servidor = createServer(app);
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    t.after(() => new Promise(resolve => servidor.close(resolve)));
    const actividad = t.mock.method(console, 'log', () => {});
    const errores = t.mock.method(console, 'error', () => {});

    return (metodo, ruta, { cuerpo, authorization } = {}) => new Promise((resolve, reject) => {
        const headers = { ...cabeceras };
        if (authorization) headers.Authorization = authorization;
        if (cuerpo !== undefined) {
            headers['Content-Type'] = 'application/json';
            headers['Content-Length'] = Buffer.byteLength(cuerpo);
        }
        const req = request({
            hostname: '127.0.0.1', port: servidor.address().port, method: metodo, path: ruta, headers
        }, res => {
            let contenido = '';
            res.setEncoding('utf8');
            res.on('data', fragmento => { contenido += fragmento; });
            res.on('end', () => {
                resolve({
                    estado: res.statusCode, contenido, tipo: res.headers['content-type'],
                    actividad: actividad.mock.calls.at(-1).arguments[0],
                    errores: errores.mock.calls.map(llamada => llamada.arguments)
                });
            });
            res.on('error', reject);
        });
        req.on('error', reject);
        req.end(cuerpo);
    });
}

function comprobar(res, estado, error, ruta, metodo) {
    assert.equal(res.estado, estado);
    assert.match(res.tipo, /^application\/json/);
    const datos = JSON.parse(res.contenido);
    assert.deepEqual(Object.keys(datos).sort(), ['detalles', 'error']);
    assert.equal(datos.error, error);
    assert.ok(Array.isArray(datos.detalles));

    const registro = JSON.parse(res.actividad);
    assert.deepEqual(Object.keys(registro).sort(), ['duracionMs', 'estado', 'fecha', 'metodo', 'ruta']);
    assert.equal(registro.ruta, ruta);
    assert.equal(registro.metodo, metodo);
    assert.equal(registro.estado, estado);
    assert.equal(new Date(registro.fecha).toISOString(), registro.fecha);
    assert.ok(registro.duracionMs >= 0);
    assert.deepEqual(res.errores, []);
    for (const marca of marcas) {
        assert.ok(!res.actividad.includes(marca));
        assert.ok(!res.contenido.includes(marca));
    }
    return datos.detalles;
}

test('oculta el cuerpo del JSON inválido y sus parámetros', async t => {
    const enviar = await iniciar(t);
    const res = await enviar('POST', RUTA_JSON + '?code=oauth-privado', {
        cuerpo: '{"password":"cuerpo-privado"', authorization: 'Bearer jwt-invalido'
    });
    assert.deepEqual(comprobar(res, 400, 'JSON inválido', PREFIJO + '/*', 'POST'), []);
});

test('devuelve un 404 uniforme sin registrar la ruta recibida', async t => {
    const enviar = await iniciar(t);
    const res = await enviar('GET', '/ruta-privada?code=oauth-privado');
    assert.deepEqual(comprobar(res, 404, 'Ruta no encontrada', '(sin ruta)', 'GET'), []);
});

test('rechaza credenciales ausentes e inválidas sin registrarlas', async t => {
    const enviar = await iniciar(t);
    const ruta = RUTA_PROTEGIDA + '?code=oauth-privado';
    comprobar(await enviar('GET', ruta), 401, 'Token requerido', RUTA_LOG_401, 'GET');
    const res = await enviar('GET', ruta, { authorization: 'Bearer jwt-invalido' });
    comprobar(res, 401, TOKEN_INVALIDO, RUTA_LOG_401, 'GET');
});

const jwt = require('jsonwebtoken');
const redes = require('../src/repositories/redSocialRepository');
const authorization = 'Bearer ' + jwt.sign({ id: 1, correo: 'cuenta@example.com' }, process.env.JWT_SECRET);

test('registra la plantilla del parámetro de ruta en un error de validación', async t => {
    const enviar = await iniciar(t);
    const res = await enviar('GET', '/api/usuarios/ruta-privada?code=oauth-privado', { authorization });
    assert.equal(comprobar(res, 400, 'Datos inválidos', '/api/usuarios/:id', 'GET')[0].campo, 'id');
    assert.ok(!res.actividad.includes(authorization));
});

test('traduce los conflictos de PostgreSQL sin divulgar detalles', async t => {
    t.mock.method(redes, 'crear', async () => {
        throw Object.assign(new Error('dato-interno'), { code: '23505', detail: 'dato-interno' });
    });
    t.mock.method(redes, 'eliminar', async () => {
        throw Object.assign(new Error('dato-interno'), { code: '23503', detail: 'dato-interno' });
    });
    const enviar = await iniciar(t);
    const ruta = '/api/redes-sociales';
    const duplicado = await enviar('POST', ruta, { authorization, cuerpo: '{"nombre":"Red Ejemplo"}' });
    comprobar(duplicado, 409, 'El registro ya existe', ruta, 'POST');
    const relacionada = await enviar('DELETE', ruta + '/1', { authorization });
    comprobar(relacionada, 409, 'La operación entra en conflicto con registros relacionados', ruta + '/:id', 'DELETE');
});

test('oculta detalles internos y no registra la excepción completa', async t => {
    t.mock.method(redes, 'listar', async () => {
        throw Object.assign(new Error('dato-interno'), {
            query: 'SELECT dato-interno', connection: 'dato-interno', status: 400
        });
    });
    const enviar = await iniciar(t);
    const ruta = '/api/redes-sociales';
    comprobar(await enviar('GET', ruta, { authorization }), 500, 'Error interno del servidor', ruta, 'GET');
});
