// Importamos la clase personalizada de errores.
const AppError = require('../errors/AppError');

// Modelo que representa una cuenta de autenticación.
class Cuenta {

    // Atributos privados.
    #id;
    #correo;
    #nombre;
    #passwordHash;
    #verificada;

    constructor({
        id = null,
        correo,
        nombre,
        passwordHash = null,
        verificada = false
    }) {
        this.#id = id;
        this.correo = correo;
        this.nombre = nombre;
        this.#passwordHash = passwordHash;
        this.#verificada = verificada;
    }

    // Getters.
    get id() {
        return this.#id;
    }

    get correo() {
        return this.#correo;
    }

    get nombre() {
        return this.#nombre;
    }

    get passwordHash() {
        return this.#passwordHash;
    }

    get verificada() {
        return this.#verificada;
    }

    // Setter para validar el correo electrónico.
    set correo(valor) {
        if (
            typeof valor !== 'string' ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim())
        ) {
            throw new AppError('Correo electrónico inválido', 400);
        }

        this.#correo = valor.trim().toLowerCase();
    }

    // Setter para validar el nombre.
    set nombre(valor) {
        if (typeof valor !== 'string' || !valor.trim()) {
            throw new AppError('El nombre es obligatorio', 400);
        }

        this.#nombre = valor.trim();
    }

    // Convierte un registro de PostgreSQL en una instancia.
    static fromRow(row) {
        return new Cuenta({
            id: row.id,
            correo: row.correo,
            nombre: row.nombre,
            passwordHash: row.password_hash,
            verificada: row.verificada
        });
    }

    // Devuelve únicamente información pública.
    toJSON() {
        return {
            id: this.#id,
            correo: this.#correo,
            nombre: this.#nombre,
            verificada: this.#verificada
        };
    }
}

module.exports = Cuenta;