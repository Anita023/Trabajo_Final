class AppError extends Error {
  constructor(status, mensaje, detalles = []) {
    super(mensaje);
    this.name = 'AppError';
    this.status = status;
    this.detalles = detalles;
  }
}

module.exports = AppError;