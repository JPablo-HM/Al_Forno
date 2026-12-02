// Servicios del módulo Información (pantalla Inicio).
// Cada función llama a pedir() de api.js con su ruta de la API.
import { pedir } from './api';

// HU-04 · Horario → GET /api/horario
// Devuelve [{ id, dia, horas }] (los 7 días)
export const obtenerHorario = () => pedir('/horario');

// HU-05 · Ubicación y contacto → GET /api/restaurante
// Devuelve { nombre, direccion, senas, telefono }
export const obtenerRestaurante = () => pedir('/restaurante');

// HU-06 · Promociones → GET /api/promociones
// Devuelve [{ id, titulo, descripcion }] (puede venir vacía)
export const listarPromociones = () => pedir('/promociones');

// Novedades de la cervecería proveedora (socio comercial) → GET /api/novedades
// Devuelve [{ id, nombre, estilo, descripcion }]
export const listarNovedades = () => pedir('/novedades');

// Opiniones de los clientes, medidas por el socio Opina CR → GET /api/opiniones
// Devuelve { promedio, cantidad } (promedio es null si aún no hay opiniones)
export const obtenerOpiniones = () => pedir('/opiniones');
