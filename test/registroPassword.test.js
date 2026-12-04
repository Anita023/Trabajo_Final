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
