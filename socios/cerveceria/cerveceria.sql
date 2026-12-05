-- =====================================================================
--  CERVECERÍA PROVEEDORA · Socio comercial de AL FORNO
--  cerveceria.sql  →  Base de datos de la cervecería (aparte de al_forno)
--
--  Motor: MySQL 8.0 o superior
--  Lo usa: socios/cerveceria/app.py (Python + Flask, puerto 5005)
--
--  La cervecería artesanal le vende a AL FORNO la "Cerveza artesanal
--  costarricense" del menú (IPA o Pale Ale, según disponibilidad). Aquí
--  dice qué cervezas tiene disponibles esta semana. La cervecería y sus
--  cervezas son ficticias.
--  ⚠ Este script BORRA y vuelve a crear la base cerveceria_simulada.
-- =====================================================================

-- Los acentos y la ñ se guardan bien aunque el script se corra por consola.
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS cerveceria_simulada;
CREATE DATABASE cerveceria_simulada CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE cerveceria_simulada;

-- ---------------------------------------------------------------------
--  CERVEZA · catálogo de la cervecería
--    disponible: TRUE = la tiene esta semana para AL FORNO
-- ---------------------------------------------------------------------
CREATE TABLE cerveza (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(60)  NOT NULL,
  estilo       VARCHAR(40)  NOT NULL,
  descripcion  VARCHAR(150) NOT NULL,
  disponible   BOOLEAN      NOT NULL DEFAULT FALSE,

  PRIMARY KEY (id)
);

-- Datos (5 cervezas artesanales; 3 disponibles esta semana)
INSERT INTO cerveza (nombre, estilo, descripcion, disponible) VALUES
  ('Cadejo Cítrico',   'IPA',       'Aromática y amarga, con lúpulos cítricos.',           TRUE),
  ('Imperialita Mango', 'Pale Ale', 'Ligera y frutal, con mango de la zona.',              TRUE),
  ('Pilsencilla',      'Pale Ale',  'Dorada y equilibrada, fácil de tomar.',               TRUE),
  ('La Següita Roja',  'IPA',       'Rojiza, con notas de caramelo y final amargo.',       FALSE),
  ('Llorona de Cacao', 'Pale Ale',  'De temporada, con un toque de cacao costarricense.',  FALSE);
