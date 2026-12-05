-- =====================================================================
--  OPINA CR · Socio comercial de AL FORNO (encuestas de satisfacción)
--  encuestas.sql  →  Base de datos de Opina CR (aparte de al_forno)
--
--  Motor: MySQL 8.0 o superior
--  Lo usa: socios/encuestas/app.py (Python + Flask, puerto 5006)
--
--  Opina CR es una empresa independiente (ficticia) que AL FORNO contrata
--  para medir la satisfacción de sus clientes. Guarda las calificaciones
--  en su propia base para que el restaurante no las pueda alterar.
--  ⚠ Este script BORRA y vuelve a crear la base encuestas_simulada.
--
--  Para la defensa (en MySQL Workbench), después de calificar un pedido:
--    SELECT * FROM encuestas_simulada.encuesta ORDER BY id DESC;
-- =====================================================================

-- Los acentos y la ñ se guardan bien aunque el script se corra por consola.
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS encuestas_simulada;
CREATE DATABASE encuestas_simulada CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE encuestas_simulada;

-- ---------------------------------------------------------------------
--  ENCUESTA · una calificación de un cliente de AL FORNO
--    canal:     'App'   = la hizo el cliente desde la app (trae pedido_id)
--               'Local' = encuesta en papel en el restaurante (sin pedido)
--    pedido_id: número del pedido en AL FORNO. UNIQUE: un pedido se
--               califica una sola vez (MySQL permite varios NULL).
-- ---------------------------------------------------------------------
CREATE TABLE encuesta (
  id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  canal         ENUM('App', 'Local') NOT NULL,
  pedido_id     INT UNSIGNED     NULL,
  calificacion  TINYINT UNSIGNED NOT NULL,      -- de 1 a 5 (lo valida app.py)
  comentario    VARCHAR(200)     NULL,
  fecha         DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE (pedido_id)
);

-- Datos: encuestas que Opina CR ya había hecho en el local, antes de la app
-- (sin pedido). Así el resumen tiene datos desde el inicio.
INSERT INTO encuesta (canal, calificacion, comentario, fecha) VALUES
  ('Local', 5, 'La Margherita es la mejor de Cartago.',        '2026-10-03 19:20:00'),
  ('Local', 4, 'Muy rica, pero tardó un poco.',                 '2026-10-04 20:05:00'),
  ('Local', 5, NULL,                                            '2026-10-10 18:45:00'),
  ('Local', 5, 'Excelente atención.',                           '2026-10-11 21:10:00'),
  ('Local', 4, 'Buena cerveza artesanal.',                      '2026-10-17 19:30:00'),
  ('Local', 3, 'El local estaba muy lleno.',                    '2026-10-18 20:40:00'),
  ('Local', 5, 'La masa es increíble.',                         '2026-10-24 19:00:00'),
  ('Local', 4, NULL,                                            '2026-10-25 18:15:00');
