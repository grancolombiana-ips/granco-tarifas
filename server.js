const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Variables de entorno (se configuran en Railway ▸ Variables):
//   REGISTRO_URL     URL /exec del proyecto "Registro público" de Apps Script
//   REGISTRO_TOKEN   la misma clave que la propiedad TOKEN de ese proyecto
//   CLAVE_EMPLEADOS  clave del acceso de empleados (reemplaza la que estaba escrita en la página)
const REGISTRO_URL = process.env.REGISTRO_URL || '';
const REGISTRO_TOKEN = process.env.REGISTRO_TOKEN || '';
const CLAVE_EMPLEADOS = process.env.CLAVE_EMPLEADOS || '';

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Cabeceras básicas de seguridad.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});

app.use(express.json({ limit: '32kb' }));

// Límite sencillo de solicitudes por IP (evita llenar la hoja con basura).
const intentos = new Map();
function limitar(maximo, ventanaMs) {
  return (req, res, next) => {
    const clave = req.path + '|' + req.ip;
    const ahora = Date.now();
    const lista = (intentos.get(clave) || []).filter((t) => ahora - t < ventanaMs);
    if (lista.length >= maximo) {
      return res.status(429).json({ ok: false, error: 'demasiados_intentos' });
    }
    lista.push(ahora);
    intentos.set(clave, lista);
    next();
  };
}
setInterval(() => intentos.clear(), 60 * 60 * 1000).unref();

const CAMPOS_PERMITIDOS = [
  'tipo', 'empresa', 'nombres', 'apellidos', 'cc', 'tipoDocumento', 'celular', 'correo',
  'institucion', 'programa', 'licencia', 'edad', 'examenes', 'tarifa', 'siga', 'gafas',
  'fechaNacimiento', 'genero', 'ciudadResidencia', 'estadoCivil', 'numeroHijos', 'nivelEducativo',
  'autorizaDatos', 'versionAviso', 'acudienteNombre', 'acudienteTipoDoc',
  'acudienteDocumento', 'acudienteParentesco'
];

app.post('/api/registro', limitar(8, 10 * 60 * 1000), async (req, res) => {
  if (!REGISTRO_URL || !REGISTRO_TOKEN) {
    return res.status(503).json({ ok: false, error: 'servidor_no_configurado' });
  }
  const datos = { token: REGISTRO_TOKEN, origen: 'tarifas' };
  for (const campo of CAMPOS_PERMITIDOS) {
    const v = req.body ? req.body[campo] : undefined;
    if (v === undefined || v === null) continue;
    datos[campo] = typeof v === 'boolean' ? v : String(v).slice(0, 1000);
  }
  try {
    const r = await fetch(REGISTRO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
      redirect: 'follow',
      signal: AbortSignal.timeout(25000)
    });
    const texto = await r.text();
    let respuesta;
    try { respuesta = JSON.parse(texto); } catch (e) { respuesta = { ok: false, error: 'respuesta_invalida' }; }
    return res.status(respuesta.ok ? 200 : 422).json(respuesta);
  } catch (err) {
    console.error('Error enviando registro:', err.message);
    return res.status(502).json({ ok: false, error: 'sin_conexion_hoja' });
  }
});

app.post('/api/acceso', limitar(10, 15 * 60 * 1000), (req, res) => {
  const clave = String((req.body && req.body.clave) || '');
  if (!CLAVE_EMPLEADOS) return res.status(503).json({ ok: false });
  const a = crypto.createHash('sha256').update(clave).digest();
  const b = crypto.createHash('sha256').update(CLAVE_EMPLEADOS).digest();
  return res.json({ ok: crypto.timingSafeEqual(a, b) });
});

app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html' }));

app.get('/empleados', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'empleados.html'));
});

app.get('/privacidad', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'privacidad.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
