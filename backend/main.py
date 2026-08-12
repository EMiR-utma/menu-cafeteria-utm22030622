from fastapi import FastAPI, File, UploadFile, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from deepface import DeepFace
import psycopg2
import os
import shutil
from PIL import Image
import traceback
from pydantic import BaseModel
from typing import List, Optional

app = FastAPI(title="API Cafetería 9A")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "fotos_referencia"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def get_db_connection():
    try:
        conn = psycopg2.connect("postgresql://postgres:demara04@localhost:5432/cafeteria_db")
        return conn
    except Exception as e:
        print(f"Error conectando a la BD: {e}")
        return None

# --- MODELOS PYDANTIC ---

class CategoriaCreate(BaseModel):
    nombre: str
    estado_activo: Optional[bool] = True

class CategoriaUpdate(BaseModel):
    nombre: Optional[str] = None
    estado_activo: Optional[bool] = None

class ProductoCreate(BaseModel):
    categoria_id: int
    nombre: str
    precio: float
    descripcion: Optional[str] = None
    estado_activo: Optional[bool] = True

class ProductoUpdate(BaseModel):
    categoria_id: Optional[int] = None
    nombre: Optional[str] = None
    precio: Optional[float] = None
    descripcion: Optional[str] = None
    estado_activo: Optional[bool] = None

class DetalleItem(BaseModel):
    producto_id: int
    cantidad: int

class OrdenCreate(BaseModel):
    usuario_id: int
    detalles: List[DetalleItem]

class EstadoUpdate(BaseModel):
    estado: Optional[str] = None
    nuevo_estado: Optional[str] = None


# --- ENDPOINTS DE BIOMETRÍA E IDENTIFICACIÓN ---

@app.post("/registro_usuario/")
async def registrar_usuario(
    nombre_completo: str = Form(...),
    file: UploadFile = File(...)
):
    file_path = f"{UPLOAD_DIR}/{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    
    try:
        cursor = conn.cursor()
        query = "INSERT INTO usuarios (nombre_completo, rol, ruta_rostro) VALUES (%s, %s, %s) RETURNING id"
        cursor.execute(query, (nombre_completo, 'cliente', file_path))
        
        resultado = cursor.fetchone()
        if not resultado:
            raise HTTPException(status_code=500, detail="No se pudo obtener el ID del usuario")
        nuevo_id = resultado[0]
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": "Usuario registrado con éxito", "id": nuevo_id, "ruta": file_path}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/login_biometrico/")
async def login_biometrico(file: UploadFile = File(...)):
    print(f"--- NUEVO INTENTO DE LOGIN ---")
    print(f"Archivo recibido: {file.filename} | Content-Type: {file.content_type}")

    temp_path = f"temp_{file.filename}"
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        file_size = os.path.getsize(temp_path)
        print(f"Tamaño del archivo temporal en disco: {file_size} bytes")
        
        if file_size == 0:
            if os.path.exists(temp_path):
                os.remove(temp_path)
            raise HTTPException(status_code=400, detail="El archivo de imagen llegó vacío desde la app.")

        try:
            img_pil = Image.open(temp_path).convert("RGB")
            img_pil.save(temp_path, "JPEG")
            print("Imagen normalizada correctamente con PIL.")
        except Exception as img_err:
            print(f"Error al normalizar la imagen: {img_err}")
            raise HTTPException(status_code=400, detail="El formato de la imagen no es válido.")

    except Exception as e:
        print(f"Error al guardar archivo temporal: {e}")
        raise HTTPException(status_code=500, detail="Error al procesar la imagen enviada")

    conn = get_db_connection()
    if not conn:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail="Error de conexión a la base de datos")

    cursor = conn.cursor()
    cursor.execute("SELECT id, nombre_completo, ruta_rostro, rol FROM usuarios")
    usuarios = cursor.fetchall()
    
    usuario_autenticado = None

    for user in usuarios:
        user_id, nombre, ruta_rostro, rol = user
        try:
            abs_temp_path = os.path.abspath(temp_path).replace("\\", "/")
            abs_ruta_rostro = os.path.abspath(ruta_rostro).replace("\\", "/")

            resultado = DeepFace.verify(
                img1_path=abs_temp_path, 
                img2_path=abs_ruta_rostro, 
                model_name="VGG-Face",
                detector_backend="mtcnn",
                enforce_detection=False 
            )
            
            print(f"DEBUG - Usuario: {nombre} | Resultado: {resultado}")
            
            if resultado["verified"]:
                usuario_autenticado = {"id": user_id, "nombre": nombre, "rol": rol}
                break
        except Exception as e:
            print(f"ERROR REAL EN DEEPFACE para {nombre}:")
            traceback.print_exc()
            continue 

    if os.path.exists(temp_path):
        os.remove(temp_path)
    
    cursor.close()
    conn.close()

    if usuario_autenticado:
        return {"mensaje": f"Bienvenido {usuario_autenticado['nombre']}", "usuario": usuario_autenticado}
    else:
        raise HTTPException(status_code=401, detail="Rostro no reconocido. Intenta de nuevo.")


# --- ENDPOINTS DE CATEGORÍAS ---

@app.get("/categorias/")
def listar_categorias():
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, nombre, estado_activo FROM categorias ORDER BY id ASC")
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        
        categorias = [
            {"id": row[0], "nombre": row[1], "estado_activo": row[2]}
            for row in rows
        ]
        return categorias
    except Exception as e:
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/categorias/", status_code=201)
def crear_categoria(categoria: CategoriaCreate):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO categorias (nombre, estado_activo) VALUES (%s, %s) RETURNING id",
            (categoria.nombre, categoria.estado_activo)
        )
        resultado = cursor.fetchone()
        if not resultado:
            raise HTTPException(status_code=500, detail="No se pudo registrar la categoría")
        
        nuevo_id = resultado[0]
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": "Categoría creada con éxito", "id": nuevo_id}
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/categorias/{categoria_id}")
def actualizar_categoria(categoria_id: int, categoria: CategoriaUpdate):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE categorias SET nombre = COALESCE(%s, nombre), estado_activo = COALESCE(%s, estado_activo) WHERE id = %s",
            (categoria.nombre, categoria.estado_activo, categoria_id)
        )
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": f"Categoría #{categoria_id} actualizada con éxito"}
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))


# --- ENDPOINTS DE PRODUCTOS ---

@app.get("/productos/")
def listar_productos():
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, categoria_id, nombre, precio, descripcion, estado_activo FROM productos ORDER BY id ASC")
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        
        productos = [
            {
                "id": row[0], 
                "categoria_id": row[1], 
                "nombre": row[2], 
                "precio": float(row[3]), 
                "descripcion": row[4],
                "estado_activo": row[5]
            }
            for row in rows
        ]
        return productos
    except Exception as e:
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/productos/", status_code=201)
def crear_producto(producto: ProductoCreate):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO productos (categoria_id, nombre, precio, descripcion, estado_activo) VALUES (%s, %s, %s, %s, %s) RETURNING id",
            (producto.categoria_id, producto.nombre, producto.precio, producto.descripcion, producto.estado_activo)
        )
        resultado = cursor.fetchone()
        if not resultado:
            raise HTTPException(status_code=500, detail="No se pudo registrar el producto")
        nuevo_id = resultado[0]
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": "Producto creado con éxito", "id": nuevo_id}
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/productos/{producto_id}")
def actualizar_producto(producto_id: int, producto: ProductoUpdate):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE productos SET categoria_id = COALESCE(%s, categoria_id), nombre = COALESCE(%s, nombre), precio = COALESCE(%s, precio), descripcion = COALESCE(%s, descripcion), estado_activo = COALESCE(%s, estado_activo) WHERE id = %s",
            (producto.categoria_id, producto.nombre, producto.precio, producto.descripcion, producto.estado_activo, producto_id)
        )
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": f"Producto #{producto_id} actualizado con éxito"}
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/productos/{producto_id}")
def eliminar_producto(producto_id: int):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM productos WHERE id = %s", (producto_id,))
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": f"Producto #{producto_id} eliminado con éxito"}
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))


# --- ENDPOINTS DE ÓRDENES ---

@app.post("/ordenes/", status_code=201)
def crear_orden(orden: OrdenCreate):
    if not orden.detalles:
        raise HTTPException(status_code=400, detail="La orden no contiene productos.")
    
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    
    try:
        cursor = conn.cursor()
        total_calculado = 0.0
        detalles_validos = []

        for item in orden.detalles:
            cursor.execute("SELECT precio FROM productos WHERE id = %s", (item.producto_id,))
            prod = cursor.fetchone()
            if not prod:
                raise HTTPException(status_code=404, detail=f"Producto con ID {item.producto_id} no encontrado.")
            
            precio_unitario = float(prod[0])
            subtotal = precio_unitario * item.cantidad
            total_calculado += subtotal
            detalles_validos.append({
                "producto_id": item.producto_id,
                "cantidad": item.cantidad,
                "precio_unitario": precio_unitario
            })

        cursor.execute(
            "INSERT INTO ordenes (usuario_id, total_pagar, estado_orden) VALUES (%s, %s, %s) RETURNING id",
            (orden.usuario_id, total_calculado, 'pendiente')
        )
        resultado_orden = cursor.fetchone()
        if not resultado_orden:
            raise HTTPException(status_code=500, detail="No se pudo registrar la orden")
        
        orden_id = resultado_orden[0]

        for det in detalles_validos:
            cursor.execute(
                "INSERT INTO detalles_orden (orden_id, producto_id, cantidad, precio_unitario) VALUES (%s, %s, %s, %s)",
                (orden_id, det["producto_id"], det["cantidad"], det["precio_unitario"])
            )

        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": "Orden creada con éxito", "orden_id": orden_id, "total": total_calculado}
    
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ordenes/")
def listar_todas_ordenes():
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT o.id, o.usuario_id, u.nombre_completo, o.total_pagar, o.estado_orden, o.fecha_creacion 
            FROM ordenes o
            JOIN usuarios u ON o.usuario_id = u.id
            ORDER BY o.id DESC
        """)
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        
        ordenes = [
            {
                "id": row[0], 
                "usuario_id": row[1], 
                "usuario_nombre": row[2], 
                "total": float(row[3]), 
                "estado": row[4],
                "fecha": str(row[5])
            }
            for row in rows
        ]
        return ordenes
    except Exception as e:
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ordenes/usuario/{usuario_id}")
def listar_ordenes_usuario(usuario_id: int):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, usuario_id, total_pagar, estado_orden, fecha_creacion FROM ordenes WHERE usuario_id = %s ORDER BY id DESC", (usuario_id,))
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        
        ordenes = [
            {
                "id": row[0], 
                "usuario_id": row[1], 
                "total": float(row[2]), 
                "estado": row[3],
                "fecha": str(row[4])
            }
            for row in rows
        ]
        return ordenes
    except Exception as e:
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ordenes/{orden_id}")
def obtener_detalle_orden(orden_id: int):
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT o.id, o.usuario_id, u.nombre_completo, o.total_pagar, o.estado_orden, o.fecha_creacion 
            FROM ordenes o
            JOIN usuarios u ON o.usuario_id = u.id
            WHERE o.id = %s
        """, (orden_id,))
        orden_row = cursor.fetchone()
        
        if not orden_row:
            cursor.close()
            conn.close()
            raise HTTPException(status_code=404, detail="Orden no encontrada")
        
        cursor.execute("""
            SELECT d.producto_id, p.nombre, d.cantidad, d.precio_unitario, (d.cantidad * d.precio_unitario) as subtotal
            FROM detalles_orden d
            JOIN productos p ON d.producto_id = p.id
            WHERE d.orden_id = %s
        """, (orden_id,))
        detalles_rows = cursor.fetchall()
        
        cursor.close()
        conn.close()

        detalles = [
            {
                "producto_id": row[0],
                "nombre_producto": row[1],
                "cantidad": row[2],
                "precio_unitario": float(row[3]),
                "subtotal": float(row[4])
            }
            for row in detalles_rows
        ]

        return {
            "id": orden_row[0],
            "usuario_id": orden_row[1],
            "usuario_nombre": orden_row[2],
            "total": float(orden_row[3]),
            "estado": orden_row[4],
            "fecha": str(orden_row[5]),
            "detalles": detalles
        }
    except Exception as e:
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.patch("/ordenes/{orden_id}/estado")
@app.put("/ordenes/{orden_id}/estado")
def actualizar_estado_orden(orden_id: int, data: EstadoUpdate):
    raw_estado = data.estado or data.nuevo_estado
    
    if not raw_estado:
        raise HTTPException(status_code=400, detail="No se especificó el estado de la orden")

    estado_lower = raw_estado.strip().lower()
    
    mapeo_estados = {
        "pendiente": "pendiente",
        "preparando": "en_preparacion",
        "en_preparacion": "en_preparacion",
        "completar": "completada",
        "completado": "completada",
        "completada": "completada",
        "cancelar": "cancelada",
        "cancelado": "cancelada",
        "cancelada": "cancelada"
    }
    
    nuevo_estado = mapeo_estados.get(estado_lower)
    
    if not nuevo_estado:
        raise HTTPException(status_code=400, detail=f"Estado no válido: {raw_estado}")

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Error de base de datos")
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE ordenes SET estado_orden = %s WHERE id = %s", (nuevo_estado, orden_id))
        conn.commit()
        cursor.close()
        conn.close()
        return {"mensaje": f"Orden #{orden_id} actualizada a {nuevo_estado}"}
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        raise HTTPException(status_code=500, detail=str(e))