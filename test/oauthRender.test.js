const assert = require('node:assert/strict');
const { createServer, request } = require('node:http');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const { rateLimit } = require('express-rate-limit');

const dominio = 'https://personal-autenticacion.onrender.com';
Object.assign(process.env, {
    NODE_ENV: 'production',
    RENDER: 'true',
    RENDER_SERVICE_TYPE: 'web',
    CORS_ORIGINS: 'https://frontend-personal-gamma.vercel.app',
    APP_REDIRECT_WEB_URL: 'https://frontend-personal-gamma.vercel.app/oauth-retorno',
    APP_REDIRECT_ANDROID_URL: 'frontend-personal://oauth-retorno',
    GOOGLE_CLIENT_ID: 'cliente-ficticio-google',
    GOOGLE_CLIENT_SECRET: 'secreto-ficticio-google',
    GOOGLE_CALLBACK_URL: dominio + '/api/auth/google/callback',
    FACEBOOK_CLIENT_ID: 'cliente-ficticio-facebook',
    FACEBOOK_CLIENT_SECRET: 'secreto-ficticio-facebook',
    FACEBOOK_CALLBACK_URL: dominio + '/api/auth/facebook/callback',
    FACEBOOK_GRAPH_VERSION: 'v22.0',
    DATABASE_URL: 'postgres://prueba:prueba@127.0.0.1:1/prueba'
});
const app = require('../src/app');
const repo = require('../src/repositories/oauthRepository');
const desafio = 'a'.repeat(64);

async function iniciar(t, aplicacion = app) {
    const servidor = createServer(aplicacion);
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    t.after(() => new Promise(resolve => servidor.close(resolve)));
    return (path, ip = '198.51.100.10') => new Promise((resolve, reject) => {
        const req = request({
            hostname: '127.0.0.1', port: servidor.address().port, path,
            headers: { 'X-Forwarded-For': ip }
        }, res => {
            let cuerpo = '';
            res.setEncoding('utf8');
            res.on('data', parte => { cuerpo += parte; });
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, cuerpo }));
            res.on('error', reject);
        });
        req.on('error', reject);
        req.end();
    });
}

function inicio(proveedor, plataforma = 'web') {
    return '/api/auth/' + proveedor + '?plataforma=' + plataforma + '&desafio=' + desafio;
}

test('la advertencia del limitador con trust proxy desactivado no genera 500', async t => {
    const avisos = [];
    const ejemplo = express();
    ejemplo.use(rateLimit({ logger: { warn() {}, error: error => avisos.push(error.code) } }));
    ejemplo.get('/', (req, res) => res.sendStatus(200));
    const enviar = await iniciar(t, ejemplo);
    assert.equal((await enviar('/')).status, 200);
    assert.deepEqual(avisos, ['ERR_ERL_UNEXPECTED_X_FORWARDED_FOR']);
});

test('Render inicia ambos proveedores y conserva state, PKCE y cookie segura', async t => {
    assert.equal(app.get('trust proxy'), 1);
    const avisos = t.mock.method(console, 'warn', () => {});
    const llamadas = t.mock.method(repo, 'crearEstado', async () => {});
    const enviar = await iniciar(t);
    for (const [proveedor, plataforma, host] of [
        ['google', 'web', 'accounts.google.com'],
        ['facebook', 'android', 'www.facebook.com']
    ]) {
        const resultado = await enviar(inicio(proveedor, plataforma));
        assert.equal(resultado.status, 302);
        const destino = new URL(resultado.headers.location);
        assert.equal(destino.hostname, host);
        const state = destino.searchParams.get('state');
        assert.match(state, /^[a-f0-9]{64}$/);
        const cookie = resultado.headers['set-cookie'][0];
        assert.ok(cookie.startsWith('oauth_state_' + proveedor + '=' + state + ';'));
        assert.match(cookie, /HttpOnly/);
        assert.match(cookie, /Secure/);
        assert.match(cookie, /SameSite=Lax/);
        assert.deepEqual(llamadas.mock.calls.at(-1).arguments, [state, proveedor, { plataforma, desafio }]);
    }
    assert.equal(avisos.mock.callCount(), 0);
});

test('el límite se mantiene y distingue los clientes reenviados por el proxy', async t => {
    const crear = t.mock.method(repo, 'crearEstado', async () => {});
    const enviar = await iniciar(t);
    for (let i = 0; i < 10; i++) {
        const respuesta = await enviar(inicio('google'), '192.0.2.' + (i + 1) + ', 198.51.100.20');
        assert.equal(respuesta.status, 302);
    }
    assert.equal((await enviar(inicio('google'), '192.0.2.100, 198.51.100.20')).status, 429);
    assert.equal((await enviar(inicio('google'), '198.51.100.21')).status, 302);
    assert.equal(crear.mock.callCount(), 11);
});

test('un PKCE incompleto devuelve 400 antes de persistir state', async t => {
    const guardar = t.mock.method(repo, 'crearEstado', async () => {});
    const enviar = await iniciar(t);
    assert.equal((await enviar('/api/auth/google?plataforma=web', '198.51.100.30')).status, 400);
    assert.equal(guardar.mock.callCount(), 0);
});

test('un retorno o callback inválido genera diagnóstico seguro sin tocar la base', async t => {
    const guardar = t.mock.method(repo, 'crearEstado', async () => {});
    const log = t.mock.method(console, 'error', () => {});
    const enviar = await iniciar(t);
    const original = process.env.APP_REDIRECT_WEB_URL;
    const callbackOriginal = process.env.FACEBOOK_CALLBACK_URL;
    t.after(() => {
        process.env.APP_REDIRECT_WEB_URL = original;
        process.env.FACEBOOK_CALLBACK_URL = callbackOriginal;
    });
    process.env.APP_REDIRECT_WEB_URL = 'https://destino.example.com/parametro-sensible';
    const retorno = await enviar(inicio('google'), '198.51.100.40');
    process.env.APP_REDIRECT_WEB_URL = original;
    process.env.FACEBOOK_CALLBACK_URL = 'https://destino.example.com/parametro-sensible';
    const callback = await enviar(inicio('facebook'), '198.51.100.40');
    for (const resultado of [retorno, callback]) {
        assert.equal(resultado.status, 500);
        assert.deepEqual(JSON.parse(resultado.cuerpo), { error: 'Error interno del servidor', detalles: [] });
    }
    assert.deepEqual(log.mock.calls.map(c => JSON.parse(c.arguments[0])), [
        { evento: 'inicio_oauth_fallido', proveedor: 'google', etapa: 'destino_retorno', motivo: 'error_interno' },
        { evento: 'inicio_oauth_fallido', proveedor: 'facebook', etapa: 'configuracion_proveedor', motivo: 'error_interno' }
    ]);
    assert.equal(guardar.mock.callCount(), 0);
});

test('un fallo simulado de persistencia registra su categoría sin filtrar el error', async t => {
    t.mock.method(repo, 'crearEstado', async () => {
        throw Object.assign(new Error('consulta y datos sensibles ficticios'), { code: '42703' });
    });
    const log = t.mock.method(console, 'error', () => {});
    const enviar = await iniciar(t);
    const resultado = await enviar(inicio('google'), '198.51.100.50');
    assert.equal(resultado.status, 500);
    assert.deepEqual(JSON.parse(resultado.cuerpo), { error: 'Error interno del servidor', detalles: [] });
    assert.deepEqual(log.mock.calls.map(c => JSON.parse(c.arguments[0])), [
        { evento: 'inicio_oauth_fallido', proveedor: 'google', etapa: 'persistencia_estado', motivo: 'columna_no_disponible' }
    ]);
    assert.equal(resultado.headers['set-cookie'], undefined);
});
