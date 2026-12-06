# =====================================================================
# SOCIO COMERCIAL · OPINA CR (encuestas de satisfacción)
#                                              Python + Flask · puerto 5006
#
# Simula una empresa independiente que mide la satisfacción de los
# clientes de restaurantes. AL FORNO la contrata: cuando un cliente
# califica su pedido en la app, la API de AL FORNO le manda la
# calificación y Opina CR la guarda en SU PROPIA base (encuestas_simulada).
# Como las opiniones las guarda un tercero, el restaurante no las puede
# alterar. A cambio, Opina CR le devuelve el resumen (promedio y cantidad),
# que AL FORNO muestra en Inicio.
# Solo lo llama la API de AL FORNO (Node).
#
# Métodos:
#   POST /encuestas              { pedido_id, calificacion (1 a 5), comentario? }
#        201 { la encuesta }     · 400 { mensaje } datos inválidos
#                                · 409 { mensaje } ese pedido ya fue calificado
#   GET  /encuestas/<pedido_id>  la encuesta de ese pedido · 404 si no tiene
#   GET  /resumen                { promedio, cantidad } de todas las opiniones
#   GET  /                       Opina CR está activo (para revisar que corre)
#
# Cómo arrancarlo (en socios/encuestas/):
#   pip install -r requirements.txt   (solo la primera vez)
#   python app.py
# =====================================================================
import os
import ssl

import pymysql
from dotenv import load_dotenv
from flask import Flask, jsonify, request

load_dotenv()  # lee socios/encuestas/.env (usuario y contraseña de MySQL)
app = Flask(__name__)
app.json.ensure_ascii = False  # tildes tal cual en el JSON

MAXIMO_COMENTARIO = 200


def conectar():
    return pymysql.connect(
        host=os.getenv('DB_HOST', 'localhost'),
        port=int(os.getenv('DB_PORT', '3306')),
        user=os.getenv('DB_USER', 'root'),
        password=os.getenv('DB_PASSWORD', ''),
        database='encuestas_simulada',
        cursorclass=pymysql.cursors.DictCursor,
        # Azure exige conexión cifrada: con DB_SSL=true en el .env se usa SSL y se
        # verifica el certificado y el nombre del servidor con los certificados
        # del sistema. Con MySQL local no hace falta.
        ssl=ssl.create_default_context() if os.getenv('DB_SSL') == 'true' else None,
    )


def buscar_encuesta(cursor, pedido_id):
    cursor.execute(
        'SELECT pedido_id, calificacion, comentario, fecha FROM encuesta WHERE pedido_id = %s',
        (pedido_id,),
    )
    encuesta = cursor.fetchone()
    if encuesta:
        encuesta['fecha'] = encuesta['fecha'].strftime('%Y-%m-%d %H:%M:%S')
    return encuesta


@app.get('/')
def estado():
    return jsonify(servicio='Opina CR · encuestas de satisfacción', estado='activo')


@app.post('/encuestas')
def registrar_encuesta():
    datos = request.get_json(silent=True) or {}
    pedido_id = datos.get('pedido_id')
    calificacion = datos.get('calificacion')
    comentario = (datos.get('comentario') or '').strip() or None

    # isinstance(..., bool): en Python True también es int, y no se acepta
    if not isinstance(pedido_id, int) or isinstance(pedido_id, bool) or pedido_id < 1:
        return jsonify(mensaje='El número de pedido no es válido'), 400
    if not isinstance(calificacion, int) or isinstance(calificacion, bool) or not 1 <= calificacion <= 5:
        return jsonify(mensaje='La calificación debe ser de 1 a 5'), 400
    if comentario and len(comentario) > MAXIMO_COMENTARIO:
        return jsonify(mensaje=f'El comentario puede tener máximo {MAXIMO_COMENTARIO} caracteres'), 400

    conexion = conectar()
    try:
        with conexion.cursor() as cursor:
            # Cada pedido se califica UNA sola vez (pedido_id es UNIQUE en la base)
            if buscar_encuesta(cursor, pedido_id):
                return jsonify(mensaje='Ya calificaste este pedido'), 409
            cursor.execute(
                "INSERT INTO encuesta (canal, pedido_id, calificacion, comentario) VALUES ('App', %s, %s, %s)",
                (pedido_id, calificacion, comentario),
            )
            conexion.commit()
            return jsonify(buscar_encuesta(cursor, pedido_id)), 201
    except pymysql.err.IntegrityError:
        # Dos envíos al mismo tiempo: el UNIQUE de la base deja pasar solo uno
        return jsonify(mensaje='Ya calificaste este pedido'), 409
    finally:
        conexion.close()


@app.get('/encuestas/<int:pedido_id>')
def obtener_encuesta(pedido_id):
    conexion = conectar()
    try:
        with conexion.cursor() as cursor:
            encuesta = buscar_encuesta(cursor, pedido_id)
        if not encuesta:
            return jsonify(mensaje='Ese pedido no tiene encuesta'), 404
        return jsonify(encuesta)
    finally:
        conexion.close()


@app.get('/resumen')
def resumen():
    conexion = conectar()
    try:
        with conexion.cursor() as cursor:
            cursor.execute('SELECT AVG(calificacion) AS promedio, COUNT(*) AS cantidad FROM encuesta')
            fila = cursor.fetchone()
        # AVG devuelve un Decimal (o NULL si no hay encuestas): se pasa a número con 1 decimal
        promedio = round(float(fila['promedio']), 1) if fila['promedio'] is not None else None
        return jsonify(promedio=promedio, cantidad=fila['cantidad'])
    finally:
        conexion.close()


if __name__ == '__main__':
    app.run(port=int(os.getenv('PUERTO', '5006')))
