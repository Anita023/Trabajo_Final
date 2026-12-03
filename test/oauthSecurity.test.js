const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const {
    leerInicio,
    hashVerificador,
    callbackAutorizado,
    destinoAutorizado
} = require('../src/utils/retornoOAuth');
const {
    ORIGEN_FRONTEND_PRODUCCION,
    cargarOrigenesPermitidos,
    crearValidadorOrigen
} = require('../src/config/cors');
const GoogleStrategy = require('../src/strategies/GoogleStrategy');
const FacebookStrategy = require('../src/strategies/FacebookStrategy');

const valorAnterior = {
    NODE_ENV: process.env.NODE_ENV,
    OAUTH_ALLOW_LEGACY_POSTMAN: process.env.OAUTH_ALLOW_LEGACY_POSTMAN,
    APP_REDIRECT_WEB_URL: process.env.APP_REDIRECT_WEB_URL,
    APP_REDIRECT_ANDROID_URL: process.env.APP_REDIRECT_ANDROID_URL,
    APP_REDIRECT_URL: process.env.APP_REDIRECT_URL
};

function restaurarEntorno() {
    for (const [clave, valor] of Object.entries(valorAnterior)) {
        if (valor === undefined) {
            delete process.env[clave];
        } else {
            process.env[clave] = valor;
        }
    }
}

test.afterEach(restaurarEntorno);

test('requiere plataforma y desafío PKCE para web y Android', () => {
    process.env.NODE_ENV = 'production';
    process.env.OAUTH_ALLOW_LEGACY_POSTMAN = 'true';

    for (const plataforma of ['web', 'android']) {
        assert.deepEqual(leerInicio({
            plataforma,
            desafio: 'a'.repeat(64)
        }), { plataforma, desafio: 'a'.repeat(64) });
    }

    assert.throws(() => leerInicio(), { status: 400 });
    assert.throws(
        () => leerInicio({ plataforma: 'web' }),
        { status: 400 }
    );
});

test('el flujo legado de Postman requiere opt-in explícito solo en desarrollo', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.OAUTH_ALLOW_LEGACY_POSTMAN;
    assert.throws(() => leerInicio(), { status: 400 });

    process.env.OAUTH_ALLOW_LEGACY_POSTMAN = 'true';
    assert.deepEqual(leerInicio(), { plataforma: null, desafio: null });
    assert.equal(hashVerificador(undefined), null);

    process.env.NODE_ENV = 'production';
    assert.throws(() => leerInicio(), { status: 400 });
    assert.throws(() => hashVerificador(undefined), { status: 400 });
});

test('valida el verificador y no permite omitirlo fuera del flujo legado local', () => {
    process.env.NODE_ENV = 'production';
    const verificador = 'b'.repeat(64);
    assert.equal(
        hashVerificador(verificador),
        createHash('sha256').update(verificador).digest('hex')
    );
    assert.throws(() => hashVerificador(undefined), { status: 400 });
    assert.throws(() => hashVerificador('invalid'), { status: 400 });
});

test('CORS requiere la lista explícita y el origen de producción', () => {
    assert.throws(
        () => cargarOrigenesPermitidos('', 'production'),
        /CORS_ORIGINS debe configurarse/
    );
    assert.throws(
        () => cargarOrigenesPermitidos('https://otro.example', 'production'),
        /debe incluir/
    );
    assert.throws(
        () => cargarOrigenesPermitidos('*', 'production'),
        /Origen CORS inválido/
    );

    const permitidos = cargarOrigenesPermitidos(
        `${ORIGEN_FRONTEND_PRODUCCION},https://admin.example`,
        'production'
    );
    assert.deepEqual(permitidos, [
        ORIGEN_FRONTEND_PRODUCCION,
        'https://admin.example'
    ]);
});

test('CORS permite solo los orígenes listados y no bloquea clientes nativos', () => {
    const validar = crearValidadorOrigen(
        cargarOrigenesPermitidos('', 'development')
    );

    const comprobar = (origen) => new Promise((resolve, reject) => {
        validar(origen, (error, permitido) => {
            if (error) reject(error);
            else resolve(permitido);
        });
    });

    return Promise.all([
        comprobar('http://localhost:8081'),
        comprobar('https://frontend-personal-gamma.vercel.app'),
        comprobar(undefined)
    ]).then(([local, noAutorizado, nativo]) => {
        assert.equal(local, true);
        assert.equal(noAutorizado, false);
        assert.equal(nativo, false);
    });
});

test('acepta solo destinos de retorno configurados y de forma permitida', () => {
    process.env.NODE_ENV = 'production';
    process.env.APP_REDIRECT_WEB_URL =
        'https://frontend-personal-gamma.vercel.app/oauth-retorno';
    process.env.APP_REDIRECT_ANDROID_URL =
        'frontend-personal://oauth-retorno';

    assert.equal(
        destinoAutorizado('web').origin,
        ORIGEN_FRONTEND_PRODUCCION
    );
    assert.equal(
        destinoAutorizado('android').protocol,
        'frontend-personal:'
    );

    process.env.APP_REDIRECT_WEB_URL =
        'https://attacker.example/oauth-retorno';
    assert.throws(() => destinoAutorizado('web'), { status: 500 });

    process.env.NODE_ENV = 'development';
    process.env.OAUTH_ALLOW_LEGACY_POSTMAN = 'true';
    process.env.APP_REDIRECT_URL =
        'http://localhost:3000/api/auth/oauth/resultado';
    assert.equal(
        destinoAutorizado(null).origin,
        'http://localhost:3000'
    );
    process.env.APP_REDIRECT_URL =
        'https://attacker.example/api/auth/oauth/resultado';
    assert.throws(() => destinoAutorizado(null), { status: 500 });
});

test('autoriza solo callbacks OAuth registrados', () => {
    process.env.NODE_ENV = 'production';
    assert.equal(callbackAutorizado(
        'google',
        'https://personal-autenticacion.onrender.com/api/auth/google/callback'
    ), true);
    assert.equal(callbackAutorizado(
        'facebook',
        'https://personal-autenticacion.onrender.com/api/auth/facebook/callback'
    ), true);
    assert.equal(callbackAutorizado(
        'google',
        'https://attacker.example/api/auth/google/callback'
    ), false);
    assert.equal(callbackAutorizado(
        'facebook',
        'https://personal-autenticacion.onrender.com/other'
    ), false);

    process.env.NODE_ENV = 'development';
    assert.equal(callbackAutorizado(
        'google',
        'http://localhost:3000/api/auth/google/callback'
    ), true);
    assert.equal(callbackAutorizado(
        'google',
        'https://attacker.example/api/auth/google/callback'
    ), false);
});

test('las URLs de autorización usan únicamente los proveedores legítimos', () => {
    process.env.NODE_ENV = 'production';
    process.env.GOOGLE_CLIENT_ID = 'google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-secret';
    process.env.GOOGLE_CALLBACK_URL =
        'https://personal-autenticacion.onrender.com/api/auth/google/callback';
    process.env.FACEBOOK_CLIENT_ID = 'facebook-client-id';
    process.env.FACEBOOK_CLIENT_SECRET = 'test-secret';
    process.env.FACEBOOK_GRAPH_VERSION = 'v22.0';
    process.env.FACEBOOK_CALLBACK_URL =
        'https://personal-autenticacion.onrender.com/api/auth/facebook/callback';

    const google = new URL(new GoogleStrategy().generarUrl('state-test'));
    const facebook = new URL(new FacebookStrategy().generarUrl('state-test'));

    assert.equal(google.origin, 'https://accounts.google.com');
    assert.equal(
        google.searchParams.get('redirect_uri'),
        process.env.GOOGLE_CALLBACK_URL
    );
    assert.equal(facebook.origin, 'https://www.facebook.com');
    assert.equal(
        facebook.searchParams.get('redirect_uri'),
        process.env.FACEBOOK_CALLBACK_URL
    );
});
