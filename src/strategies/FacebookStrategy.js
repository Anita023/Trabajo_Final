
const AppError = require('../errors/AppError');
const { callbackAutorizado } = require('../utils/retornoOAuth');

// Estrategia de autenticación mediante Facebook OAuth.
class FacebookStrategy {

    // Atributos privados.
    #clienteId;
    #clienteSecret;
    #callbackUrl;
    #version;

    constructor() {

        this.#clienteId = process.env.FACEBOOK_CLIENT_ID;
        this.#clienteSecret = process.env.FACEBOOK_CLIENT_SECRET;
        this.#callbackUrl = process.env.FACEBOOK_CALLBACK_URL;
        this.#version = process.env.FACEBOOK_GRAPH_VERSION;

        // Validamos la configuración del proveedor.
        if (
            !this.#clienteId ||
            !this.#clienteSecret ||
            !this.#callbackUrl ||
            !this.#version ||
            !callbackAutorizado('facebook', this.#callbackUrl)
        ) {
            throw new AppError(
                'Configuración de Facebook incompleta o callback no autorizado',
                500
            );
        }
    }

    // Genera la URL de autorización.
    generarUrl(state) {

        const url = new URL(
            `https://www.facebook.com/${this.#version}/dialog/oauth`
        );

        url.searchParams.set('client_id', this.#clienteId);
        url.searchParams.set('redirect_uri', this.#callbackUrl);
        url.searchParams.set('state', state);
        url.searchParams.set('response_type', 'code');
        url.searchParams.set('scope', 'email,public_profile');

        return url.toString();
    }

    // Intercambia el código y obtiene el perfil del usuario.
    async obtenerPerfil(codigo) {

        if (!codigo) {
            throw new AppError(
                'Código de autorización requerido',
                400
            );
        }

        let perfil;

        try {

            // Intercambiamos el código por un token de acceso.
            const urlToken = new URL(
                `https://graph.facebook.com/${this.#version}/oauth/access_token`
            );

            urlToken.searchParams.set(
                'client_id',
                this.#clienteId
            );

            urlToken.searchParams.set(
                'client_secret',
                this.#clienteSecret
            );

            urlToken.searchParams.set(
                'redirect_uri',
                this.#callbackUrl
            );

            urlToken.searchParams.set('code', codigo);

            const respuestaToken = await fetch(urlToken, {
                signal: AbortSignal.timeout(15000)
            });

            const datosToken = await respuestaToken.json();

            if (
                !respuestaToken.ok ||
                !datosToken.access_token
            ) {
                throw new Error('Token no disponible');
            }

            // Verificamos que el token pertenezca a nuestra app.
            const urlValidacion = new URL(
                `https://graph.facebook.com/${this.#version}/debug_token`
            );

            urlValidacion.searchParams.set(
                'input_token',
                datosToken.access_token
            );

            const respuestaValidacion = await fetch(
                urlValidacion,
                {
                    headers: {
                        Authorization:
                            `Bearer ${this.#clienteId}|${this.#clienteSecret}`
                    },
                    signal: AbortSignal.timeout(15000)
                }
            );

            const validacion = await respuestaValidacion.json();

            if (
                !respuestaValidacion.ok ||
                validacion.data?.is_valid !== true ||
                String(validacion.data.app_id) !== this.#clienteId ||
                !validacion.data.user_id
            ) {
                throw new Error('Token inválido');
            }

            // Solicitamos únicamente los datos necesarios.
            const urlPerfil = new URL(
                `https://graph.facebook.com/${this.#version}/me`
            );

            urlPerfil.searchParams.set(
                'fields',
                'id,name,email'
            );

            const respuestaPerfil = await fetch(urlPerfil, {
                headers: {
                    Authorization:
                        `Bearer ${datosToken.access_token}`
                },
                signal: AbortSignal.timeout(15000)
            });

            perfil = await respuestaPerfil.json();

            if (
                !respuestaPerfil.ok ||
                String(perfil.id) !==
                    String(validacion.data.user_id)
            ) {
                throw new Error('Perfil inválido');
            }

        } catch (error) {

            throw new AppError(
                'No fue posible autenticar con Facebook',
                401
            );
        }

        // Comprobamos que Facebook entregue un correo.
        if (!perfil.id || !perfil.email) {
            throw new AppError(
                'Facebook no proporcionó un correo electrónico',
                400
            );
        }

        // Normalizamos la información del proveedor.
        return {
            proveedor: 'facebook',
            proveedorId: String(perfil.id),
            correo: perfil.email.trim().toLowerCase(),
            nombre: perfil.name || perfil.email,

            // Requiere verificación adicional antes de vincular.
            correoVerificado: false
        };
    }
}

// Exportamos la estrategia.
module.exports = FacebookStrategy;
