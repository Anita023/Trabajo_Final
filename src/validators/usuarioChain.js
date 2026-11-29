const AppError = require('../errors/AppError');

class Handler {
  setNext(h) { this.next = h; return h; }
  handle(datos, errores) {
    this.validar(datos, errores);
    return this.next ? this.next.handle(datos, errores) : errores;
  }
  validar() {}
}

class Requeridos extends Handler {
  validar(d, e) {
    for (const c of ['nombre', 'apellido', 'fechaNacimiento', 'ciudad']) {
      if (d[c] === undefined || d[c] === null || String(d[c]).trim() === '')
        e.push({ campo: c, mensaje: 'es obligatorio' });
    }
  }
}

class Longitud extends Handler {
  validar(d, e) {
    for (const c of ['nombre', 'apellido', 'ciudad']) {
      if (typeof d[c] === 'string' && d[c].trim().length > 100)
        e.push({ campo: c, mensaje: 'no puede superar 100 caracteres' });
    }
  }
}

class FormatoFecha extends Handler {
  validar(d, e) {
    if (d.fechaNacimiento && !/^\d{4}-\d{2}-\d{2}$/.test(d.fechaNacimiento))
      e.push({ campo: 'fechaNacimiento', mensaje: 'debe tener formato AAAA-MM-DD' });
  }
}

function validarUsuario(datos) {
  const cadena = new Requeridos();
  cadena.setNext(new Longitud()).setNext(new FormatoFecha());
  const errores = cadena.handle(datos || {}, []);
  if (errores.length) throw new AppError(400, 'Datos inválidos', errores);
}

module.exports = { validarUsuario };