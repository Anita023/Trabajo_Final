const test = require('node:test');
const assert = require('node:assert/strict');
const { registrar } = require('../src/controllers/authController');
const errorHandler = require('../src/middlewares/errorHandler');
const { validarRegistro } = require('../src/validators/authValidator');

const cuenta = { nombre: 'Persona Ejemplo', correo: 'registro@example.com' };

test('acepta una contraseña válida de 8 caracteres y otra de 72 bytes UTF-8', () => {
    for (const password of ['\u00c1bcdefg1', 'Ab1' + '\u00e9'.repeat(34) + 'x']) {
        assert.equal(validarRegistro({ ...cuenta, password }).password, password);
    }
});

const casosInvalidos = [
    ['menos de ocho caracteres', 'Abcdef1'],
    ['sin may\u00fasculas', 'abcdefg1'],
    ['sin min\u00fasculas', 'ABCDEFG1'],
    ['sin n\u00fameros', 'Abcdefgh'],
    ['m\u00e1s de 72 bytes UTF-8', 'Ab1' + '\u00e9'.repeat(35)]
];

for (const [caso, password] of casosInvalidos) {
    test('el registro responde HTTP 400 con detalle para una contrase\u00f1a ' + caso, async () => {
        const req = { body: { ...cuenta, password } };
        const res = {
            status(codigo) {
                this.codigo = codigo;
                return this;
            },
            json(datos) {
                this.datos = datos;
                return this;
            }
        };

        await registrar(req, res, (error) => errorHandler(error, req, res));

        assert.equal(res.codigo, 400);
        assert.deepEqual(res.datos, {
            error: 'Datos inv\u00e1lidos',
            detalles: [{
                campo: 'password',
                mensaje: 'Debe tener al menos 8 caracteres, una may\u00fascula, una min\u00fascula y un n\u00famero, con un m\u00e1ximo de 72 bytes UTF-8'
            }]
        });
    });
}

const correoLimite = 'a'.repeat(64) + '@' + 'b'.repeat(63) + '.' + 'c'.repeat(17) + '.com';
const nombreLimite = '\u{10400}'.repeat(100);
const passwordValida = 'Ejemplo1';

test('acepta un nombre de 100 caracteres Unicode después de recortar espacios', () => {
    const registro = validarRegistro({ ...cuenta, nombre: ' ' + nombreLimite + ' ', password: passwordValida });
    assert.equal(registro.nombre, nombreLimite);
});

test('acepta un correo de 150 caracteres después de normalizarlo', () => {
    assert.equal(correoLimite.length, 150);
    const registro = validarRegistro({ ...cuenta, correo: ' ' + correoLimite.toUpperCase() + ' ', password: passwordValida });
    assert.equal(registro.correo, correoLimite);
});

for (const [campo, valor, mensaje] of [
    ['nombre', nombreLimite + 'A', 'El nombre no puede superar los 100 caracteres'],
    ['correo', correoLimite.replace('.com', 'c.com'), 'El correo no puede superar los 150 caracteres']
]) {
    test('el registro rechaza con HTTP 400 un campo demasiado largo: ' + campo, async t => {
        const cuentas = require('../src/repositories/cuentaRepository');
        const buscarCuenta = t.mock.method(cuentas, 'buscarPorCorreo', async () => {
            assert.fail('El registro inválido no debe consultar la base de datos');
        });
        const req = { body: { ...cuenta, password: passwordValida, [campo]: valor } };
        const res = {
            status(codigo) {
                this.codigo = codigo;
                return this;
            },
            json(datos) {
                this.datos = datos;
                return this;
            }
        };

        await registrar(req, res, error => errorHandler(error, req, res));

        assert.equal(buscarCuenta.mock.callCount(), 0);
        assert.equal(res.codigo, 400);
        assert.deepEqual(res.datos, {
            error: 'Datos inválidos',
            detalles: [{ campo, mensaje }]
        });
    });
}
