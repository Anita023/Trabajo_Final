// Clase personalizada para controlar los errores de la API.
class AppError extends Error {

    // Atributos privados para aplicar encapsulamiento.
    #status;
    #detalles;

    constructor(mensaje, status = 500, detalles = []) {

        // Inicializamos la clase padre Error.
        super(mensaje);

        this.name = 'AppError';

        this.#status = status;
        this.#detalles = detalles;
    }

    // Getter para obtener el código de estado HTTP.
    get status() {
        return this.#status;
    }

    // Getter para obtener los detalles del error.
    get detalles() {
        return this.#detalles;
    }
}

// Exportamos la clase para utilizarla en otros archivos.
module.exports = AppError;