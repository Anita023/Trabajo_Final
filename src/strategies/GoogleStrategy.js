// Importamos la librería oficial de autenticación de Google.
const { OAuth2Client } = require('google-auth-library');

// Importamos nuestra clase personalizada de errores.
const AppError = require('../errors/AppError');
const { callbackAutorizado } = require('../utils/retornoOAuth');

// Estrategia de autenticación mediante Google OAuth.
class GoogleStrategy {

    // Atributo privado del cliente OAuth.
    #cliente;

    constructor() {
        if (!callbackAutorizado('google', process.env.GOOGLE_CALLBACK_URL)) {
            throw new AppError(
                'Callback de Google sin configurar o no autorizado',
                500
            );
        }

        this.#cliente = new OAuth2Client(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            process.env.GOOGLE_CALLBACK_URL
        );
    }

    // Genera la URL de autorización de Google.
    generarUrl(state) {

        return this.#cliente.generateAuthUrl({
            access_type: 'online',

            scope: [
                'openid',
                'email',
                'profile'
            ],

            state,

            prompt: 'select_account'
        });
    }

    // Intercambia el código de autorización y obtiene
    // la identidad del usuario.
    async obtenerPerfil(codigo) {

        if (!codigo) {
            throw new AppError(
                'Código de autorización requerido',
                400
            );
        }

        let payload;

        try {

            // Intercambiamos el código por los tokens de Google.
            const { tokens } =
                await this.#cliente.getToken(codigo);

            // Comprobamos que Google entregue un token de identidad.
            if (!tokens.id_token) {
                throw new Error('Token de identidad no disponible');
            }

            // Verificamos la firma y audiencia del token.
            const ticket = await this.#cliente.verifyIdToken({
                idToken: tokens.id_token,
                audience: process.env.GOOGLE_CLIENT_ID
            });

            payload = ticket.getPayload();

        } catch (error) {

            throw new AppError(
                'No fue posible autenticar con Google',
                401
            );
        }

        // Comprobamos que Google entregue un correo verificado.
        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            payload.email_verified !== true
        ) {
            throw new AppError(
                'Google no proporcionó una identidad válida con correo verificado',
                400
            );
        }
        // Comprobamos que Google sea una fuente autorizada
        // del correo electrónico antes de vincular cuentas.
        const correo = payload.email.trim().toLowerCase();

        const correoGoogleConfiable =
            correo.endsWith('@gmail.com') ||
            (
                typeof payload.hd === 'string' &&
                payload.hd.length > 0
            );

        if (!correoGoogleConfiable) {
            throw new AppError(
                'El correo requiere una verificación adicional',
                403
            );
        }

        // Normalizamos la información del proveedor.
        return {
            proveedor: 'google',
            proveedorId: payload.sub,
            correo: payload.email.trim().toLowerCase(),
            nombre: payload.name || payload.email
        };
    }
}

// Exportamos la estrategia.
module.exports = GoogleStrategy;