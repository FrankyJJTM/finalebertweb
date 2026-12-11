import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from sqlalchemy import create_engine, text

app = Flask(__name__, static_folder=".")
CORS(app)

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+mysqlconnector://franky:987654321@database-2.c7owtlv0v37t.us-east-1.rds.amazonaws.com:3306/final",
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

with engine.begin() as conn:
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS pedidos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            cliente VARCHAR(120) NOT NULL,
            telefono VARCHAR(30) NOT NULL,
            producto VARCHAR(150) NOT NULL,
            cantidad INT NOT NULL DEFAULT 1,
            total_estimado DECIMAL(10,2) NOT NULL,
            detalles TEXT,
            estado VARCHAR(30) DEFAULT 'Pendiente',
            fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """))

@app.route("/")
def inicio():
    return send_from_directory(".", "index.html")

@app.route("/app.js")
def script():
    return send_from_directory(".", "app.js")

@app.route("/api/pedidos", methods=["GET"])
def obtener_pedidos():
    with engine.connect() as conn:
        filas = conn.execute(text("SELECT * FROM pedidos ORDER BY fecha DESC")).mappings().all()
        pedidos = []
        for f in filas:
            item = dict(f)
            item["totalEstimado"] = float(item["total_estimado"])
            item["fecha"] = str(item["fecha"])
            pedidos.append(item)
        return jsonify(pedidos)

@app.route("/api/pedidos", methods=["POST"])
def crear_pedido():
    datos = request.json or {}
    with engine.begin() as conn:
        conn.execute(text("""
            INSERT INTO pedidos (cliente, telefono, producto, cantidad, total_estimado, detalles)
            VALUES (:cliente, :telefono, :producto, :cantidad, :total, :detalles)
        """), {
            "cliente": datos["cliente"],
            "telefono": datos["telefono"],
            "producto": datos["producto"],
            "cantidad": datos["cantidad"],
            "total": datos["totalEstimado"],
            "detalles": datos["detalles"],
        })
    return jsonify({"ok": True}), 201

@app.route("/api/pedidos/<int:pedido_id>", methods=["PUT"])
def actualizar_pedido(pedido_id):
    datos = request.json or {}
    with engine.begin() as conn:
        conn.execute(
            text("UPDATE pedidos SET estado = :estado WHERE id = :id"),
            {"estado": datos["estado"], "id": pedido_id},
        )
    return jsonify({"ok": True})

@app.route("/api/pedidos/<int:pedido_id>", methods=["DELETE"])
def eliminar_pedido(pedido_id):
    with engine.begin() as conn:
        conn.execute(text("DELETE FROM pedidos WHERE id = :id"), {"id": pedido_id})
    return jsonify({"ok": True})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)