const { recolectar, textoRequerido } = require('../validators/comunes');

class RedSocial {
  #id; #nombre;

  constructor({ id = null, nombre } = {}) {
    recolectar({ nombre: () => { this.nombre = nombre; } });
    this.#id = id;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = textoRequerido(v, 60); }

  static fromRow(r) { return new RedSocial({ id: r.id, nombre: r.nombre }); }
  toJSON() { return { id: this.#id, nombre: this.#nombre }; }
}

module.exports = RedSocial;