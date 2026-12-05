// Importamos la clase personalizada de errores.
const AppError = require('../errors/AppError');

// Valida y normaliza el correo electrónico.
function validarCorreo(correo) {
    if (
        typeof correo !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
    ) {
        throw new AppError('Datos inválidos', 400, [
            {
                campo: 'correo',
                mensaje: 'Debe ser un correo válido'
            }
        ]);
    }

    return correo.trim().toLowerCase();
}

// Valida los datos necesarios para registrar una cuenta.
function validarRegistro(datos = {}) {
    const detalles = [];

    const correo = validarCorreo(datos.correo);
    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';

    if ([...correo].length > 150) {
        detalles.push({
            campo: 'correo',
            mensaje: 'El correo no puede superar los 150 caracteres'
        });
    }

    if (!nombre) {
        detalles.push({
            campo: 'nombre',
            mensaje: 'El nombre es obligatorio'
        });
    } else if ([...nombre].length > 100) {
        detalles.push({
            campo: 'nombre',
            mensaje: 'El nombre no puede superar los 100 caracteres'
        });
    }

    if (
        typeof datos.password !== 'string' ||
        [...datos.password].length < 8 ||
        Buffer.byteLength(datos.password, 'utf8') > 72 ||
        !/\p{Lu}/u.test(datos.password) ||
        !/\p{Ll}/u.test(datos.password) ||
        !/\p{Nd}/u.test(datos.password)
    ) {
        detalles.push({
            campo: 'password',
            mensaje: 'Debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número, con un máximo de 72 bytes UTF-8'
        });
    }

    if (detalles.length > 0) {
        throw new AppError('Datos inválidos', 400, detalles);
    }

    return {
        correo,
        nombre,
        password: datos.password
    };
}

// Valida los datos para iniciar sesión.
function validarLogin(datos = {}) {
    const correo = validarCorreo(datos.correo);

    if (
        typeof datos.password !== 'string' ||
        !datos.password ||
        Buffer.byteLength(datos.password, 'utf8') > 72
    ) {
        throw new AppError('Datos inválidos', 400, [
            {
                campo: 'password',
                mensaje: 'Contraseña inválida'
            }
        ]);
    }

    return {
        correo,
        password: datos.password
    };
}

// Valida el código recibido por correo electrónico.
function validarVerificacion(datos = {}) {
    const correo = validarCorreo(datos.correo);

    if (
        typeof datos.codigo !== 'string' ||
        !/^\d{6}$/.test(datos.codigo)
    ) {
        throw new AppError('Datos inválidos', 400, [
            {
                campo: 'codigo',
                mensaje: 'Debe contener seis dígitos'
            }
        ]);
    }

    return {
        correo,
        codigo: datos.codigo
    };
}

// Exportamos las funciones de validación.
module.exports = {
    validarCorreo,
    validarRegistro,
    validarLogin,
    validarVerificacion
};