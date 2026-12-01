const express = require('express');
const path = require('path');
const crypto = require('crypto');
const CTA = require('./public/js/cta-tarifas.js');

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

// Las firmas (imagen PNG) pesan más que un registro normal: solo esta ruta acepta hasta 400 kB.
app.use('/api/consentimiento', express.json({ limit: '400kb' }));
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
  return reenviar(datos, res);
});

// Envía los datos al proyecto "Registro público" y devuelve su respuesta.
async function reenviar(datos, res) {
  if (!REGISTRO_URL || !REGISTRO_TOKEN) {
    return res.status(503).json({ ok: false, error: 'servidor_no_configurado' });
  }
  try {
    const r = await fetch(REGISTRO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ token: REGISTRO_TOKEN }, datos)),
      redirect: 'follow',
      signal: AbortSignal.timeout(40000)
    });
    const texto = await r.text();
    let respuesta;
    try { respuesta = JSON.parse(texto); } catch (e) { respuesta = { ok: false, error: 'respuesta_invalida' }; }
    return res.status(respuesta.ok ? 200 : 422).json(respuesta);
  } catch (err) {
    console.error('Error enviando a la hoja:', err.message);
    return res.status(502).json({ ok: false, error: 'sin_conexion_hoja' });
  }
}

const texto = (v, max) => (v === undefined || v === null) ? '' : String(v).slice(0, max);

// Firma del consentimiento informado por el paciente (desde su celular, después de registrarse).
app.post('/api/consentimiento', limitar(12, 10 * 60 * 1000), (req, res) => {
  const b = req.body || {};
  const firma = texto(b.firma, 400000);
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(firma)) {
    return res.status(422).json({ ok: false, error: 'firma_invalida' });
  }
  return reenviar({
    app: 'consentimiento',
    idRegistro: texto(b.idRegistro, 40), cc: texto(b.cc, 20), formato: texto(b.formato, 30),
    decision: texto(b.decision, 20), motivo: texto(b.motivo, 120), medicamentos: texto(b.medicamentos, 400),
    firma, ip: texto(req.ip, 60), dispositivo: texto(req.get('user-agent'), 200)
  }, res);
});

// Encuesta de satisfacción (enlace que llega en el correo de cierre).
app.post('/api/encuesta', limitar(6, 10 * 60 * 1000), (req, res) => {
  const b = req.body || {};
  return reenviar({
    app: 'encuesta', id: texto(b.id, 40), t: texto(b.t, 40),
    experiencia: texto(b.experiencia, 30), recomendaria: texto(b.recomendaria, 30),
    tiempo: texto(b.tiempo, 2), trato: texto(b.trato, 2), claridad: texto(b.claridad, 20),
    instalaciones: texto(b.instalaciones, 2), tipoComentario: texto(b.tipoComentario, 30),
    comentario: texto(b.comentario, 1500)
  }, res);
});

// ---------------------------------------------------------------------
// Registro CTA (Aerocivil: ATS / AIM / SEI). Controlador aparte.
// El valor y los exámenes se calculan aquí con la tabla de cta-tarifas.js;
// no se confía en lo que mande el navegador.
// ---------------------------------------------------------------------
const TIPOS_DOC_CTA = ['CC', 'CE', 'PA', 'TI', 'PPT', 'PE'];

function fechaEspanol(d) {
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto',
    'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  }).formatToParts(d).reduce((o, x) => { o[x.type] = x.value; return o; }, {});
  return `${p.day} de ${meses[Number(p.month) - 1]} de ${p.year} - ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

app.post('/api/cta', limitar(6, 10 * 60 * 1000), async (req, res) => {
  if (!REGISTRO_URL || !REGISTRO_TOKEN) {
    return res.status(503).json({ ok: false, error: 'servidor_no_configurado' });
  }
  const b = req.body || {};
  const txt = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  const sigla = txt(b.sigla, 5).toUpperCase();
  const tipoDocumento = txt(b.tipoDocumento, 4).toUpperCase() || 'CC';
  const edad = parseInt(b.edad, 10);
  const datos = {
    token: REGISTRO_TOKEN,
    app: 'cta',
    origen: 'cta-web',
    pagador: txt(b.pagador, 12).toLowerCase(),
    sigla,
    tipoDocumento,
    documento: txt(b.documento, 20).toUpperCase().replace(/[^A-Z0-9]/g, ''),
    nombres: txt(b.nombres, 80).toUpperCase(),
    apellidos: txt(b.apellidos, 80).toUpperCase(),
    edad: String(edad),
    celular: txt(b.celular, 20).replace(/\D/g, ''),
    email: txt(b.email, 120).toLowerCase(),
    autorizaDatos: b.autorizaDatos === true,
    versionAviso: 'AP-2026-11'
  };

  const calc = CTA.calcular(sigla, edad);
  if (!calc || ['aerocivil', 'particular'].indexOf(datos.pagador) === -1 || !(edad >= 18 && edad <= 99) || TIPOS_DOC_CTA.indexOf(tipoDocumento) === -1 ||
      !datos.documento || datos.nombres.length < 2 || datos.apellidos.length < 2 ||
      !/^3\d{9}$/.test(datos.celular) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.email)) {
    return res.status(422).json({ ok: false, error: 'datos_invalidos' });
  }
  if (!datos.autorizaDatos) return res.status(422).json({ ok: false, error: 'datos_invalidos' });

  datos.valor = CTA.formatearCOP(calc.valor);
  datos.valorNumero = calc.valor;
  datos.examenes = calc.examenes.join('|');
  datos.fechaHoy = fechaEspanol(new Date());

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
    if (!respuesta.ok) return res.status(422).json({ ok: false, error: respuesta.error || 'sin_conexion_hoja' });
    return res.json({ ok: true, valor: calc.valor, examenes: calc.examenes });
  } catch (err) {
    console.error('Error enviando registro CTA:', err.message);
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

app.get('/cta', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cta.html'));
});

app.get('/privacidad', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'privacidad.html'));
});

app.get('/encuesta', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'encuesta.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
