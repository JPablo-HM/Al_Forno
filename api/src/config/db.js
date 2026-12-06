// Conexión a MySQL con un "pool" (varias conexiones reutilizables).
// Los datos salen del archivo .env.
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Si las 10 conexiones están ocupadas, la petición espera su turno en
  // lugar de fallar.
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,     // Fechas como texto ("2026-10-06 18:30:00"), sin conversiones
  timezone: '-06:00',    // Hora de Costa Rica (UTC-6, sin horario de verano)
  // Azure exige conexión cifrada. Con DB_SSL=true en el .env se usa SSL y
  // se verifica el certificado del servidor. Con MySQL local no hace falta.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true, verifyIdentity: true } : undefined,
});

// Cada conexión nueva trabaja en hora de Costa Rica. Así NOW() y las fechas
// automáticas (DEFAULT CURRENT_TIMESTAMP: pedido.fecha, auditoria.fecha...)
// no quedan en UTC.
pool.on('connection', (conexion) => {
  conexion.query("SET time_zone = '-06:00'");
});

// Los repositorios importan este pool para ejecutar los procedimientos.
module.exports = pool;
