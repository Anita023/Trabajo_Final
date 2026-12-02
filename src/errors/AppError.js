// Clase personalizada para manejar los errores de la aplicación.
class AppError extends Error {

    constructor(message, status = 400, detalles = []) {
        super(message);

        this.name = 'AppError';
        this.status = status;
        this.detalles = detalles;
    }
}

// Exportamos la clase para reutilizarla.
module.exports = AppError;