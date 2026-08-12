**Documentación del Proyecto - Sistema de Cafetería.**

Por Cristóbal Emilio Romo Calvillo - 9A - TIID - Optativa/IA.

Instrucciones para la ejecución paso a paso.

Como preequisitos generales se necesita:

1. Node.js y npm instalados en el equipo.
2. Python con versión 3.8 o superior instalado.
3. PostgreSQL instalado y configurado.
4. Dispositivo con ExpoGo.

**Configuración y ejecución del backend (API FastAPI)**

1. Abramos una terminal y navegemos a una carpeta dedicada para el servidor con el siguiente comando: cd backend
2. Creamos y activamos el entorno virtual de Python: python -m venv venv - Con esto se crea el entorno virtual y para activar dicho entorno ejecutamos: venv\Scripts\activate.
3. Instalamos las dependencias necesarias para deepface, FastAPI, Uvicorn, psycopg2/SQLAlchemy y mediapipe.
4. Configuramos la conexión a la base de datos PostgreSQL local en el archivo de configuración del servidor (nos aseguramos de que las credenciales coincidan con la base de datos cafeteria_db).
5. Ejecutemos el servidor de desarrollo local exponiéndolo en tu red local con el siguiente comando: uvicorn main:app --reaload --host 0.0.0.0. --port 8000

**Configuración y ejecución de la app móvil (React Native/Expo)**

1. Abrimos una nueva terminal y navegamos a la carpeta del cliente móvil: cd menu_cafeteria_9A
2. Instalamos las dependencias de Node.js con el comando: npm install.
3. Verificamos que las peticiones fetch en las pantallas apunten correctamente a la IP local de nuestro servidor backend, por ejemplo: http://192.168.X.XX:8000.
4. E iniciemos con la aplicación con expo usando: npx expo start.
5. Escaneamos el código QR generado por la terminal usando la aplicación Expo Go en nuestro dispositivo móvil o presionamos a para abrir un emulador de android.

**Estructura de la base de datos.**

La base de datos relacional se encuentra alojada en PostgreSQL bajo el nombre de menu_cafeteria y esta diseñada para soportar la gestión de usuarios, catálogo de productos por categorías y el registro de órdenes de compra.

Tablas Principales y Relaciones.

1. usuarios: Aqui se almacena la información de autenticación y perfil de los usuarios del sistema.
2. categorias: Se clasifican los productos del menú en secciones lógicas.
3. productos: Contiene el inventario de artículos disponibles para la venta en la cafetería.
4. ordenes: Registramos los pedidos realizados por los clientes en la aplicación.
5. Detalles de orden / Relación N:M: Permite asociar múltiples productos a una sola orden de compra, guardando la cantidad y el precio histórico al momento de la transacción.

**El comando SQL usado es:**

-- 1. Tabla Usuarios
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre_completo VARCHAR(150) NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('cliente', 'admin')),
    ruta_rostro TEXT -- Aquí guardaremos el path de la foto para DeepFace
);

-- 2. Tabla Categorías
CREATE TABLE categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    estado_activo BOOLEAN DEFAULT TRUE
);

-- 3. Tabla Productos
CREATE TABLE productos (
    id SERIAL PRIMARY KEY,
    categoria_id INTEGER REFERENCES categorias(id),
    nombre VARCHAR(150) NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    estado_activo BOOLEAN DEFAULT TRUE
);

-- 4. Tabla Órdenes
CREATE TABLE ordenes (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estado_orden VARCHAR(30) DEFAULT 'pendiente' CHECK (estado_orden IN ('pendiente', 'en_preparacion', 'completada', 'cancelada')),
    total_pagar DECIMAL(10, 2) NOT NULL
);

-- 5. Tabla Detalles de Orden (Carrito)
CREATE TABLE detalles_orden (
    id SERIAL PRIMARY KEY,
    orden_id INTEGER REFERENCES ordenes(id) ON DELETE CASCADE,
    producto_id INTEGER REFERENCES productos(id),
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario DECIMAL(10, 2) NOT NULL
);

**¿Cómo funciona esta aplicación?**

La pantalla inicial nos permite iniciar sesión o registrar un nuevo usuarios, procede a usarse la cámara para el guardado de este usuario, donde su rostro sera almacenado y usado para el siguiente inicio de sesión, deepface nos permitirá hacer una comparativa de la foto previamente registrada, analizarla y notar si es que coincide dicho usuario, en caso de no ser así, termina siendo rechazado. En cuanto a las vistas de cliente, este puede ver el catálogo de productos disponibles, poner en el carrito el producto deseado, comprarlo e incluso revisar su historial de ordenes, también puede cancelar la orden pedida. Mientras tanto, el admin, puede gestionar todo lo relacionado a la tienda, es decir, este puede añadir productos, editarlos e incluso eliminar, determina el estado de la órden solicitada, puede ponerla en estado de "Preparando", "Completado" e incluso "Cancelar". Se ofrece simpleza y funcionalidad para todo tipo de usuarios.
