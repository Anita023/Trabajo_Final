const { recolectar, idValido } = require('../validators/comunes');

class Telefono {
  static TIPOS = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
  #id; #usuarioId; #numero; #tipo; #activo;

  constructor({ id = null, usuarioId, numero, tipo, activo = true } = {}) {
    recolectar({
      usuarioId: () => { this.usuarioId = usuarioId; },
      numero: () => { this.numero = numero; },
      tipo: () => { this.tipo = tipo; },
      activo: () => { this.activo = activo; }
    });
    this.#id = id;
  }

  get id() { return this.#id; }

  get usuarioId() { return this.#usuarioId; }
  set usuarioId(v) { this.#usuarioId = idValido(v); }

  get numero() { return this.#numero; }
  set numero(v) {
    const n = typeof v === 'string' ? v.trim() : '';
    if (!/^\+?\d{7,15}$/.test(n))
      throw new Error('debe ser texto con entre 7 y 15 dígitos (admite + inicial)');
    this.#numero = n;
  }

  get tipo() { return this.#tipo; }
  set tipo(v) {
    if (!Telefono.TIPOS.includes(v))
      throw new Error(`debe ser uno de: ${Telefono.TIPOS.join(', ')}`);
    this.#tipo = v;
  }

  get activo() { return this.#activo; }
  set activo(v) {
    if (typeof v !== 'boolean') throw new Error('debe ser true o false');
    this.#activo = v;
  }

  static fromRow(r) {
    return new Telefono({
      id: r.id, usuarioId: r.usuarioId, numero: r.numero, tipo: r.tipo, activo: r.activo
    });
  }

  toJSON() {
    return {
      id: this.#id, usuarioId: this.#usuarioId, numero: this.#numero,
      tipo: this.#tipo, activo: this.#activo
    };
  }
}

module.exports = Telefono;