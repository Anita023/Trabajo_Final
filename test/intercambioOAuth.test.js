const assert = require('node:assert/strict');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secreto-ficticio-para-el-canje';
process.env.DATABASE_URL = 'postgres://prueba:prueba@127.0.0.1:1/prueba';

const sql = require('../src/config/db');
const oauth = require('../src/repositories/oauthRepository');
const cuentas = require('../src/repositories/cuentaRepository');
const { intercambiarCodigo } = require('../src/controllers/oauthController');
const errorHandler = require('../src/middlewares/errorHandler');
const { hashCodigo } = require('../src/utils/codigo');
const { hashVerificador } = require('../src/utils/retornoOAuth');

const codigo = 'a'.repeat(64);
const verificador = 'b'.repeat(64);

async function canjear(body) {
    const req = { body };
    const res = {
        set() {},
        status(estado) {
            this.estado = estado;
            return this;
        },
        json(datos) {
            this.datos = datos;
        }
    };
    await intercambiarCodigo(req, res, error => errorHandler(error, req, res));
    return res;
}

for (const [parametro, body] of [
    ['codigo', { codigo }],
    ['code', { code: codigo }],
    ['ambos campos con el mismo valor', { codigo, code: codigo }]
]) {
    test('canjea con ' + parametro + ' y mantiene el vínculo con el verificador', async t => {
        const transaccion = {};
        t.mock.method(sql, 'begin', async ejecutar => ejecutar(transaccion));
        const consumir = t.mock.method(oauth, 'consumirCodigoOAuth', async () => ({ cuenta_id: 1 }));
        t.mock.method(cuentas, 'buscarPorId', async () => ({
            id: 1, correo: 'cuenta@example.com', nombre: 'Cuenta Ejemplo', verificada: true
        }));

        const res = await canjear({ ...body, verificador });
        assert.equal(res.estado, 200);
        assert.deepEqual(consumir.mock.calls[0].arguments, [
            hashCodigo(codigo), hashVerificador(verificador), transaccion
        ]);
        assert.equal(jwt.verify(res.datos.token, process.env.JWT_SECRET).id, 1);
        assert.equal(res.datos.cuenta.verificada, true);
    });
}

test('rechaza códigos ausentes, mal formados o ambiguos sin consultar el repositorio', async t => {
    const begin = t.mock.method(sql, 'begin', () => assert.fail('No se esperaba una transacción'));
    for (const body of [{}, { codigo: 'corto' }, { codigo: 123 }, { codigo, code: 'c'.repeat(64) }]) {
        const res = await canjear({ ...body, verificador });
        assert.equal(res.estado, 401);
        assert.deepEqual(res.datos, { error: 'Código OAuth inválido', detalles: [] });
    }
    assert.equal(begin.mock.callCount(), 0);
});

test('responde 401 cuando el repositorio no puede consumir el código', async t => {
    t.mock.method(sql, 'begin', async ejecutar => ejecutar({}));
    // La consulta devuelve null para desconocidos, utilizados, vencidos o desafío incorrecto.
    t.mock.method(oauth, 'consumirCodigoOAuth', async () => null);
    const res = await canjear({ codigo, verificador });
    assert.equal(res.estado, 401);
    assert.deepEqual(res.datos, { error: 'Código OAuth inválido, expirado o utilizado', detalles: [] });
});

test('un código bien formado todavía requiere un verificador válido', async t => {
    t.mock.method(sql, 'begin', async ejecutar => ejecutar({}));
    const consumir = t.mock.method(oauth, 'consumirCodigoOAuth', () => assert.fail('No se esperaba un consumo'));
    const res = await canjear({ codigo });
    assert.equal(res.estado, 400);
    assert.deepEqual(res.datos, { error: 'Verificador OAuth inválido', detalles: [] });
    assert.equal(consumir.mock.callCount(), 0);
});
