// CAPA LÓGICA DE NEGOCIO (servicio) del módulo Información (HU-04, 05, 06).
// Decide qué datos salen hacia la app y en qué formato.
const informacionRepositorio = require('./informacion.repositorio');
const socios = require('../../utils/socios');
const { RESTAURANTE, HORARIO } = require('../../config/restaurante');

// HU-04 · Horario de la semana (quemado en config/restaurante.js, ya escrito
// como se muestra). Solo se muestra la tabla de los 7 días; no se calcula
// si está abierto. Devuelve [{ id, dia, horas }].
function obtenerHorario() {
  return HORARIO;
}

// HU-05 · Ubicación y contacto. Quemado en config/restaurante.js.
function obtenerRestaurante() {
  return RESTAURANTE;
}

// HU-06 · Promociones activas. Los días y las fechas vienen escritos en la
// descripción. Si no hay, devuelve [] y la app muestra
// "No hay promociones por el momento".
async function listarPromociones() {
  return informacionRepositorio.listarPromocionesActivas();
}

// Novedades de la cervecería artesanal (socio comercial, socios/cerveceria):
// las cervezas que tiene disponibles esta semana para la "Cerveza artesanal
// costarricense" del menú.
// Devuelve [{ id, nombre, estilo, descripcion }].
async function listarNovedades() {
  return socios.listarNovedades();
}

// Resumen de opiniones de los clientes, medido por el socio Opina CR
// (empresa independiente de encuestas, socios/encuestas).
// Devuelve { promedio, cantidad }; promedio es null si aún no hay opiniones.
async function obtenerOpiniones() {
  return socios.obtenerResumenOpiniones();
}

module.exports = { obtenerHorario, obtenerRestaurante, listarPromociones, listarNovedades, obtenerOpiniones };
