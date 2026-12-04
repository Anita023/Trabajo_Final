const assert = require('node:assert/strict');
const { createServer, request } = require('node:http');
const { once } = require('node:events');
const { test, mock } = require('node:test');
const jwt = require('jsonwebtoken');
const { cargarOrigenesPermitidos } = require('../src/config/cors');

const vercel = 'https://frontend-personal-gamma.vercel.app';
const ruta = '/api/reportes/personas';
const secreto = 'clave-ficticia-de-cors';

process.env.JWT_SECRET = secreto;
process.env.DATABASE_URL = 'postgres://prueba:prueba@127.0.0.1:1/prueba';
process.env.GESTION_API_URL = 'https://gestion.example.com';
const token = jwt.sign({ id: 1, correo: 'persona@example.com' }, secreto, { algorithm: 'HS256' });

async function iniciar(t, entorno = 'development') {
    process.env.NODE_ENV = entorno;
    process.env.CORS_ORIGINS = entorno === 'production' ? vercel : '';
    process.env.CORS_ORIGIN = '';
    const cargaEntorno = mock.method(require('dotenv'), 'config', () => ({}));
    let app;
    try {
        delete require.cache[require.resolve('../src/app')];
        delete require.cache[require.resolve('../src/config/env')];
        app = require('../src/app');
    } finally {
        cargaEntorno.mock.restore();
    }

    t.mock.method(console, 'log', () => {});
    const servidor = createServer(app);
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    t.after(() => new Promise(resolve => servidor.close(resolve)));

    return (metodo, headers = {}) => new Promise((resolve, reject) => {
        const req = request({
            hostname: '127.0.0.1', port: servidor.address().port, method: metodo, path: ruta, headers
        }, res => {
            const datos = [];
            res.on('data', parte => datos.push(parte));
            res.on('end', () => resolve({
                estado: res.statusCode, headers: res.headers, cuerpo: Buffer.concat(datos)
            }));
            res.on('error', reject);
        });
        req.on('error', reject);
        req.end();
    });
}

test('acepta el alias singular y da prioridad a la lista explícita', () => {
    const produccion = { NODE_ENV: 'production' };
    assert.deepEqual(cargarOrigenesPermitidos({ ...produccion, CORS_ORIGIN: vercel }), [vercel]);
    assert.deepEqual(cargarOrigenesPermitidos({
        ...produccion,
        CORS_ORIGIN: '*',
        CORS_ORIGINS: vercel + '/, https://otro.example.com, ' + vercel
    }), [vercel, 'https://otro.example.com']);
});

test('rechaza configuración de producción ausente, incompleta o inválida', () => {
    const produccion = { NODE_ENV: 'production' };
    for (const CORS_ORIGINS of [
        undefined, '', '*', 'https://otro.example.com', vercel + '/menu',
        vercel + ', http://localhost:8081', vercel + ', https://127.0.0.1:8081',
        vercel + ', https://nombre:clave-ficticia@otro.example.com'
    ]) {
        assert.throws(() => cargarOrigenesPermitidos({ ...produccion, CORS_ORIGINS }), /CORS/);
    }
    assert.throws(() => cargarOrigenesPermitidos({
        ...produccion, CORS_ORIGINS: '*', CORS_ORIGIN: vercel
    }), /CORS/);
});

test('producción permite Vercel y no autoriza orígenes locales', async t => {
    const enviar = await iniciar(t, 'production');
    const permitido = await enviar('GET', { Origin: vercel });
    assert.equal(permitido.headers['access-control-allow-origin'], vercel);
    assert.equal(permitido.estado, 401);
    const local = await enviar('GET', { Origin: 'http://localhost:8081' });
    assert.equal(local.headers['access-control-allow-origin'], undefined);
});

test('desarrollo permite los orígenes locales de Metro y omite CORS para otros', async t => {
    const enviar = await iniciar(t);
    for (const origen of ['http://localhost:8081', 'http://127.0.0.1:8081']) {
        const res = await enviar('GET', { Origin: origen });
        assert.equal(res.headers['access-control-allow-origin'], origen);
        assert.equal(res.estado, 401);
    }
    for (const origen of ['null', 'http://localhost:8082', 'https://externo.example.com']) {
        const res = await enviar('GET', { Origin: origen });
        assert.equal(res.headers['access-control-allow-origin'], undefined);
        assert.match(res.headers.vary, /Origin/i);
        assert.equal(res.estado, 401);
    }
});

test('OPTIONS permite Authorization y Content-Type al origen autorizado', async t => {
    const enviar = await iniciar(t, 'production');
    const preflight = {
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization,content-type'
    };
    const permitido = await enviar('OPTIONS', { ...preflight, Origin: vercel });
    assert.equal(permitido.estado, 204);
    assert.equal(permitido.headers['access-control-allow-origin'], vercel);
    assert.match(permitido.headers['access-control-allow-methods'], /\bGET\b/);
    assert.deepEqual(permitido.headers['access-control-allow-headers'].toLowerCase().split(',').sort(),
        ['authorization', 'content-type']);
    const denegado = await enviar('OPTIONS', { ...preflight, Origin: 'https://externo.example.com' });
    assert.equal(denegado.headers['access-control-allow-origin'], undefined);
});

test('sin Origin conserva el acceso autenticado y rechaza JWT ausentes o inválidos', async t => {
    const enviar = await iniciar(t);
    t.mock.method(globalThis, 'fetch', async () => Response.json([]));
    const sinToken = await enviar('GET');
    const invalido = await enviar('GET', { Authorization: 'Bearer token-ficticio-invalido' });
    const autorizado = await enviar('GET', { Authorization: 'Bearer ' + token });
    assert.equal(sinToken.estado, 401);
    assert.equal(invalido.estado, 401);
    assert.equal(autorizado.estado, 200);
    for (const res of [sinToken, invalido, autorizado]) {
        assert.equal(res.headers['access-control-allow-origin'], undefined);
    }
});

test('el navegador puede leer Content-Disposition de un PDF autenticado', async t => {
    const enviar = await iniciar(t, 'production');
    t.mock.method(globalThis, 'fetch', async () => Response.json([]));
    const res = await enviar('GET', { Origin: vercel, Authorization: 'Bearer ' + token });
    assert.equal(res.estado, 200);
    assert.equal(res.headers['access-control-allow-origin'], vercel);
    assert.equal(res.headers['access-control-expose-headers'], 'Content-Disposition');
    assert.match(res.headers['content-disposition'], /^attachment; filename="reporte_personas_\d{4}-\d{2}-\d{2}\.pdf"$/);
    assert.equal(res.cuerpo.subarray(0, 5).toString(), '%PDF-');
});
