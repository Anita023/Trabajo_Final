
 // Importamos la conexión a PostgreSQL.
const sql = require('../config/db');

// Importamos el modelo y la clase de errores.
const Cuenta = require('../models/Cuenta');
const AppError = require('../errors/AppError');

// Importamos los repositorios.
const cuentaRepository = require('../repositories/cuentaRepository');
const oauthRepository = require('../repositories/oauthRepository');
const verificacionRepository = require('../repositories/verificacionRepository');

// Importamos la estrategia de Google.
const GoogleStrategy = require('../strategies/GoogleStrategy');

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

        default:
            throw new AppError(
                'Proveedor OAuth no soportado',
                400
            );
    }
}

// Inicia el proceso de autenticación OAuth.
async function iniciarOAuth(proveedor) {

    // Seleccionamos la estrategia correspondiente.
    const estrategia = obtenerEstrategia(proveedor);

    // Generamos un estado aleatorio para proteger la solicitud.
    const state = generarCodigoOAuth();

    // Guardamos el estado temporal en PostgreSQL.
    await oauthRepository.crearEstado(
        state,
        proveedor
    );

    // Devolvemos la URL de autorización y el estado
    // para vincularlo posteriormente con el navegador.
    return {
        url: estrategia.generarUrl(state),
        state
    };
}

// Procesa la respuesta del proveedor OAuth.
async function procesarCallback(
    proveedor,
    datos,
    estadoNavegador
) {

    const { code, state, error } = datos;

    // Comprobamos que el estado corresponda al navegador
    // que inició la autenticación.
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
    const estadoValido =
        await oauthRepository.consumirEstado(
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

    // Seleccionamos la estrategia del proveedor.
    const estrategia = obtenerEstrategia(proveedor);

    // Obtenemos la identidad verificada del usuario.
    const perfil = await estrategia.obtenerPerfil(code);

    // Generamos un código temporal de intercambio.
    const codigoTemporal = generarCodigoOAuth();

    try {

        // Utilizamos una transacción para mantener
        // la consistencia de la información.
        await sql.begin(async (db) => {

            let cuenta;

            // Buscamos si la identidad externa ya existe.
            const identidad =
                await oauthRepository.buscarIdentidad(
                    proveedor,
                    perfil.proveedorId,
                    db
                );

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

            } else {

                // Buscamos una cuenta con el mismo correo.
                cuenta = await cuentaRepository.buscarPorCorreo(
                    perfil.correo,
                    db,
                    true
                );

                if (cuenta) {

                    // Si la cuenta no estaba verificada,
                    // invalidamos su contraseña anterior.
                    if (!cuenta.verificada) {

                        cuenta =
                            await oauthRepository.verificarCuentaOAuth(
                                cuenta.id,
                                db
                            );

                        // Invalidamos los códigos anteriores.
                        await verificacionRepository.invalidarAnteriores(
                            cuenta.id,
                            db
                        );
                    }

                } else {

                    // Creamos una cuenta nueva verificada.
                    // Las cuentas OAuth no requieren contraseña.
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
                    proveedor,
                    perfil.proveedorId,
                    db
                );
            }

            // Guardamos únicamente el hash del código temporal.
            // El repositorio establece una duración de cinco minutos.
            await oauthRepository.crearCodigoOAuth(
                hashCodigo(codigoTemporal),
                cuenta.id,
                db
            );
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

    // Construimos la URL de redireccionamiento.
    const redirectUrl = new URL(
        process.env.APP_REDIRECT_URL
    );

    // Enviamos el código temporal, nunca el JWT.
    redirectUrl.searchParams.set(
        'code',
        codigoTemporal
    );

    return redirectUrl.toString();
}

// Intercambia el código temporal por un token JWT.
async function intercambiarCodigo(datos = {}) {

    const { code } = datos;

    // Validamos el formato del código temporal.
    if (
        typeof code !== 'string' ||
        !/^[a-f0-9]{64}$/.test(code)
    ) {
        throw new AppError(
            'Código OAuth inválido',
            400
        );
    }

    // Consumimos el código dentro de una transacción.
    const cuenta = await sql.begin(async (db) => {

        const registro =
            await oauthRepository.consumirCodigoOAuth(
                hashCodigo(code),
                db
            );

        if (!registro) {
            throw new AppError(
                'Código OAuth inválido, expirado o utilizado',
                400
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
    intercambiarCodigo
};
