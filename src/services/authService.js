
// Importamos las dependencias.
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Importamos la conexión a la base de datos.
const sql = require('../config/db');

// Importamos el modelo y la clase de errores.
const Cuenta = require('../models/Cuenta');
const AppError = require('../errors/AppError');

// Importamos los repositorios.
const cuentaRepository = require('../repositories/cuentaRepository');
const verificacionRepository = require('../repositories/verificacionRepository');

// Importamos el servicio de correo.
const emailService = require('./emailService');

// Importamos las utilidades.
const { generarCodigo, hashCodigo } = require('../utils/codigo');
const { generarToken } = require('../utils/token');

// Importamos los validadores.
const {
    validarCorreo,
    validarRegistro,
    validarLogin,
    validarVerificacion
} = require('../validators/authValidator');

// Registra una nueva cuenta.
async function registrar(datos) {

    // Validamos los datos recibidos.
    const { correo, nombre, password } = validarRegistro(datos);

    // Comprobamos si el correo ya está registrado.
    const existente = await cuentaRepository.buscarPorCorreo(correo);

    if (existente) {
        throw new AppError('El correo ya está registrado', 409);
    }

    // Protegemos la contraseña mediante bcrypt.
    const passwordHash = await bcrypt.hash(password, 12);

    // Generamos el código de verificación.
    const codigo = generarCodigo();

    let cuenta;

    try {

        // Creamos la cuenta y el código en una transacción.
        cuenta = await sql.begin(async (db) => {

            const nuevaCuenta = await cuentaRepository.crear({
                correo,
                nombre,
                passwordHash,
                verificada: false
            }, db);

            await verificacionRepository.crear(
                nuevaCuenta.id,
                hashCodigo(codigo),
                db
            );

            return nuevaCuenta;
        });

    } catch (error) {

        // Controlamos correos duplicados.
        if (error.code === '23505') {
            throw new AppError('El correo ya está registrado', 409);
        }

        throw error;
    }

    // Enviamos el código al correo electrónico.
    await emailService.enviarCodigo(correo, nombre, codigo);

    return {
        mensaje: 'Cuenta registrada. Revisa tu correo electrónico',
        cuenta: Cuenta.fromRow(cuenta).toJSON()
    };
}

// Verifica el correo electrónico de una cuenta.
async function verificar(datos) {

    const { correo, codigo } = validarVerificacion(datos);

    // Utilizamos una transacción para evitar usos simultáneos.
    const resultado = await sql.begin(async (db) => {

        const cuenta = await cuentaRepository.buscarPorCorreo(
            correo,
            db,
            true
        );

        if (!cuenta) {
            return {
                error: 'Código inválido o no disponible',
                status: 400
            };
        }

        if (cuenta.verificada) {
            return {
                error: 'La cuenta ya está verificada',
                status: 409
            };
        }

        // Buscamos el código activo.
        const registro = await verificacionRepository.buscarActivo(
            cuenta.id,
            db
        );

        if (!registro) {
            return {
                error: 'No existe un código disponible',
                status: 400
            };
        }

        // Comprobamos su vencimiento.
        if (registro.expirado) {

            await verificacionRepository.marcarUsado(
                registro.id,
                db
            );

            return {
                error: 'El código ha expirado',
                status: 400
            };
        }

        // Comprobamos el límite de intentos.
        if (registro.intentos >= 5) {

            await verificacionRepository.marcarUsado(
                registro.id,
                db
            );

            return {
                error: 'Se superó el límite de intentos',
                status: 429
            };
        }

        // Comparamos los hashes de forma segura.
        const recibido = Buffer.from(hashCodigo(codigo), 'hex');
        const guardado = Buffer.from(registro.hash_codigo, 'hex');

        const coincide =
            recibido.length === guardado.length &&
            crypto.timingSafeEqual(recibido, guardado);

        if (!coincide) {

            // Registramos el intento incorrecto.
            await verificacionRepository.aumentarIntentos(
                registro.id,
                db
            );

            if (registro.intentos + 1 >= 5) {
                return {
                    error: 'Se superó el límite de intentos',
                    status: 429
                };
            }

            return {
                error: 'Código de verificación incorrecto',
                status: 400
            };
        }

        // Invalidamos el código utilizado.
        await verificacionRepository.marcarUsado(
            registro.id,
            db
        );

        // Marcamos la cuenta como verificada.
        const actualizada = await cuentaRepository.verificarCuenta(
            cuenta.id,
            db
        );

        return {
            cuenta: Cuenta.fromRow(actualizada).toJSON()
        };
    });

    // Lanzamos el error fuera de la transacción para conservar
    // los intentos fallidos registrados en la base de datos.
    if (resultado.error) {
        throw new AppError(resultado.error, resultado.status);
    }

    return {
        mensaje: 'Correo verificado correctamente',
        cuenta: resultado.cuenta
    };
}

// Reenvía un nuevo código de verificación.
async function reenviarVerificacion(datos) {

    const correo = validarCorreo(datos.correo);

    const codigo = generarCodigo();

    const cuenta = await sql.begin(async (db) => {

        const existente = await cuentaRepository.buscarPorCorreo(
            correo,
            db,
            true
        );

        // No generamos códigos para cuentas inexistentes
        // o que ya fueron verificadas.
        if (!existente || existente.verificada) {
            return null;
        }

        // Invalidamos todos los códigos anteriores.
        await verificacionRepository.invalidarAnteriores(
            existente.id,
            db
        );

        // Guardamos el nuevo código.
        await verificacionRepository.crear(
            existente.id,
            hashCodigo(codigo),
            db
        );

        return existente;
    });

    if (cuenta) {
        await emailService.enviarCodigo(
            cuenta.correo,
            cuenta.nombre,
            codigo
        );
    }

    // Usamos una respuesta general para proteger la privacidad.
    return {
        mensaje: 'Si la cuenta existe y está pendiente de verificación, recibirás un nuevo código'
    };
}

// Inicia sesión mediante correo y contraseña.
async function login(datos) {

    const { correo, password } = validarLogin(datos);

    // Buscamos la cuenta.
    const registro = await cuentaRepository.buscarPorCorreo(correo);

    if (!registro || !registro.password_hash) {
        throw new AppError('Credenciales incorrectas', 401);
    }

    const cuenta = Cuenta.fromRow(registro);

    // Comparamos la contraseña con el hash almacenado.
    const passwordValido = await bcrypt.compare(
        password,
        cuenta.passwordHash
    );

    if (!passwordValido) {
        throw new AppError('Credenciales incorrectas', 401);
    }

    // Impedimos el acceso a cuentas sin verificar.
    if (!cuenta.verificada) {
        throw new AppError('Debes verificar tu correo electrónico', 403);
    }

    // Generamos el token JWT.
    const token = generarToken(cuenta);

    return {
        mensaje: 'Inicio de sesión exitoso',
        token,
        cuenta: cuenta.toJSON()
    };
}

// Consulta el perfil de una cuenta autenticada.
async function perfil(id) {

    const registro = await cuentaRepository.buscarPorId(id);

    if (!registro || !registro.verificada) {
        throw new AppError('Cuenta no disponible', 401);
    }

    // No devolvemos la contraseña ni su hash.
    return Cuenta.fromRow(registro).toJSON();
}

// Exportamos las operaciones de autenticación.
module.exports = {
    registrar,
    verificar,
    reenviarVerificacion,
    login,
    perfil
};
