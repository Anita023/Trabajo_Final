const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const auth = require('../src/middlewares/auth');
const errorHandler = require('../src/middlewares/errorHandler');
const { validarLogin } = require('../src/validators/authValidator');

const secretAnterior = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'test-secret-only';

test.after(() => {
    if (secretAnterior === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = secretAnterior;
});

function ejecutarAuth(authorization) {
    return new Promise((resolve) => {
        const req = { headers: { authorization } };
        const res = {
            statusCode: 200,
            cuerpo: null,
            status(codigo) {
                this.statusCode = codigo;
                return this;
            },
            json(cuerpo) {
                this.cuerpo = cuerpo;
                return this;
            }
        };

        auth(req, res, error => {
            if (error) errorHandler(error, req, res);
            resolve({ req, res, siguiente: !error });
        });
    });
}

test('el login tradicional sigue normalizando correo y validando contraseña', () => {
    assert.deepEqual(validarLogin({
        correo: '  Persona@Example.com ',
        password: 'passphrase'
    }), {
        correo: 'persona@example.com',
        password: 'passphrase'
    });
    assert.throws(() => validarLogin({
        correo: 'persona@example.com',
        password: ''
    }), { status: 400 });
});

test('la sesión acepta JWT firmado y rechaza ausentes o inválidos', async () => {
    const token = jwt.sign(
        { id: 7, correo: 'persona@example.com' },
        process.env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '1h' }
    );

    const valido = await ejecutarAuth(`Bearer ${token}`);
    assert.equal(valido.siguiente, true);
    assert.equal(valido.req.usuario.id, 7);

    const ausente = await ejecutarAuth(undefined);
    assert.equal(ausente.res.statusCode, 401);

    const invalido = await ejecutarAuth('Bearer no-es-jwt');
    assert.equal(invalido.res.statusCode, 401);
});
