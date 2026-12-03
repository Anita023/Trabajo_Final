const test = require('node:test');
const assert = require('node:assert/strict');
const securityHeaders = require('../src/middlewares/securityHeaders');

const entornoAnterior = process.env.NODE_ENV;

test.after(() => {
    if (entornoAnterior === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = entornoAnterior;
});

test('aplica encabezados de seguridad y HSTS solo en producción', () => {
    const headers = {};
    const res = {
        set(valores) {
            Object.assign(headers, valores);
        },
        setHeader(nombre, valor) {
            headers[nombre] = valor;
        },
        set(nombre, valor) {
            if (typeof nombre === 'object') {
                Object.assign(headers, nombre);
            } else {
                headers[nombre] = valor;
            }
        }
    };
    let siguiente = false;

    process.env.NODE_ENV = 'production';
    securityHeaders({}, res, () => { siguiente = true; });

    assert.equal(headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(headers['X-Frame-Options'], 'DENY');
    assert.equal(headers['Referrer-Policy'], 'no-referrer');
    assert.equal(headers['Cache-Control'], 'no-store');
    assert.equal(
        headers['Strict-Transport-Security'],
        'max-age=31536000'
    );
    assert.equal(siguiente, true);
});
