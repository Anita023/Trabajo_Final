const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { test } = require('node:test');
const { createHash } = require('node:crypto');

const host = 'https://personal-autenticacion.onrender.com';
const resultado = host + '/api/auth/oauth/resultado';
Object.assign(process.env, {
    NODE_ENV: 'production',
    CORS_ORIGINS: 'https://frontend-personal-gamma.vercel.app',
    OAUTH_MODO_ACADEMICO: 'true',
    OAUTH_ALLOW_LEGACY_POSTMAN: 'true',
    APP_REDIRECT_URL: resultado,
    APP_REDIRECT_WEB_URL: 'https://frontend-personal-gamma.vercel.app/oauth-retorno',
    APP_REDIRECT_ANDROID_URL: 'frontend-personal://oauth-retorno',
    GOOGLE_CLIENT_ID: 'google-ficticio',
    GOOGLE_CLIENT_SECRET: 'secreto-ficticio',
    GOOGLE_CALLBACK_URL: host + '/api/auth/google/callback',
    FACEBOOK_CLIENT_ID: 'facebook-ficticio',
    FACEBOOK_CLIENT_SECRET: 'secreto-ficticio',
    FACEBOOK_GRAPH_VERSION: 'v22.0',
    FACEBOOK_CALLBACK_URL: host + '/api/auth/facebook/callback',
    DATABASE_URL: 'postgres://prueba:prueba@127.0.0.1:1/prueba',
    JWT_SECRET: 'jwt-ficticio-para-pruebas'
});
const { leerInicio, destinoAutorizado, hashVerificador } = require('../src/utils/retornoOAuth');
const { hashCodigo } = require('../src/utils/codigo');
const GoogleStrategy = require('../src/strategies/GoogleStrategy');
const FacebookStrategy = require('../src/strategies/FacebookStrategy');
const verificacion = require('../src/services/verificacionOAuthService');
const sql = require('../src/config/db');
const repo = require('../src/repositories/oauthRepository');
const cuentas = require('../src/repositories/cuentaRepository');
const app = require('../src/app');

const verificador = 'e'.repeat(64);
const desafio = createHash('sha256').update(verificador).digest('hex');

test('exige activar el modo académico y presentar PKCE incluso con el legado habilitado', t => {
    process.env.OAUTH_MODO_ACADEMICO = 'false';
    t.after(() => { process.env.OAUTH_MODO_ACADEMICO = 'true'; });
    assert.throws(() => leerInicio({ plataforma: 'academico', desafio }), { status: 400 });
    process.env.OAUTH_MODO_ACADEMICO = 'true';
    assert.throws(() => leerInicio({ plataforma: 'academico' }), { status: 400 });
    assert.throws(() => hashVerificador(undefined), { status: 400 });
    assert.deepEqual(leerInicio({ plataforma: 'academico', desafio }), { plataforma: 'academico', desafio });
});

test('restringe el destino académico y conserva los destinos web y Android', t => {
    t.after(() => { process.env.APP_REDIRECT_URL = resultado; });
    assert.equal(destinoAutorizado('academico').href, resultado);
    for (const url of [
        'https://externo.example.com/api/auth/oauth/resultado',
        resultado + '?destino=https://externo.example.com',
        resultado + '/',
        'http://localhost:3001/api/auth/oauth/resultado'
    ]) {
        process.env.APP_REDIRECT_URL = url;
        assert.throws(() => destinoAutorizado('academico'), { status: 500 });
    }
    assert.equal(destinoAutorizado('web').href, process.env.APP_REDIRECT_WEB_URL);
    assert.equal(destinoAutorizado('android').href, process.env.APP_REDIRECT_ANDROID_URL);
});

async function iniciar(t) {
    const servidor = createServer(app);
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    t.after(() => new Promise(resolve => servidor.close(resolve)));
    t.mock.method(console, 'log', () => {});
    const base = 'http://127.0.0.1:' + servidor.address().port;
    return (path, opciones = {}) => fetch(base + path, { ...opciones, redirect: 'manual' });
}

test('retorno académico por navegador y canje con verificador original y consumo único', async t => {
    t.mock.method(GoogleStrategy.prototype, 'obtenerPerfil', async () => ({
        proveedor: 'google', proveedorId: 'persona-ficticia', nombre: 'Cuenta Ejemplo', correo: 'cuenta@example.com'
    }));
    t.mock.method(repo, 'buscarIdentidad', async () => ({ cuenta_id: 1 }));
    t.mock.method(cuentas, 'buscarPorId', async () => ({
        id: 1, correo: 'cuenta@example.com', nombre: 'Cuenta Ejemplo', verificada: true
    }));
    t.mock.method(sql, 'begin', async fn => fn({}));
    let estado, codigo;
    t.mock.method(repo, 'crearEstado', async (valor, proveedor, retorno) => { estado = { valor, proveedor, retorno }; });
    t.mock.method(repo, 'consumirEstado', async (valor, proveedor) => {
        if (valor !== estado?.valor || proveedor !== estado?.proveedor) return null;
        const retorno = estado.retorno;
        estado = null;
        return retorno;
    });
    t.mock.method(repo, 'crearCodigoOAuth', async (hash, id, reto) => { codigo = { hash, id, reto }; });
    t.mock.method(repo, 'consumirCodigoOAuth', async (hash, reto) => {
        if (hash !== codigo?.hash || reto !== codigo?.reto) return null;
        const cuenta_id = codigo.id;
        codigo = null;
        return { cuenta_id };
    });
    const enviar = await iniciar(t);
    const inicio = await enviar('/api/auth/google?plataforma=academico&desafio=' + desafio);
    assert.equal(inicio.status, 302);
    const salida = new URL(inicio.headers.get('location'));
    const state = salida.searchParams.get('state');
    assert.equal(salida.hostname, 'accounts.google.com');
    assert.deepEqual(estado.retorno, { plataforma: 'academico', desafio });
    const encabezado = inicio.headers.get('set-cookie');
    assert.match(encabezado, /HttpOnly/);
    assert.match(encabezado, /Secure/);
    const cookie = encabezado.split(';')[0];
    const callback = '/api/auth/google/callback?code=proveedor-ficticio&state=' + state;
    assert.equal((await enviar(callback)).status, 400);
    const retorno = await enviar(callback, { headers: { Cookie: cookie } });
    assert.equal(retorno.status, 302);
    assert.equal((await enviar(callback, { headers: { Cookie: cookie } })).status, 400);
    const url = new URL(retorno.headers.get('location'));
    assert.equal(url.origin + url.pathname, resultado);
    assert.deepEqual([...url.searchParams.keys()], ['codigo']);
    const temporal = url.searchParams.get('codigo');
    assert.match(temporal, /^[a-f0-9]{64}$/);
    assert.deepEqual(codigo, { hash: hashCodigo(temporal), id: 1, reto: desafio });

    const visible = await enviar(url.pathname + url.search);
    assert.equal(visible.status, 200);
    assert.equal(visible.headers.get('cache-control'), 'no-store');
    assert.equal(visible.headers.get('referrer-policy'), 'no-referrer');
    const json = await visible.json();
    assert.equal(json.code, temporal);
    assert.ok(!Object.hasOwn(json, 'token'));
    const canjear = datos => enviar('/api/auth/oauth/token', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos)
    });
    assert.equal((await canjear({ codigo: temporal })).status, 400);
    assert.equal((await canjear({ codigo: temporal, verificador: 'f'.repeat(64) })).status, 401);
    const canje = await canjear({ codigo: temporal, verificador });
    assert.equal(canje.status, 200);
    assert.equal(typeof (await canje.json()).token, 'string');
    assert.equal((await canjear({ codigo: temporal, verificador })).status, 401);
});

test('resultado admite code y codigo y rechaza valores contradictorios', async t => {
    const enviar = await iniciar(t);
    const code = 'a'.repeat(64);
    const path = '/api/auth/oauth/resultado';
    for (const nombre of ['code', 'codigo']) {
        const res = await enviar(path + '?' + nombre + '=' + code);
        assert.equal(res.status, 200);
        assert.equal((await res.json()).code, code);
    }
    assert.equal((await enviar(path + '?code=' + code + '&codigo=' + 'b'.repeat(64))).status, 400);
});

test('el retorno académico de Facebook conserva la solicitud de verificación adicional', async t => {
    t.mock.method(FacebookStrategy.prototype, 'obtenerPerfil', async () => ({
        proveedor: 'facebook', proveedorId: 'persona-ficticia', correoVerificado: false
    }));
    t.mock.method(repo, 'buscarIdentidad', async () => null);
    t.mock.method(repo, 'consumirEstado', async () => ({ plataforma: 'academico', desafio }));
    const solicitud = 'd'.repeat(64);
    const verificar = t.mock.method(verificacion, 'iniciarVerificacion', async () => ({ solicitud }));
    const enviar = await iniciar(t);
    const res = await enviar('/api/auth/facebook/callback?code=ficticio&state=estado-ficticio', {
        headers: { Cookie: 'oauth_state_facebook=estado-ficticio' }
    });
    assert.equal(res.status, 302);
    const url = new URL(res.headers.get('location'));
    assert.equal(url.origin + url.pathname, resultado);
    assert.deepEqual(Object.fromEntries(url.searchParams), { requiereVerificacion: 'true', solicitud });
    assert.equal(verificar.mock.calls[0].arguments[1], desafio);
    const visible = await enviar(url.pathname + url.search);
    assert.equal(visible.status, 200);
    assert.equal((await visible.json()).solicitud, solicitud);
});



// Comprueba el manejo de errores en el retorno académico.
test('el retorno académico controla la cancelación y el acceso incompleto', async t => {

    const enviar = await iniciar(t);
    const ruta = '/api/auth/oauth/resultado';

    // Comprobamos la cancelación del usuario.
    const cancelacion = await enviar(
        ruta + '?error=cancelado'
    );

    assert.equal(cancelacion.status, 400);

    const datosCancelacion = await cancelacion.json();

    assert.equal(
        datosCancelacion.error,
        'Autenticación OAuth cancelada'
    );

    // Comprobamos un acceso incompleto.
    const acceso = await enviar(
        ruta + '?error=acceso_incompleto'
    );

    assert.equal(acceso.status, 400);

    const datosAcceso = await acceso.json();

    assert.equal(
        datosAcceso.error,
        'No se pudo completar la autenticación OAuth'
    );
});
