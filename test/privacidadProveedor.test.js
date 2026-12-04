const assert = require('node:assert/strict');
const { test } = require('node:test');
const FacebookStrategy = require('../src/strategies/FacebookStrategy');

process.env.NODE_ENV = 'test';
process.env.FACEBOOK_CLIENT_ID = 'cliente-ficticio';
process.env.FACEBOOK_CLIENT_SECRET = 'secreto-ficticio';
process.env.FACEBOOK_CALLBACK_URL = 'http://localhost:3001/api/auth/facebook/callback';
process.env.FACEBOOK_GRAPH_VERSION = 'v22.0';

test('un fallo del proveedor no publica detalles de la solicitud ni genera logs sensibles', async t => {
    const log = t.mock.method(console, 'log', () => {});
    const warn = t.mock.method(console, 'warn', () => {});
    const error = t.mock.method(console, 'error', () => {});
    const tokenPrueba = 'token-ficticio';
    const codigoPrueba = 'codigo-ficticio';
    const respuestas = [
        Response.json({ access_token: tokenPrueba }),
        Response.json({ data: { is_valid: true, app_id: 'cliente-ficticio', user_id: 'persona-ficticia' } })
    ];
    const solicitar = t.mock.method(globalThis, 'fetch', async (url, options) => {
        if (respuestas.length) return respuestas.shift();
        throw new Error(`Detalle ficticio del proveedor: ${url} ${options.headers.Authorization} ${codigoPrueba}`);
    });

    await assert.rejects(new FacebookStrategy().obtenerPerfil(codigoPrueba), {
        status: 401,
        message: 'No fue posible autenticar con Facebook',
        detalles: []
    });
    assert.equal(solicitar.mock.callCount(), 3);
    for (const salida of [log, warn, error]) assert.equal(salida.mock.callCount(), 0);
});
