# Viajes a Medida

Prototipo de la **Plataforma para la cotización asistida y ensamblaje de viajes a medida**, Trabajo Final de Grado de Ingeniería en Software (Universidad Siglo 21).

El cliente de una agencia de viajes minorista carga su pedido con un asistente por pasos e indica sus prioridades. La plataforma combina alojamientos, traslados y excursiones del catálogo de la agencia, calcula el precio estimado de cada opción y las ordena según lo que el cliente priorizó. El agente revisa, ajusta y valida la propuesta antes de que el cliente la vea. Además, la agencia publica en la página principal paquetes armados por ella, que el cliente consulta por WhatsApp, y el cliente puede pedir solo la cotización de un pasaje aéreo (*Pedí tu aéreo*), que el agente cotiza por sus propios medios.

En pantalla el prototipo lleva la marca de **Valenti Viajes**, la agencia sobre la que se hizo el relevamiento. El repositorio conserva el nombre del trabajo: `viajes-a-medida`.

> Los datos de proveedores y tarifas incluidos son **ficticios**, creados con fines de demostración.

## Funcionalidades

| Quién | Qué puede hacer | Historias de usuario |
| --- | --- | --- |
| Cliente | Cargar su solicitud en 4 pasos (viaje, pasajeros, prioridades y confirmación), con comentarios y preferencias del viaje opcionales (edades de los menores, ciudad de salida, aéreo, comidas, alojamiento) | HU-01, HU-02 |
| Cliente | Recibir un código de seguimiento en pantalla y por correo | HU-03 |
| Cliente | Consultar su solicitud con el código y su apellido (bloqueo después de 3 intentos fallidos) | HU-04 |
| Cliente | Ver el estado y, cuando la propuesta está validada, las opciones con su precio | HU-05, HU-06 |
| Agente | Ingresar con correo y contraseña | HU-07 |
| Agente | Cargar el catálogo a mano o importando la plantilla estándar (CSV); dar de alta proveedores y destinos | HU-08 |
| Agente | Mantener el catálogo: editar la tarifa y la vigencia, ver los servicios vencidos y dar de baja o reactivar un servicio | HU-09 |
| Agente | Ver las solicitudes, filtrarlas por estado y abrir su detalle (con las preferencias del cliente) | HU-10 |
| Agente | Armar las opciones automáticamente y ver el desglose del precio | HU-11, HU-12 |
| Agente | Cargar el aéreo, reemplazar, agregar o quitar servicios, descartar opciones y validar la propuesta | HU-13, HU-14 |
| Agente | Cambiar el estado de la solicitud, solo a los estados permitidos (al desestimarla, el cliente recibe un aviso por correo) | HU-15 |
| Cliente | Ver los paquetes de la agencia en la página principal, filtrarlos (texto, mes, año, precio) y consultar uno por WhatsApp | Mejora posterior |
| Agente | Crear, editar, publicar u ocultar paquetes con imagen (las fotos grandes se achican antes de subirse); los vencidos dejan de verse solos | Mejora posterior |
| Cliente | *Pedí tu aéreo*: pedir la cotización de un pasaje (ida y vuelta, solo ida o varios destinos, como Córdoba → Miami → Los Ángeles → Córdoba), con preferencias opcionales, documentación y servicios adicionales; seguirlo con el mismo código y elegir una opción por WhatsApp | Mejora posterior |
| Agente | Distinguir y filtrar las solicitudes por tipo (*Viaje completo* o *Solo aéreo*) y cargar a mano las opciones de vuelo de un pedido de aéreo: vuelos con escalas y horarios, precio, costo (interno), validez de la tarifa y comentarios | Mejora posterior |

Las filas marcadas como *mejora posterior* se sumaron después de la entrega del documento y no tienen historia de usuario.

> **Pedí tu aéreo no usa el motor de ensamblaje.** Las tarifas aéreas cambian a cada rato y solo se podrían cotizar en línea con una integración directa con un proveedor (un GDS o una API como la de TBO Holidays), que queda como trabajo futuro. Por eso es *cotización asistida sin ensamblaje*: el cliente arma el pedido, el agente busca los vuelos en sus portales y carga cada opción con su fecha de validez. Usa la misma solicitud (código, estados, correos, seguimiento) con un campo `tipo`; lo propio del aéreo vive en `detalle_aereo` y `tramo_aereo` (el pedido) y en `opcion_aereo` y `segmento_aereo` (cada opción y sus vuelos). La moneda sale sola: **pesos** si todo el viaje es dentro de Argentina y **dólares** si toca otro país.

> **Paquetes de la agencia ≠ entidad `Paquete` del modelo de datos.** El modelo de la tesis tiene una entidad `Paquete`: el paquete con cupo de un proveedor, que quedó fuera del alcance del prototipo. Los paquetes de esta página son otra cosa: publicaciones que arma la propia agencia (título, precio, foto e información) para mostrar en el inicio. Por eso viven en una tabla aparte, `paquete_agencia`, y no participan del armado automático de opciones.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Presentación | React, Vite, React Router |
| Aplicación | Node.js, Express, Zod, JSON Web Token, bcrypt |
| Datos | PostgreSQL, Prisma ORM |
| Correo | Resend (opcional) |
| Pruebas | Vitest, REST Client |

## Requisitos

- **Node.js** 22 o superior (versión LTS): https://nodejs.org
- **PostgreSQL** 16 o superior: https://www.postgresql.org/download
- **Git**: https://git-scm.com

## Puesta en marcha

El sistema son dos programas que corren a la vez: la **API** (puerto 3000) y el **frontend** (puerto 5173). Cada uno necesita su propia terminal.

### 1. Obtener el código

```bash
git clone https://github.com/tinoiacc/viajes-a-medida.git
cd viajes-a-medida
```

### 2. La API y la base de datos

```bash
cd api
npm install
```

Crear el archivo de configuración a partir de la plantilla:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env
# macOS / Linux
cp .env.example .env
```

Abrir `api/.env` y completar:

- `DATABASE_URL` con la contraseña del usuario `postgres` de tu PostgreSQL. Si la contraseña tiene caracteres especiales, se escriben codificados (`@` = `%40`, `#` = `%23`).
- `JWT_SECRET` con una clave al azar de al menos 32 caracteres (si es más corta, la API no arranca). Se genera con:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- `TELEFONO_AGENCIA` (opcional): el teléfono que ven los clientes en la web y en los correos. Si queda vacío, no se muestra ninguno. Para la demo se puede usar el de ejemplo, `+54 9 351 000-0000`; en producción, el real.

Crear las tablas, cargar los datos de demostración, crear la cuenta del agente y levantar la API:

```bash
npx prisma migrate dev
npx prisma db seed
npm run agente
npm run dev
```

`npm run agente` pide el correo, el nombre y la contraseña del agente (al menos 12 caracteres). La contraseña no se ve mientras se escribe y no queda guardada en ningún archivo: en la base solo queda su hash. Volviendo a correrlo con el mismo correo se cambia la contraseña (y se cierran las sesiones abiertas). Si la terminal no permite ocultar lo que se escribe, el comando avisa y no sigue: en ese caso, usar PowerShell.

Tiene que aparecer `API escuchando en http://localhost:3000`. Dejar esta terminal abierta.

### 3. El frontend

En **otra terminal**, desde la raíz del proyecto:

```bash
cd web
npm install
npm run dev
```

Abrir **http://localhost:5173** en el navegador.

### 4. Ingresar como agente

Desde el enlace **Acceso agentes**, al pie de la página, con la cuenta creada con `npm run agente`. Con **Salir** se cierra la sesión: el token deja de valer aunque no haya vencido.

La cuenta de demostración de las versiones anteriores (`agente@demo.com`) ya no puede ingresar: su contraseña quedó publicada en el historial del repositorio. `npm run agente` la borra si todavía está en la base.

## Datos de demostración

`npx prisma db seed` vacía la base (menos las cuentas de agente) y carga:

- **Destinos:** San Carlos de Bariloche, San Martín de los Andes y El Calafate, cargados por el seed; Ushuaia, Cariló y Florianópolis (Brasil), creados por la importación de los CSV, que traen la provincia y el país de cada destino.
- **Proveedores:** Andes Receptivo (USD) y Lagos del Sur (ARS), importados desde los CSV de `datos-demo/`.
- **Parámetros comerciales:** margen 15 %, tasa 3 % e impuesto 2,5 % sobre el alojamiento.

Las tarifas tienen vigencia **del 1 de noviembre de 2026 al 31 de diciembre de 2028**, para que la demostración no venza antes de la defensa: las solicitudes de prueba tienen que caer en ese rango. El seed no carga paquetes: se crean desde el panel del agente. **El Calafate no tiene servicios** a propósito, para ver el aviso de "No hay servicios disponibles". `proveedor_lagos.csv` trae **3 filas inválidas** a propósito (una tarifa negativa, una vigencia invertida y un destino nuevo sin provincia), para ver la validación de la importación.

## Recorrido sugerido

1. **Cliente:** *Armá tu viaje* → Argentina, Bariloche, una semana dentro de un mes, 2 adultos, prioridad de categoría 4 y ritmo 2. En *Contanos más de tu viaje*, elegir alguna preferencia (por ejemplo, media pensión). Al enviar, copiar el código.
2. **Agente:** ingresar, abrir la solicitud (se ven las preferencias), **Pasar a En armado** y **Armar opciones**.
3. **Agente:** cargar un aéreo, reemplazar un hotel, agregar la asistencia al viajero y **Validar y enviar propuesta**.
4. **Cliente:** *Consultá tu solicitud* con el código y el apellido: aparecen las opciones.
5. **Agente:** pestaña *Catálogo* → cargar un servicio a mano e importar `datos-demo/proveedor_lagos.csv`.
6. **Agente:** pestaña *Catálogo* → *Mantenimiento* → editar una tarifa, poner una vigencia que ya pasó para verlo como *Vencido* y dar de baja un servicio: ninguno de los dos vuelve a aparecer al armar opciones.
7. **Agente:** pestaña *Paquetes* → *Nuevo paquete* con una foto del celular (se achica sola) y fechas de viaje.
8. **Cliente:** en el inicio, *Paquetes Disponibles* → filtrar, abrir el paquete y *Consultar por WhatsApp* (aparece si `TELEFONO_AGENCIA` está cargado).
9. **Agente:** desestimar otra solicitud: pide confirmación y al cliente le llega un aviso por correo.
10. **Cliente:** *Pedí tu aéreo* → *Varios destinos*: Córdoba → Miami, a los tres días Miami → Los Ángeles (se puede buscar "los angeles" o "LAX") y la vuelta a Córdoba. Con 2 adultos y un bebé (los pasajeros van por categoría: adultos, niños de 2 a 11 y bebés menores de 2, sin edades); como pasa por EE.UU., aparecen las preguntas del pasaporte y la visa.
11. **Agente:** filtrar por *Solo aéreo*, abrir el pedido, **Pasar a En armado** y **+ Agregar opción**: cargar los vuelos (con **+ Agregar escala** para la escala en Panamá), el precio, el costo, la validez y un comentario. **Validar y enviar propuesta** (si una opción venció, no deja enviarla).
12. **Cliente:** consultar el pedido: ve los vuelos con sus escalas, el precio y hasta cuándo vale; **Elegir esta opción** arma el mensaje de WhatsApp.

## Correo electrónico

- **Sin configuración:** los correos se **simulan**. En la terminal de la API aparece `[correo simulado] Para: … | Asunto: …`.
- **Con Resend:** crear una cuenta en https://resend.com, generar una API key y completarla en `api/.env` (`RESEND_API_KEY`). Sin un dominio propio verificado, Resend solo entrega correos a la dirección de la cuenta: usar ese mismo correo al cargar la solicitud.

## Configuración (`api/.env`)

| Variable | Para qué | Ejemplo |
| --- | --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL | `postgresql://postgres:CLAVE@localhost:5432/viajes_a_medida?schema=public` |
| `JWT_SECRET` | Clave para firmar las sesiones del agente (al menos 32 caracteres) | 64 caracteres al azar (ver arriba cómo generarla) |
| `TIPO_CAMBIO_ARS_USD` | Pesos por dólar para convertir tarifas | `1540` |
| `PORT` | Puerto de la API | `3000` |
| `FRONTEND_URL` | Origen permitido para el frontend (CORS) | `http://localhost:5173` |
| `BLOQUEO_MINUTOS` | Minutos de bloqueo al pasar los límites de intentos (ver abajo) | `15` |
| `TRUST_PROXY` | Proxy de confianza en producción (ver abajo). Vacío en tu PC | `1` o `10.0.0.0/8` |
| `RESEND_API_KEY` | Clave de Resend (opcional) | `re_…` |
| `CORREO_REMITENTE` | Remitente de los correos (opcional) | `Valenti Viajes <onboarding@resend.dev>` |
| `NOMBRE_AGENCIA` | Nombre con el que se firman los correos | `Valenti Viajes` |
| `TELEFONO_AGENCIA` | Teléfono de la agencia para la web y los correos (opcional; vacío = no se muestra) | `+54 9 351 000-0000` |

### En producción: `TRUST_PROXY`

Los bloqueos del login y del seguimiento se cuentan por IP. Si el hosting pone un proxy, un balanceador o una CDN adelante de la API, todos los pedidos llegan con la IP del proxy y un solo atacante bloquearía a todos. Para que la API tome la IP real del cliente:

- **Sin proxy** (la API recibe las conexiones directo): dejar `TRUST_PROXY` vacío.
- **Con proxy:** poner la **cantidad de proxies** que hay adelante (casi siempre `1`) o la **IP o subred del proxy** (por ejemplo `10.0.0.0/8`; varias, separadas por coma). La documentación del hosting suele decir cuál usar.
- **Nunca `true`:** cualquiera podría inventarse la IP con el encabezado `X-Forwarded-For` y saltearse los bloqueos. La API no arranca si se pone `true`.

### Límites de intentos y de uso

| Qué | Límite | Bloqueo |
| --- | --- | --- |
| Ingreso del agente | 5 fallos seguidos por conexión y correo, y 20 fallos por conexión (sumando todos los correos) | `BLOQUEO_MINUTOS` |
| Consulta de seguimiento | 3 fallos seguidos por código y 10 fallos por conexión | `BLOQUEO_MINUTOS` |
| Solicitudes nuevas | 10 por hora por conexión y 3 por día por correo | Hasta que pase el período |

Estos contadores **viven en la memoria de la API**: se reinician cada vez que la API se reinicia y solo sirven si hay una sola instancia corriendo. Alcanza para el prototipo y para un hosting con una sola instancia. Si más adelante se levantan varias instancias, hay que guardarlos en un almacenamiento compartido (por ejemplo, Redis o una tabla de la base).

## Pruebas

**Pruebas automáticas** de la máquina de estados, de los motores de precios y de ensamblaje, del mantenimiento y la importación del catálogo, de los límites de intentos, de la configuración, de la validación de la solicitud y sus preferencias, de los paquetes, de los datos de la agencia y de *Pedí tu aéreo* (pedido, cotización, lista de ciudades y lo que ve el cliente) (140 pruebas):

```bash
cd api
npm test
```

**Pruebas de la API** por criterio de aceptación: abrir `api/pruebas.http` en VS Code con la extensión *REST Client* y ejecutar cada pedido con *Send Request*. Conviene correr `npx prisma db seed` antes, para que los identificadores coincidan. Las fechas de los viajes se calculan a partir del día en que se ejecutan (por ejemplo, "dentro de 30 días"), así que los pedidos no vencen.

## Estructura

```
viajes-a-medida/
├── datos-demo/            CSV ficticios de dos proveedores
├── api/                   Backend: Express + Prisma
│   ├── prisma/            Modelo de datos, migraciones y datos de demostración
│   ├── src/
│   │   ├── lib/           Configuración, conexión a la base, datos de la agencia y utilidades
│   │   ├── middlewares/   Validación, sesión y manejo de errores
│   │   └── modulos/       auth, catalogo, solicitudes, seguimiento, panel,
│   │                      estados, precios, ensamblaje, opciones, notificaciones, paquetes,
│   │                      aereo (Pedí tu aéreo y la lista de ciudades)
│   ├── tests/             Pruebas automáticas
│   └── pruebas.http       Pruebas de la API
└── web/                   Frontend: React + Vite
    └── src/
        ├── lib/           Conexión con la API, sesión, formatos, preferencias, aéreo e imágenes
        ├── componentes/   Piezas reutilizables (selector con buscador, confirmación, copiar, itinerario)
        └── paginas/       Pantallas del cliente y del agente
```

## Lista de ciudades (Pedí tu aéreo)

`api/src/modulos/aereo/ciudades.json` tiene unas 240 ciudades con aeropuertos comerciales (todas las de Argentina con vuelos regulares, Latinoamérica, EE.UU., Canadá, Europa y los destinos más pedidos del resto del mundo). Cada una lleva su nombre en español, su país, sus aeropuertos y otros nombres con los que se la busca: "New York", "NYC" o "JFK" llevan a **Nueva York**. La lista se armó a mano y los códigos IATA y el país de cada aeropuerto se verificaron con los datos de [OurAirports](https://ourairports.com/data/) (dominio público). La web la pide a `GET /api/ciudades`. Si el cliente no encuentra su ciudad, elige *Otra ciudad* y escribe el nombre y el país.

## Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| `npx prisma migrate dev` falla con *nombres_unicos* ("could not create unique index") | La base tiene dos proveedores o dos destinos con el mismo nombre. Con datos de prueba: `npx prisma migrate reset` (borra todo, aplica las migraciones y corre el seed) y después `npm run agente`. Con datos reales: renombrar uno de los repetidos y volver a correr la migración |
| `npx` ofrece instalar otra versión de Prisma | El comando se corrió fuera de `api`: responder `n` y repetirlo dentro de `api` |
| npm avisa que bloqueó los *install scripts* de Prisma | `npm install-scripts approve prisma @prisma/client @prisma/engines` y `npm install` |
| `@prisma/client did not initialize yet` | `npx prisma generate` dentro de `api` |
| `P1000: Authentication failed` | Revisar la contraseña de `DATABASE_URL` en `api/.env` |
| `EPERM` al migrar (Windows) | Detener la API antes de correr comandos de Prisma |
| `EBUSY` al guardar un archivo (Windows) | Cerrar el Explorador de archivos con el panel de vista previa activado |
| La página dice "No se pudo conectar con el servidor" | La API no está corriendo: levantarla en su terminal |
| No aparece el teléfono de la agencia ni el botón de WhatsApp | Completar `TELEFONO_AGENCIA` en `api/.env` y reiniciar la API |
| Al guardar un paquete: "El contenido enviado es demasiado grande" | La foto supera los 2 MB aun achicada (raro): usar una foto más liviana |
