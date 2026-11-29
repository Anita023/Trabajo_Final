const AppError = require('../errors/AppError');

function enteroPositivo(valor, campo = 'id') {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0)
    throw new AppError(400, 'Datos inválidos', [{ campo, mensaje: 'debe ser un entero positivo' }]);
  return n;
}

// Ejecuta todas las asignaciones y junta los errores en un solo 400
function recolectar(asignaciones) {
  const errores = [];
  for (const [campo, fn] of Object.entries(asignaciones)) {
    try { fn(); } catch (e) { errores.push({ campo, mensaje: e.message }); }
  }
  if (errores.length) throw new AppError(400, 'Datos inválidos', errores);
}

function textoRequerido(v, max) {
  if (typeof v !== 'string' || v.trim() === '') throw new Error('es obligatorio');
  if (v.trim().length > max) throw new Error(`no puede superar ${max} caracteres`);
  return v.trim();
}

function idValido(v) {
  const n = Number(v);
  if (v === null || v === undefined || v === '' || !Number.isInteger(n) || n <= 0)
    throw new Error('debe ser un entero positivo');
  return n;
}

function urlWeb(v, max = 255) {
  if (typeof v !== 'string' || v.trim() === '') throw new Error('es obligatorio');
  const u = v.trim();
  if (!/^https?:\/\/\S+$/i.test(u)) throw new Error('debe empezar por http:// o https://');
  if (u.length > max) throw new Error(`no puede superar ${max} caracteres`);
  return u;
}

module.exports = { enteroPositivo, recolectar, textoRequerido, idValido, urlWeb };