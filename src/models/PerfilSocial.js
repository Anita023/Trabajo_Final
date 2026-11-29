const { recolectar, idValido, urlWeb } = require('../validators/comunes');

class PerfilSocial {
  #redSocialId; #usuarioId; #urlPerfil; #red;

  constructor({ redSocialId, usuarioId, urlPerfil, red = null } = {}) {
    recolectar({
      redSocialId: () => { this.redSocialId = redSocialId; },
      usuarioId: () => { this.usuarioId = usuarioId; },
      urlPerfil: () => { this.urlPerfil = urlPerfil; }
    });
    this.#red = red; // solo lectura: nombre de la red, viene de la consulta
  }

  get redSocialId() { return this.#redSocialId; }
  set redSocialId(v) { this.#redSocialId = idValido(v); }

  get usuarioId() { return this.#usuarioId; }
  set usuarioId(v) { this.#usuarioId = idValido(v); }

  get urlPerfil() { return this.#urlPerfil; }
  set urlPerfil(v) { this.#urlPerfil = urlWeb(v, 255); }

  static fromRow(r) {
    return new PerfilSocial({
      redSocialId: r.redSocialId, usuarioId: r.usuarioId,
      urlPerfil: r.urlPerfil, red: r.red
    });
  }

  toJSON() {
    const o = { redSocialId: this.#redSocialId };
    if (this.#red) o.red = this.#red;
    o.usuarioId = this.#usuarioId;
    o.urlPerfil = this.#urlPerfil;
    return o;
  }
}

module.exports = PerfilSocial;