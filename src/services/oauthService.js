
// Importamos la conexión a PostgreSQL.
const sql = require('../config/db');
const { leerInicio, hashVerificador, destinoAutorizado, construirRedirect } = require('../utils/retornoOAuth');

// Importamos el modelo y la clase de errores.
const Cuenta = require('../models/Cuenta');
const AppError = require('../errors/AppError');

// Importamos los repositorios.
const cuentaRepository = require('../repositories/cuentaRepository');
const oauthRepository = require('../repositories/oauthRepository');
const verificacionRepository = require('../repositories/verificacionRepository');

// Importamos el servicio de verificación adicional.
const verificacionOAuthService = require('./verificacionOAuthService');

// Importamos las estrategias de autenticación OAuth.
const GoogleStrategy = require('../strategies/GoogleStrategy');
const FacebookStrategy = require('../strategies/FacebookStrategy');

// Importamos las utilidades de seguridad.
const {
    generarCodigoOAuth,
    hashCodigo
} = require('../utils/codigo');

const { generarToken } = require('../utils/token');

// Selecciona la estrategia según el proveedor.
// Patrón de diseño Strategy.
function obtenerEstrategia(proveedor) {

    switch (proveedor) {

        case 'google':
            return new GoogleStrategy();

        case 'facebook':
            return new FacebookStrategy();

        default:
            throw new AppError(
                'Proveedor OAuth no soportado',
                400
            );
    }
}

const diagnosticosPersistencia = new Map([
    ['42P01', 'tabla_no_disponible'],
    ['42703', 'columna_no_disponible'],
    ['42501', 'permisos_insuficientes'],
    ['28P01', 'autenticacion_base_datos'],
    ['3F000', 'esquema_no_disponible'],
    ['CONNECT_TIMEOUT', 'tiempo_conexion'],
    ['ECONNREFUSED', 'conexion_rechazada'],
    ['ENOTFOUND', 'host_no_resuelto'],
    ['ETIMEDOUT', 'tiempo_conexion']
]);

// Inicia el proceso de autenticación OAuth.
async function iniciarOAuth(proveedor, consulta) {
    const retorno = leerInicio(consulta);
    let etapa = 'destino_retorno';
    try {
        destinoAutorizado(retorno.plataforma);

        etapa = 'configuracion_proveedor';
        const estrategia = obtenerEstrategia(proveedor);

        etapa = 'generacion_estado';
        const state = generarCodigoOAuth();

        etapa = 'persistencia_estado';
        await oauthRepository.crearEstado(state, proveedor, retorno);

        etapa = 'url_autorizacion';
        return { url: estrategia.generarUrl(state), state };
    } catch (error) {
        if (!(error instanceof AppError) || error.status >= 500) {
            const motivo = etapa === 'persistencia_estado'
                ? diagnosticosPersistencia.get(error?.code) ?? 'error_persistencia'
                : 'error_interno';
            // El registro solo contiene etiquetas fijas. El middleware conserva la respuesta HTTP.
            console.error(JSON.stringify({ evento: 'inicio_oauth_fallido', proveedor, etapa, motivo }));
        }
        throw error;
    }
}

// Recupera o vincula una cuenta con una identidad OAuth.
// Esta función debe ejecutarse dentro de una transacción.
async function vincularCuenta(perfil, db) {

    // Buscamos si la identidad externa ya está registrada.
    const identidad = await oauthRepository.buscarIdentidad(
        perfil.proveedor,
        perfil.proveedorId,
        db
    );

    let cuenta;

    if (identidad) {

        // Recuperamos la cuenta vinculada.
        cuenta = await cuentaRepository.buscarPorId(
            identidad.cuenta_id,
            db
        );

        if (!cuenta || !cuenta.verificada) {
            throw new AppError(
                'Cuenta OAuth no disponible',
                401
            );
        }

        return cuenta;
    }

    // Impedimos vincular identidades sin verificar el correo.
    if (perfil.correoVerificado !== true) {
        throw new AppError(
            'El correo requiere una verificación adicional',
            403
        );
    }

    // Buscamos una cuenta con el mismo correo.
    cuenta = await cuentaRepository.buscarPorCorreo(
        perfil.correo,
        db,
        true
    );

    if (cuenta) {

        // Si la cuenta no estaba verificada,
        // invalidamos la contraseña anterior.
        if (!cuenta.verificada) {

            cuenta = await oauthRepository.verificarCuentaOAuth(
                cuenta.id,
                db
            );

            // Invalidamos los códigos de registro anteriores.
            await verificacionRepository.invalidarAnteriores(
                cuenta.id,
                db
            );
        }

    } else {

        // Creamos una nueva cuenta verificada.
        cuenta = await cuentaRepository.crear({
            correo: perfil.correo,
            nombre: perfil.nombre,
            passwordHash: null,
            verificada: true
        }, db);
    }

    // Vinculamos la identidad externa con la cuenta.
    await oauthRepository.crearIdentidad(
        cuenta.id,
        perfil.proveedor,
        perfil.proveedorId,
        db
    );

    return cuenta;
}

// Genera y almacena un código temporal de intercambio.
async function crearCodigoIntercambio(cuentaId, desafio, db) {

    const codigoTemporal = generarCodigoOAuth();

    // Guardamos únicamente el hash del código.
    await oauthRepository.crearCodigoOAuth(
        hashCodigo(codigoTemporal),
        cuentaId,
        desafio,
        db
    );

    return codigoTemporal;
}

// Procesa la respuesta del proveedor OAuth.
async function procesarCallback(
    proveedor,
    datos,
    estadoNavegador
) {

    const { code, state, error } = datos;

    // Comprobamos que el estado corresponda al navegador.
    if (
        typeof state !== 'string' ||
        !estadoNavegador ||
        state !== estadoNavegador
    ) {
        throw new AppError(
            'Estado OAuth inválido',
            400
        );
    }

    // Validamos y consumimos el estado una sola vez.
    const estadoValido = await oauthRepository.consumirEstado(
        state,
        proveedor
    );

    if (!estadoValido) {
        throw new AppError(
            'Estado OAuth inválido, expirado o utilizado',
            400
        );
    }

    // Controlamos la cancelación de la autenticación.
    // Solo redirigimos errores después de validar la cookie y consumir el state.
    try {
        return await finalizarCallback(proveedor, code, error, estadoValido);
    } catch (fallo) {
        if (estadoValido.plataforma === null || !(fallo instanceof AppError) || fallo.status >= 500) throw fallo;
        return construirRedirect(estadoValido.plataforma, { error: error ? 'cancelado' : 'acceso_incompleto' });
    }
}

async function finalizarCallback(proveedor, code, error, retorno) {
    if (error) {
        throw new AppError(
            'Autenticación cancelada o rechazada',
            400
        );
    }

    // Validamos el código de autorización.
    if (typeof code !== 'string' || !code) {
        throw new AppError(
            'Código de autorización requerido',
            400
        );
    }

    // Seleccionamos la estrategia correspondiente.
    const estrategia = obtenerEstrategia(proveedor);

    // Obtenemos la identidad directamente del proveedor.
    const perfil = await estrategia.obtenerPerfil(code);

    // GoogleStrategy ya comprueba la autenticidad del correo.
    if (proveedor === 'google') {
        perfil.correoVerificado = true;
    }

    // Comprobamos si la identidad ya está vinculada.
    const identidad = await oauthRepository.buscarIdentidad(
        proveedor,
        perfil.proveedorId
    );

    // Las identidades nuevas de Facebook deben verificar
    // el correo antes de crear o vincular una cuenta.
    if (
        !identidad &&
        proveedor === 'facebook' &&
        perfil.correoVerificado !== true
    ) {

        const resultado =
            await verificacionOAuthService.iniciarVerificacion(
                perfil,
                retorno.desafio
            );

        // Redireccionamos con la solicitud de verificación.
        // No enviamos el código del correo ni un JWT.
        return construirRedirect(retorno.plataforma, {
            requiereVerificacion: true,
            solicitud: resultado.solicitud
        });
    }

    try {

        // Vinculamos la cuenta y generamos el código temporal
        // dentro de una misma transacción.
        const codigoTemporal = await sql.begin(async (db) => {

            const cuenta = await vincularCuenta(
                perfil,
                db
            );

            return crearCodigoIntercambio(
                cuenta.id,
                retorno.desafio,
                db
            );
        });

        // Redireccionamos únicamente con el código temporal.
        return construirRedirect(retorno.plataforma, {
            [retorno.plataforma === 'academico' ? 'codigo' : 'code']: codigoTemporal
        });

    } catch (error) {

        // Controlamos conflictos por registros simultáneos.
        if (error.code === '23505') {
            throw new AppError(
                'Conflicto al vincular la cuenta. Intenta nuevamente',
                409
            );
        }

        throw error;
    }
}

// Verifica el correo de una identidad OAuth.
async function verificarCorreoOAuth(datos = {}) {

    let resultado;

    try {

        // La verificación, vinculación y creación del código
        // temporal se realizan en una misma transacción.
        resultado = await sql.begin(async (db) => {

            const verificacion =
                await verificacionOAuthService.comprobarCodigo(
                    datos,
                    db
                );

            // Conservamos los intentos fallidos registrados.
            if (verificacion.error) {
                return verificacion;
            }

            // Vinculamos la cuenta después de verificar el correo.
            const cuenta = await vincularCuenta(
                verificacion.perfil,
                db
            );

            // Generamos el código temporal de intercambio.
            const codigoTemporal = await crearCodigoIntercambio(
                cuenta.id,
                verificacion.desafio,
                db
            );

            return {
                mensaje: 'Correo OAuth verificado correctamente',
                code: codigoTemporal
            };
        });

    } catch (error) {

        if (error.code === '23505') {
            throw new AppError(
                'Conflicto al vincular la cuenta. Intenta nuevamente',
                409
            );
        }

        throw error;
    }

    // Lanzamos el error fuera de la transacción
    // para conservar los intentos incorrectos.
    if (resultado.error) {
        throw new AppError(
            resultado.error,
            resultado.status
        );
    }

    return resultado;
}

// Intercambia el código temporal por un token JWT.
async function intercambiarCodigo(datos = {}) {

    const { codigo, code, verificador } = datos || {};
    const codigoTemporal = codigo ?? code;

    // Validamos el formato del código temporal.
    if (
        (codigo !== undefined && code !== undefined && codigo !== code) ||
        typeof codigoTemporal !== 'string' ||
        !/^[a-f0-9]{64}$/.test(codigoTemporal)
    ) {
        throw new AppError(
            'Código OAuth inválido',
            401
        );
    }

    // Consumimos el código dentro de una transacción.
    const cuenta = await sql.begin(async (db) => {

        const registro = await oauthRepository.consumirCodigoOAuth(
            hashCodigo(codigoTemporal),
            hashVerificador(verificador),
            db
        );

        if (!registro) {
            throw new AppError(
                'Código OAuth inválido, expirado o utilizado',
                401
            );
        }

        // Recuperamos la cuenta correspondiente.
        const resultado = await cuentaRepository.buscarPorId(
            registro.cuenta_id,
            db
        );

        if (!resultado || !resultado.verificada) {
            throw new AppError(
                'Cuenta no disponible',
                401
            );
        }

        return Cuenta.fromRow(resultado);
    });

    // Generamos el token JWT de nuestra aplicación.
    const token = generarToken(cuenta);

    // Devolvemos únicamente información pública.
    return {
        mensaje: 'Inicio de sesión OAuth exitoso',
        token,
        cuenta: cuenta.toJSON()
    };
}

// Exportamos las operaciones del servicio.
module.exports = {
    iniciarOAuth,
    procesarCallback,
    verificarCorreoOAuth,
    intercambiarCodigo
};
