const assert = require('node:assert/strict');
const { test } = require('node:test');
const PDFDocument = require('pdfkit');

// Aísla la configuración y evita cargar cualquier archivo .env.
const dotenv = require('dotenv');
const cargaEntorno = require('node:test').mock.method(dotenv, 'config', () => ({}));
process.env.JWT_SECRET = 'secreto-ficticio-para-pruebas';
process.env.GESTION_API_URL = 'http://gestion.example.com';
process.env.NODE_ENV = 'test';
const { generarReportePersonas } = require('../src/services/reporteService');
cargaEntorno.mock.restore();

const correo = 'solicitante@example.com';
const token = 'jwt-ficticio';
const activo = { id: 1, numero: '+12025550101', tipo: 'Celular', activo: true };
const inactivo = { id: 2, numero: '+12025550102', tipo: 'Fijo', activo: false };
const perfil = { red: 'Comunidad Ejemplo', urlPerfil: 'https://example.com/perfil' };

function persona(telefonos = [], perfiles = []) {
    return {
        id: 1, nombre: 'Persona', apellido: 'Ejemplo', fechaNacimiento: '1995-07-20',
        edad: 31, ciudad: 'Ciudad Ejemplo', telefonos, perfiles
    };
}

async function generarConGestion(t, personas) {
    const consultar = t.mock.method(globalThis, 'fetch', async () => Response.json(personas));
    // Conserva el renderizado real y comprueba el texto entregado a PDFKit.
    const escribir = t.mock.method(PDFDocument.prototype, 'text');
    const resultado = await generarReportePersonas(token, correo);
    assert.equal(resultado.pdf.subarray(0, 5).toString(), '%PDF-');
    assert.match(resultado.nombreArchivo, /^reporte_personas_\d{4}-\d{2}-\d{2}\.pdf$/);
    assert.equal(consultar.mock.callCount(), 1);
    const [url, opciones] = consultar.mock.calls[0].arguments;
    assert.equal(url, process.env.GESTION_API_URL + '/api/usuarios/completo');
    assert.equal(opciones.method, 'GET');
    assert.equal(opciones.headers.Authorization, 'Bearer ' + token);
    return escribir.mock.calls.map(({ arguments: [texto] }) => texto);
}

for (const [caso, telefonos, esperados] of [
    ['solo activo', [activo], ['- +12025550101 (Celular) | Estado: Activo']],
    ['solo inactivo', [inactivo], ['- +12025550102 (Fijo) | Estado: Inactivo']],
    ['ambos estados', [activo, inactivo], [
        '- +12025550101 (Celular) | Estado: Activo',
        '- +12025550102 (Fijo) | Estado: Inactivo'
    ]]
]) {
    test('imprime el número, el tipo y el estado: ' + caso, async t => {
        const textos = await generarConGestion(t, [persona(telefonos, [perfil])]);
        assert.ok(textos.includes('Teléfonos:'));
        assert.deepEqual(textos.filter(texto => texto.startsWith('- +1202')), esperados);
    });
}

test('mantiene los datos personales y el perfil cuando faltan teléfonos', async t => {
    const textos = await generarConGestion(t, [persona([], [perfil])]);
    for (const esperado of [
        '1. Persona Ejemplo', 'Fecha de nacimiento: 1995-07-20', 'Edad: 31 años',
        'Ciudad: Ciudad Ejemplo', 'Sin registros',
        '- Comunidad Ejemplo: https://example.com/perfil'
    ]) {
        assert.ok(textos.includes(esperado), esperado);
    }
});

test('informa cuando faltan perfiles sociales', async t => {
    const textos = await generarConGestion(t, [persona([inactivo])]);
    assert.ok(textos.includes('- +12025550102 (Fijo) | Estado: Inactivo'));
    assert.equal(textos.filter(texto => texto === 'Sin registros').length, 1);
});

test('imprime Sin registros en ambas secciones vacías de una persona', async t => {
    const textos = await generarConGestion(t, [persona()]);
    assert.equal(textos.filter(texto => texto === 'Sin registros').length, 2);
});

test('genera un reporte vacío con encabezado y numeración', async t => {
    const textos = await generarConGestion(t, []);
    assert.ok(textos.includes('Total de personas activas: 0'));
    assert.ok(textos.includes('No existen personas activas registradas.'));
    assert.ok(textos.includes('Página 1 de 1'));
});

test('pagina el listado completo de teléfonos y numera todas las páginas', async t => {
    const telefonos = Array.from({ length: 80 }, (_, i) => ({
        ...inactivo, id: i + 1, numero: '+1202555' + (100 + i).toString().padStart(4, '0')
    }));
    const textos = await generarConGestion(t, [persona(telefonos, [perfil])]);
    assert.ok(textos.includes('Total de personas activas: 1'));
    assert.ok(textos.includes('Solicitado por: ' + correo));
    assert.ok(textos.some(texto => texto.startsWith('Fecha de generación: ')));
    assert.deepEqual(
        textos.filter(texto => texto.startsWith('- +1202')),
        telefonos.map(telefono => '- ' + telefono.numero + ' (Fijo) | Estado: Inactivo')
    );
    const paginas = textos.filter(texto => texto.startsWith('Página '));
    assert.ok(paginas.length > 1);
    assert.deepEqual(paginas, paginas.map((_, i) => 'Página ' + (i + 1) + ' de ' + paginas.length));
});

for (const [caso, responder, status] of [
    ['servicio no disponible', async () => new Response(null, { status: 503 }), 503],
    ['tiempo agotado', async () => { throw new DOMException('Tiempo agotado', 'TimeoutError'); }, 503],
    ['fallo de conexión', async () => { throw new TypeError('Fallo simulado'); }, 503],
    ['error HTTP de gestión', async () => new Response(null, { status: 500 }), 502],
    ['respuesta con formato inesperado', async () => Response.json({}), 502],
    ['JSON inválido', async () => new Response('no es JSON'), 502]
]) {
    test('propaga el error de comunicación: ' + caso, async t => {
        t.mock.method(globalThis, 'fetch', responder);
        await assert.rejects(generarReportePersonas(token, correo), { status });
    });
}
