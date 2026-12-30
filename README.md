# Viajes a Medida

Prototipo de la **Plataforma para la cotización asistida y ensamblaje de viajes a medida**, Trabajo Final de Grado de Ingeniería en Software (Universidad Siglo 21).

El cliente de una agencia de viajes minorista carga su pedido con un asistente por pasos e indica sus prioridades. La plataforma combina alojamientos, traslados y excursiones del catálogo de la agencia, calcula el precio estimado de cada opción y las ordena según lo que el cliente priorizó. El agente revisa, ajusta y valida la propuesta antes de que el cliente la vea. Además, la agencia publica en la página principal paquetes armados por ella, que el cliente consulta por WhatsApp, y el cliente puede pedir solo la cotización de un pasaje aéreo (*Pedí tu aéreo*), que el agente cotiza por sus propios medios.

En pantalla el prototipo lleva la marca de **Valenti Viajes**, la agencia sobre la que se hizo el relevamiento. El repositorio conserva el nombre del trabajo: `viajes-a-medida`.

## Funcionalidades

| Quién | Qué puede hacer | Historias de usuario |
| --- | --- | --- |
| Cliente | Cargar su solicitud en 4 pasos (viaje, pasajeros, prioridades y confirmación), con comentarios y preferencias del viaje opcionales (edades de los menores, ciudad de salida, aéreo, comidas, alojamiento) | HU-01, HU-02 |
| Cliente | Elegir cada destino de una lista de unos 300 destinos frecuentes o, si no está, escribir la ciudad o el lugar y su país (*Otro destino*) | Mejora posterior |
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
| Agente | Crear, editar, publicar u ocultar paquetes con imagen (las fotos grandes se achican antes de subirse); cada uno deja de verse solo después de su fecha *Mostrar hasta* | Mejora posterior |
| Cliente | *Pedí tu aéreo*: pedir la cotización de un pasaje (ida y vuelta, solo ida o varios destinos, como Córdoba → Miami → Los Ángeles → Córdoba), con preferencias opcionales, documentación y servicios adicionales; seguirlo con el mismo código y elegir una opción por WhatsApp | Mejora posterior |
| Agente | Ver por qué el motor puso cada opción en su lugar: su puntaje, con las partes de precio y confort y el peso que les dio la prioridad del cliente, y cuántas combinaciones comparó | Mejora posterior |
| Agente | Cargar las temporadas de un hotel como tarifas del mismo servicio: el motor cobra la estadía noche por noche y, si cruza dos temporadas, usa las dos (el cliente ve una sola estadía) | Mejora posterior |
| Agente | Importar el catálogo con un CSV guardado con Excel en español: punto y coma, coma decimal, fechas dd/mm/aaaa y con o sin UTF-8 | Mejora posterior |
| Cliente | Recibir los correos con el diseño de la web, legibles en la compu y en el celular: el código en grande, un botón al seguimiento, un resumen de lo que pidió y, en el aéreo, hasta cuándo valen las tarifas | Mejora posterior |
| Cliente | Ver en el pie la dirección de la oficina (con el mapa), el horario, el WhatsApp, el teléfono, el correo y el Instagram de la agencia, con los datos legales (titular, CUIT, legajo y Data Fiscal de ARCA) y la política de privacidad | Mejora posterior |
| Agente | Asignarle a cada *otro destino* un destino del catálogo (uno que ya existe o uno nuevo) antes de armar las opciones | Mejora posterior |
| Agente | Cargar y cambiar desde el panel los márgenes, comisiones, tasas e impuestos, con su vigencia (pestaña *Márgenes*) | Mejora posterior |
| Agente | Actualizar el tipo de cambio del dólar desde el panel (pestaña *Márgenes*): queda el historial y vale el último | Mejora posterior |
| Cliente | Ver una vista previa (logo, título y descripción) al compartir el enlace de la web por WhatsApp o redes | Mejora posterior |
| Cliente | Conocer a la agencia en *Nosotros* (en la barra de arriba): quiénes son, la trayectoria de su director, el mapa de la oficina, fotos y cómo contactarla, armado como un perfil de Instagram | Mejora posterior |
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

- **Node.js** 22.13 o superior, en una versión LTS (22 o 24): https://nodejs.org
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

- `DATABASE_URL` con la contraseña del usuario `postgres` del PostgreSQL local. Si la contraseña tiene caracteres especiales, se escriben codificados (`@` = `%40`, `#` = `%23`).
- `JWT_SECRET` con una clave al azar de al menos 32 caracteres (si es más corta, la API no arranca). Se genera con:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- `TELEFONO_AGENCIA` (opcional): el teléfono que ven los clientes en la web y en los correos. Si queda vacío, no se muestra ninguno. Para probar en desarrollo se puede usar el de ejemplo, `+54 9 351 000-0000`; en producción, el real.

Crear las tablas, cargar la lista de destinos, crear la cuenta del agente y levantar la API:

```bash
npx prisma migrate dev
npm run destinos
npm run agente
npm run dev
```

`npm run destinos` carga los destinos que el cliente elige en el asistente (ver *Lista de destinos*, más abajo). La base no trae datos de ejemplo: el catálogo y los márgenes los carga el agente desde el panel (ver *Primeros pasos en el panel*).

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

En desarrollo la web no necesita configuración: usa la API de `http://localhost:3000/api`. Para publicarla hay que compilarla (`npm run build`) con las dos variables de `web/.env.example`: `VITE_API_URL` (la dirección de la API publicada) y `VITE_URL_WEB` (la de la web, sin la barra final). La segunda la usan WhatsApp, Instagram y Facebook para mostrar la **vista previa del enlace** (el logo, el título y una descripción, con la imagen `web/public/vista-previa.jpg`): las redes piden la dirección completa de la imagen.

### 4. Ingresar como agente

Desde el enlace **Acceso agentes**, al pie de la página, con la cuenta creada con `npm run agente`. Con **Salir** se cierra la sesión: el token deja de valer aunque no haya vencido.

La cuenta de demostración de las versiones anteriores (`agente@demo.com`) ya no puede ingresar: su contraseña quedó publicada en el historial del repositorio. `npm run agente` la borra si todavía está en la base.

## Primeros pasos en el panel

La base arranca vacía, salvo la lista de destinos. Desde el panel del agente:

1. **Márgenes:** primero, el **tipo de cambio** del dólar: con él se pasan a dólares las tarifas en pesos y, sin él, no se arman opciones. Cada vez que se actualiza queda guardado y vale el último. Después, el margen de la agencia (por ejemplo, 15 % para todos los servicios) y las tasas o impuestos que correspondan, cada uno con la fecha desde la que rige. Sin margen, las opciones se arman al costo neto. Un cambio rige para las opciones que se armen o se recalculen después: las ya armadas no cambian.
2. **Catálogo:** los proveedores y sus servicios (alojamientos, traslados, excursiones y adicionales con su tarifa y su vigencia), a mano o con la plantilla CSV. La plantilla se completa con Excel y se guarda como CSV: separado por punto y coma, con los montos como 1.500,50 y las fechas como 31/01/2027 (también se acepta el CSV separado por comas, con punto decimal y fechas 2027-01-31). El motor arma opciones para un destino solo si tiene servicios con tarifa vigente para las fechas del viaje. En un alojamiento, la vigencia son las noches que cubre la tarifa ("del 1/1 al 31/1" incluye la noche del 31) y cada temporada es otra tarifa del mismo hotel: el motor cobra cada noche con la tarifa de esa fecha.
3. **Paquetes:** los que se publican en la página principal.

## Recorrido sugerido

0. **Agente:** pestaña *Márgenes* → el tipo de cambio del dólar (sin él no se arman opciones) y un margen del 15 % para todos los servicios. Pestaña *Catálogo* → un proveedor y, en Bariloche, al menos dos alojamientos (para poder reemplazar uno), un traslado, una excursión y un adicional (la asistencia al viajero), con una vigencia que cubra las fechas del viaje.
1. **Cliente:** *Armá tu viaje* → Argentina, Bariloche, una semana dentro de un mes, 2 adultos, prioridad de categoría 4 y ritmo 2. En *Contanos más de tu viaje*, elegir alguna preferencia (por ejemplo, media pensión). Al enviar, copiar el código.
2. **Agente:** ingresar, abrir la solicitud (se ven las preferencias), **Pasar a En armado** y **Armar opciones**.
3. **Agente:** cargar un aéreo, reemplazar un hotel, agregar la asistencia al viajero y **Validar y enviar propuesta**.
4. **Cliente:** *Consultá tu solicitud* con el código y el apellido: aparecen las opciones.
5. **Agente:** pestaña *Catálogo* → *Importar CSV* con la plantilla (*Descargar la plantilla*): las filas con errores se informan una por una y las demás se cargan.
6. **Agente:** pestaña *Catálogo* → *Mantenimiento* → editar una tarifa, poner una vigencia que ya pasó para verlo como *Vencido* y dar de baja un servicio: ninguno de los dos vuelve a aparecer al armar opciones.
7. **Agente:** pestaña *Paquetes* → *Nuevo paquete* con una foto del celular (se achica sola), las fechas del viaje y hasta qué día se muestra.
8. **Cliente:** en el inicio, *Paquetes Disponibles* → filtrar, abrir el paquete y *Enviar por WhatsApp* (aparece si `TELEFONO_AGENCIA` está cargado).
9. **Agente:** desestimar otra solicitud: pide confirmación y al cliente le llega un aviso por correo.
10. **Cliente:** *Pedí tu aéreo* → *Varios destinos*: Córdoba → Miami, a los tres días Miami → Los Ángeles (se puede buscar "los angeles" o "LAX") y la vuelta a Córdoba. Con 2 adultos y un bebé (los pasajeros van por categoría: adultos, niños de 2 a 11 y bebés menores de 2, sin edades); como pasa por EE.UU., aparecen las preguntas del pasaporte y la visa.
11. **Agente:** filtrar por *Solo aéreo*, abrir el pedido, **Pasar a En armado** y **+ Agregar opción**: cargar los vuelos (con **+ Agregar escala** para la escala en Panamá), el precio, el costo, la validez y un comentario. **Validar y enviar propuesta** (si una opción venció, no deja enviarla).
12. **Cliente:** consultar el pedido: ve los vuelos con sus escalas, el precio y hasta cuándo vale; **Elegir esta opción** arma el mensaje de WhatsApp.
13. **Cliente:** *Armá tu viaje* con un destino que no está en la lista: país Vietnam → *+ Otro destino en Vietnam* → escribir "Hội An". Si el país no tiene destinos en la lista (por ejemplo, Nepal), el campo para escribirlo aparece solo.
14. **Agente:** abrir la solicitud: el destino figura como *Otro destino: falta asignarlo* y *Armar opciones* espera. Con la solicitud *En armado*, **Asignar destino** → elegir uno del catálogo o *+ Crear un destino nuevo…* (viene completo con la ciudad y el país que escribió el cliente). Para que el motor arme, ese destino necesita servicios en el catálogo.

## Correo electrónico

- **Sin configuración:** los correos se **simulan**. En la terminal de la API aparece `[correo simulado] Asunto: …`, sin la dirección del cliente, para que sus datos no queden en el registro.
- **Con Resend:** crear una cuenta en https://resend.com, generar una API key y completarla en `api/.env` (`RESEND_API_KEY`). Sin un dominio propio verificado, Resend solo entrega correos a la dirección de la cuenta: usar ese mismo correo al cargar la solicitud.
- **Diseño:** los tres correos (solicitud recibida, propuesta lista y solicitud desestimada) usan la misma plantilla, `api/src/modulos/notificaciones/plantilla.js`, con el logo y los colores de la web. Cada uno sale en HTML y en texto plano. Para verlos sin mandar nada: `npm run correos:vista` (en `api`) y abrir en el navegador los archivos de `api/vista-correos/`.
- **El logo y los enlaces** de los correos usan `FRONTEND_URL`. En desarrollo apuntan a `localhost`, así que Gmail no muestra el logo (no puede entrar a la computadora de desarrollo); con la web publicada y `FRONTEND_URL` con el dominio, sí.

## Pie y datos legales

El pie muestra los datos de contacto y legales que estén cargados en `api/.env` (tabla de abajo); el que queda vacío no aparece, y una columna sin datos tampoco. La política de privacidad está en `/privacidad` y toma de ahí el titular, el CUIT, la dirección y el correo.

**Nosotros:** la página `/nosotros` toma la dirección, el mapa, el horario y los contactos de los mismos datos. El mapa de la oficina (`MAPA_EMBED_AGENCIA`) se muestra en un cuadro que, al tocarlo, abre la ubicación en Google Maps (para eso tiene que estar cargada también `DIRECCION_AGENCIA` o `MAPA_AGENCIA`). La reseña, los datos destacados y las fotos (en `web/public/nosotros/`) se cambian al principio de `web/src/paginas/cliente/Nosotros.jsx`.

**Reclamos:** si está cargado `EMAIL_AGENCIA`, la franja legal suma "¿Reclamos o dudas? Escribinos a" ese correo.

**Data Fiscal (Formulario 960/D):** con la clave fiscal del titular, en ARCA → *Formulario 960 D* → *Banner en sitio web*, cargar la dirección de la web. ARCA da un código HTML con un enlace y una imagen: el `href` del enlace va en `DATA_FISCAL_URL` y el `src` de la imagen en `DATA_FISCAL_IMAGEN`.

## Configuración (`api/.env`)

| Variable | Para qué | Ejemplo |
| --- | --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL | `postgresql://postgres:CLAVE@localhost:5432/viajes_a_medida?schema=public` |
| `JWT_SECRET` | Clave para firmar las sesiones del agente (al menos 32 caracteres) | 64 caracteres al azar (ver arriba cómo generarla) |
| `PORT` | Puerto de la API | `3000` |
| `FRONTEND_URL` | Dirección de la web: origen permitido (CORS) y base de los enlaces y del logo de los correos | `http://localhost:5173` (en producción, el dominio) |
| `BLOQUEO_MINUTOS` | Minutos de bloqueo al pasar los límites de intentos (ver abajo) | `15` |
| `TZ` | Zona horaria del servidor: define qué día es "hoy" para los vencimientos | `America/Argentina/Cordoba` |
| `TRUST_PROXY` | Proxy de confianza en producción (ver abajo). Vacío en desarrollo | `1` o `10.0.0.0/8` |
| `RESEND_API_KEY` | Clave de Resend (opcional) | `re_…` |
| `CORREO_REMITENTE` | Remitente de los correos (opcional) | `Valenti Viajes <onboarding@resend.dev>` |
| `NOMBRE_AGENCIA` | Nombre con el que se firman los correos | `Valenti Viajes` |
| `TELEFONO_AGENCIA` | Celular con WhatsApp de la agencia, para la web y los correos (opcional; vacío = no se muestra) | `+54 9 351 000-0000` |
| `TELEFONO_FIJO_AGENCIA` | Teléfono fijo de la oficina, para el pie (opcional) | `(0351) 400-0000` |
| `EMAIL_AGENCIA` | Correo de contacto, para el pie y la política de privacidad (opcional) | `consultas@tu-dominio.com.ar` |
| `DIRECCION_AGENCIA` | Dirección de la oficina, el texto que se ve en el pie (opcional) | `Av. Colón 1234, Córdoba` |
| `MAPA_AGENCIA` | Enlace de Google Maps de la oficina (en Maps: *Compartir* → *Copiar vínculo*). Vacío: el pie busca la dirección | `https://maps.app.goo.gl/…` |
| `MAPA_EMBED_AGENCIA` | Mapa de la oficina en *Nosotros*: la dirección de `src="…"` del código que da Google Maps (*Compartir* → *Insertar un mapa*). Solo se aceptan mapas de Google; vacío: no se muestra | `https://www.google.com/maps/embed?pb=…` |
| `HORARIO_AGENCIA` | Horario de atención (opcional) | `Lunes a viernes de 9 a 18` |
| `INSTAGRAM_AGENCIA` | Usuario de Instagram, sin @ (vacío = `valentiviajes`) | `valentiviajes` |
| `RAZON_SOCIAL_AGENCIA`, `CUIT_AGENCIA` | Titular y CUIT, para la franja legal del pie y la política de privacidad (opcionales) | |
| `LEGAJO_AGENCIA` | Número de legajo del Registro Nacional de Agencias de Viajes (RNAV, de FAEVYT); se ve como "Legajo RNAV N°" al lado del CUIT (opcional; solo el número) | `12345` |
| `DATA_FISCAL_URL`, `DATA_FISCAL_IMAGEN` | El `href` y el `src` del código del Formulario 960/D que da ARCA (ver *Pie y datos legales*) | |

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

**Pruebas automáticas** de la máquina de estados, de los motores de precios y de ensamblaje, del mantenimiento y la importación del catálogo, de la lista de destinos y de países, de los márgenes y el tipo de cambio, de los límites de intentos, de la configuración, de la validación de la solicitud y sus preferencias (con *otro destino*), de los paquetes, de los datos de la agencia (contacto, mapa y legales), de los correos y de *Pedí tu aéreo* (pedido, cotización, lista de ciudades y lo que ve el cliente) (180 pruebas):

```bash
cd api
npm test
```

**Pruebas de la API** por criterio de aceptación: abrir `api/pruebas.http` en VS Code con la extensión *REST Client* y ejecutar cada pedido con *Send Request*. Se usa con una **base de desarrollo, nunca con la de producción**: el archivo explica al principio cómo dejarla vacía y tiene una sección *Preparación* que carga dos proveedores de prueba con su catálogo, los márgenes y el tipo de cambio, para que los identificadores coincidan. Las fechas de los viajes se calculan a partir del día en que se ejecutan (por ejemplo, "dentro de 30 días"), así que los pedidos no vencen.

## Estructura

```
viajes-a-medida/
├── api/                   Backend: Express + Prisma
│   ├── prisma/            Modelo de datos, migraciones, lista de destinos y comandos (destinos, agente)
│   ├── src/
│   │   ├── lib/           Configuración, conexión a la base, datos de la agencia y utilidades
│   │   ├── middlewares/   Validación, sesión y manejo de errores
│   │   └── modulos/       auth, catalogo, solicitudes, seguimiento, panel,
│   │                      estados, precios, ensamblaje, opciones, notificaciones, paquetes,
│   │                      parametros (márgenes e impuestos), aereo (Pedí tu aéreo y la lista de ciudades)
│   ├── scripts/           Vista previa de los correos
│   ├── tests/             Pruebas automáticas
│   └── pruebas.http       Pruebas de la API
└── web/                   Frontend: React + Vite
    ├── public/            Logos, íconos, fotos y la vista previa del enlace
    └── src/
        ├── lib/           Conexión con la API, sesión, formatos, preferencias, aéreo e imágenes
        ├── componentes/   Piezas reutilizables (selector con buscador, confirmación, copiar, itinerario)
        └── paginas/       Pantallas del cliente y del agente
```

## Lista de destinos (Armá tu viaje)

`api/prisma/destinos.csv` tiene unos 300 destinos donde los clientes de la agencia suelen alojarse, con su provincia o región y su país: lo general de Argentina, los países limítrofes (Brasil, sobre todo), el Caribe y Centroamérica, el resto de América, Estados Unidos y Canadá, Europa y los destinos lejanos más pedidos (Japón, Tailandia, Dubái, Egipto…). `npm run destinos` los carga en la base y agrega solo los que faltan, así que se puede volver a correr después de sumarle filas al archivo; las filas con un problema (sin provincia, o con un país que no está en la lista de países) se informan y no se cargan. El archivo se puede editar con Excel: se guarda como *CSV UTF-8* (acepta coma o punto y coma).

Los países salen de una lista con todos los del mundo en español (`api/src/modulos/catalogo/paises.js`), la misma que se usa al crear un destino. Si el destino del cliente no está en la lista, elige el país y *Otro destino*, y escribe la ciudad o el lugar: el agente se lo asigna antes de armar las opciones.

## Lista de ciudades (Pedí tu aéreo)

`api/src/modulos/aereo/ciudades.json` tiene unas 240 ciudades con aeropuertos comerciales (todas las de Argentina con vuelos regulares, Latinoamérica, EE.UU., Canadá, Europa y los destinos más pedidos del resto del mundo). Cada una lleva su nombre en español, su país, sus aeropuertos y otros nombres con los que se la busca: "New York", "NYC" o "JFK" llevan a **Nueva York**. La lista se armó a mano y los códigos IATA y el país de cada aeropuerto se verificaron con los datos de [OurAirports](https://ourairports.com/data/) (dominio público). La web la pide a `GET /api/ciudades`. Si el cliente no encuentra su ciudad, elige *Otra ciudad* y escribe el nombre y el país.

## Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| `npx prisma migrate dev` falla con *nombres_unicos* ("could not create unique index") | La base tiene dos proveedores o dos destinos con el mismo nombre. Con datos de prueba: `npx prisma migrate reset` (borra todo y aplica las migraciones), `npm run destinos` y `npm run agente`. Con datos reales: renombrar uno de los repetidos y volver a correr la migración |
| `npx` ofrece instalar otra versión de Prisma | El comando se corrió fuera de `api`: responder `n` y repetirlo dentro de `api` |
| npm avisa que bloqueó los *install scripts* de Prisma | `npm install-scripts approve prisma @prisma/client @prisma/engines` y `npm install` |
| `@prisma/client did not initialize yet` | `npx prisma generate` dentro de `api` |
| `P1000: Authentication failed` | Revisar la contraseña de `DATABASE_URL` en `api/.env` |
| `EPERM` al migrar (Windows) | Detener la API antes de correr comandos de Prisma |
| La API muestra `API escuchando` pero se cierra enseguida | El puerto 3000 está ocupado, casi siempre por otra terminal con la API: cerrarla y volver a levantarla |
| `EBUSY` al guardar un archivo (Windows) | Cerrar el Explorador de archivos con el panel de vista previa activado |
| La página dice "No se pudo conectar con el servidor" | La API no está corriendo: levantarla en su terminal |
| No aparece el teléfono de la agencia ni el botón de WhatsApp | Completar `TELEFONO_AGENCIA` en `api/.env` y reiniciar la API |
| Al cargar un paquete: "La imagen no puede superar los 2 MB" | La foto supera los 2 MB aun achicada (raro): usar una foto más liviana |
