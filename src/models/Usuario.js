const { recolectar } = require('../validators/comunes');

class Usuario {
  #id;
  #nombre;
  #apellido;
  #fechaNacimiento;
  #ciudad;

  constructor({
    id = null,
    nombre,
    apellido,
    fechaNacimiento,
    ciudad
  } = {}) {

    recolectar({
      nombre: () => {
        this.nombre = nombre;
      },
      apellido: () => {
        this.apellido = apellido;
      },
      fechaNacimiento: () => {
        this.fechaNacimiento = fechaNacimiento;
      },
      ciudad: () => {
        this.ciudad = ciudad;
      }
    });

    this.#id = id;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(v) {
    this.#nombre = Usuario.validarTexto(v);
  }

  get apellido() {
    return this.#apellido;
  }

  set apellido(v) {
    this.#apellido = Usuario.validarTexto(v);
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(v) {
    this.#ciudad = Usuario.validarTexto(v);
  }

  static validarTexto(v) {
    if (typeof v !== 'string' || !v.trim()) {
      throw new Error('Campo obligatorio');
    }

    return v.trim();
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(v) {
    if (typeof v !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      throw new Error('Formato de fecha inválido');
    }

    const fecha = new Date(v + 'T00:00:00Z');

    if (
      Number.isNaN(fecha.getTime()) ||
      fecha.toISOString().slice(0, 10) !== v ||
      fecha > new Date()
    ) {
      throw new Error('Fecha de nacimiento inválida');
    }

    this.#fechaNacimiento = v;
  }

  get edad() {
    const hoy = new Date();
    const [anio, mes, dia] =
      this.#fechaNacimiento.split('-').map(Number);

    let edad = hoy.getFullYear() - anio;

    if (
      hoy.getMonth() + 1 < mes ||
      (hoy.getMonth() + 1 === mes &&
        hoy.getDate() < dia)
    ) {
      edad--;
    }

    return edad;
  }

  static fromRow(r) {
    return new Usuario({
      id: r.id,
      nombre: r.nombre,
      apellido: r.apellido,
      fechaNacimiento: r.fecha_nacimiento,
      ciudad: r.ciudad
    });
  }

  toJSON() {
    return {
      id: this.#id,
      nombre: this.#nombre,
      apellido: this.#apellido,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad
    };
  }
}

module.exports = Usuario;