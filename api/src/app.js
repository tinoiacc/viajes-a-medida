import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { rutasAuth } from './modulos/auth/auth.rutas.js';
import { rutasSolicitudes } from './modulos/solicitudes/solicitudes.rutas.js';
import { rutasCatalogo } from './modulos/catalogo/catalogo.rutas.js';
import { manejarErrores } from './middlewares/errores.js';
import { requiereAgente } from './middlewares/autenticacion.js';
import { proxyDeConfianza } from './lib/env.js';
import { rutasSeguimiento } from './modulos/seguimiento/seguimiento.rutas.js';
import { rutasPanel } from './modulos/panel/panel.rutas.js';
import { rutasOpciones } from './modulos/opciones/opciones.rutas.js';
import { rutasPaquetes, rutasPaquetesAgente } from './modulos/paquetes/paquetes.rutas.js';
import { rutasParametros } from './modulos/parametros/parametros.rutas.js';
import { datosAgencia } from './lib/agencia.js';
import { datosCiudades } from './modulos/aereo/ciudades.js';

// Los mensajes de validación que no tienen uno propio salen en español
z.config(z.locales.es());

export const app = express();

// Sin el encabezado "X-Powered-By: Express": no hace falta anunciar con qué está hecha la API
app.disable('x-powered-by');

// Si la API está detrás de un proxy (hosting, CDN, balanceador), req.ip sería siempre la IP del proxy
// y los bloqueos del login y del seguimiento serían uno solo para todos. TRUST_PROXY dice qué proxy
// es de confianza para tomar la IP real del cliente (ver README)
app.set('trust proxy', proxyDeConfianza());

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));

// Cuerpos JSON: solo las rutas del agente que lo necesitan aceptan un cuerpo grande, y lo leen
// recién después de verificar la sesión. Para todo lo demás, cuerpos chicos.
// inflate: false rechaza cuerpos comprimidos (unos pocos bytes podían expandirse y trabar la API)
app.use('/api/servicios/importar', requiereAgente, express.json({ limit: '1mb', inflate: false })); // CSV de proveedores
app.use('/api/panel/paquetes', requiereAgente, express.json({ limit: '3mb', inflate: false }));    // imagen de hasta 2 MB
app.use(express.json({ limit: '32kb', inflate: false }));

app.get('/api/salud', (req, res) => res.json({ estado: 'ok' }));
// Ruta temporal para medir los proxies del hosting y configurar TRUST_PROXY. Se borra después
app.get('/api/ip', (req, res) => res.json({ ip: req.ip, xff: req.headers['x-forwarded-for'] ?? null }));
app.get('/api/agencia', (req, res) => res.json(datosAgencia())); // contacto y datos legales, para la web
// Ciudades y países del pedido de aéreo: cambian solo con una versión nueva, el navegador las guarda una hora
app.get('/api/ciudades', (req, res) => res.set('Cache-Control', 'public, max-age=3600').json(datosCiudades()));
app.use('/api/auth', rutasAuth);
app.use('/api/solicitudes', rutasSolicitudes);
app.use('/api', rutasCatalogo);

app.use('/api/seguimiento', rutasSeguimiento);
app.use('/api/paquetes', rutasPaquetes);
app.use('/api/panel/paquetes', rutasPaquetesAgente);
app.use('/api/panel/opciones', rutasOpciones);
app.use('/api/panel/parametros', rutasParametros);
app.use('/api/panel', rutasPanel);

// Cualquier otra dirección: un 404 en JSON, como el resto de las respuestas
app.use((req, res) => res.status(404).json({ error: 'La dirección pedida no existe' }));

app.use(manejarErrores);
