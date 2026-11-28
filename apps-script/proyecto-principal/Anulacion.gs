/***********************************************************************
 *  ANULACIÓN DE PACIENTES CON PIN Y BITÁCORA
 *  ---------------------------------------------------------------
 *  Reemplaza el botón "Eliminar" del Tablero. Nada se borra:
 *   - La fila del paciente queda en "Registros" marcada como anulada
 *     (Anulado, AnuladoPor, FechaAnulacion, MotivoAnulacion).
 *   - Cada anulación se agrega a la hoja "Bitácora de anulaciones",
 *     que está protegida y nunca se edita.
 *   - Los formatos en Drive no se tocan.
 *
 *  Solo pueden anular "Recepción 1" y "Recepción 2", cada una con su PIN.
 *  Los PIN se guardan cifrados (con sal) en las Propiedades del script.
 *
 *  CÓMO ASIGNAR O CAMBIAR UN PIN (desde el editor):
 *   1. Configuración del proyecto ▸ Propiedades de script ▸ agregar:
 *        PIN_NUEVO_RECEPCION_1 = el PIN (4 a 6 dígitos)
 *        PIN_NUEVO_RECEPCION_2 = el PIN (4 a 6 dígitos)
 *   2. Ejecutar ▶ aplicarPinesNuevos
 *      Cifra los PIN y BORRA las propiedades PIN_NUEVO_… (no quedan a la vista).
 ***********************************************************************/

var ANUL_USUARIOS = {
  'Recepción 1': 'PIN_RECEPCION_1',
  'Recepción 2': 'PIN_RECEPCION_2'
};
var ANUL_MOTIVOS = [
  'Registro duplicado',
  'Registro de prueba',
  'Datos de otro paciente',
  'El paciente desistió antes de la atención',
  'Otro'
];
var ANUL_HOJA_BITACORA = 'Bitácora de anulaciones';
var ANUL_COLUMNAS = ['Anulado', 'AnuladoPor', 'FechaAnulacion', 'MotivoAnulacion'];
var ANUL_MAX_INTENTOS = 5;
var ANUL_BLOQUEO_SEG = 15 * 60;
var ANUL_TZ = 'America/Bogota';

/* ===================== LLAMADAS DESDE EL TABLERO ===================== */

/** Lista para la ventana de anulación (usuarios y motivos). */
function getOpcionesAnulacion() {
  return { usuarios: Object.keys(ANUL_USUARIOS), motivos: ANUL_MOTIVOS };
}

/** { id: { por, fecha, motivo } } de todos los pacientes anulados. */
function getAnulados() {
  var sh = anulHojaRegistros_();
  var cols = anulColumnas_(sh, false);
  var out = {};
  if (!cols.Anulado || sh.getLastRow() < 2) return out;
  var n = sh.getLastRow() - 1;
  var ids = sh.getRange(2, cols.ID, n, 1).getDisplayValues();
  var leer = function (c) { return c ? sh.getRange(2, c, n, 1).getDisplayValues() : null; };
  var an = leer(cols.Anulado), por = leer(cols.AnuladoPor), fe = leer(cols.FechaAnulacion), mo = leer(cols.MotivoAnulacion);
  for (var i = 0; i < n; i++) {
    if (String(an[i][0]).trim() === 'Si') {
      out[String(ids[i][0]).trim()] = {
        por: por ? por[i][0] : '', fecha: fe ? fe[i][0] : '', motivo: mo ? mo[i][0] : ''
      };
    }
  }
  return out;
}

/**
 * Anula un paciente. Devuelve { ok:true } o { ok:false, error:'texto para mostrar' }.
 */
function anularPaciente(id, usuario, pin, motivo, detalle) {
  id = String(id || '').trim();
  usuario = String(usuario || '');
  motivo = String(motivo || '');
  detalle = String(detalle || '').trim().substring(0, 500);

  if (!id) return { ok: false, error: 'Falta el paciente.' };
  if (!ANUL_USUARIOS[usuario]) return { ok: false, error: 'Elige quién anula.' };
  if (ANUL_MOTIVOS.indexOf(motivo) === -1) return { ok: false, error: 'Elige un motivo.' };
  if (motivo === 'Otro' && detalle.length < 5) return { ok: false, error: 'Escribe el detalle del motivo.' };

  var pinOk = anulVerificarPin_(usuario, String(pin || ''));
  if (pinOk !== true) return { ok: false, error: pinOk };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = anulHojaRegistros_();
    var cols = anulColumnas_(sh, true);
    var fila = anulBuscarFila_(sh, cols, id);
    if (!fila) return { ok: false, error: 'No encontré el paciente (ID ' + id + ').' };

    if (String(sh.getRange(fila, cols.Anulado).getDisplayValue()).trim() === 'Si') {
      return { ok: false, error: 'Este paciente ya estaba anulado.' };
    }

    var ahora = Utilities.formatDate(new Date(), ANUL_TZ, 'yyyy-MM-dd HH:mm:ss');
    var motivoTxt = motivo + (detalle ? ' — ' + detalle : '');
    sh.getRange(fila, cols.Anulado).setValue('Si');
    sh.getRange(fila, cols.AnuladoPor).setValue(usuario);
    sh.getRange(fila, cols.FechaAnulacion).setValue(ahora);
    sh.getRange(fila, cols.MotivoAnulacion).setValue(anulSeguro_(motivoTxt));

    var v = function (c) { return cols[c] ? String(sh.getRange(fila, cols[c]).getDisplayValue()) : ''; };
    anulHojaBitacora_().appendRow([
      ahora, usuario, id,
      (v('Nombres') + ' ' + v('Apellidos')).trim(),
      (v('TipoDocumento') || 'CC') + ' ' + v('CC'),
      v('Tipo'), motivo, anulSeguro_(detalle)
    ]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ===================== ADMINISTRACIÓN (desde el editor) ===================== */

/** Cifra los PIN escritos en PIN_NUEVO_RECEPCION_1 / _2 y borra el texto plano. */
function aplicarPinesNuevos() {
  var props = PropertiesService.getScriptProperties();
  var hechos = [];
  Object.keys(ANUL_USUARIOS).forEach(function (usuario) {
    var clave = ANUL_USUARIOS[usuario];
    var nuevo = props.getProperty(clave.replace('PIN_', 'PIN_NUEVO_'));
    if (nuevo == null) return;
    nuevo = String(nuevo).trim();
    if (!/^\d{4,6}$/.test(nuevo)) throw new Error('El PIN de ' + usuario + ' debe tener de 4 a 6 dígitos.');
    var sal = Utilities.getUuid();
    props.setProperty(clave, sal + ':' + anulHash_(sal, nuevo));
    props.deleteProperty(clave.replace('PIN_', 'PIN_NUEVO_'));
    CacheService.getScriptCache().remove('anul_int_' + clave);
    hechos.push(usuario);
  });
  anulHojaBitacora_(); // crea y protege la bitácora si no existe
  Logger.log(hechos.length ? 'PIN actualizado para: ' + hechos.join(', ') : 'No había PIN_NUEVO_… para aplicar.');
}

/** Quita el bloqueo por intentos fallidos (si una recepcionista quedó bloqueada). */
function quitarBloqueosPin() {
  var cache = CacheService.getScriptCache();
  Object.keys(ANUL_USUARIOS).forEach(function (u) { cache.remove('anul_int_' + ANUL_USUARIOS[u]); });
  Logger.log('Bloqueos quitados.');
}

/** Prueba rápida de configuración. */
function probarAnulacion() {
  var props = PropertiesService.getScriptProperties();
  Object.keys(ANUL_USUARIOS).forEach(function (u) {
    Logger.log(u + ': ' + (props.getProperty(ANUL_USUARIOS[u]) ? 'PIN configurado' : 'SIN PIN'));
  });
  var sh = anulHojaRegistros_();
  var cols = anulColumnas_(sh, true);
  Logger.log('Columnas de anulación en Registros: ' + ANUL_COLUMNAS.map(function (c) { return c + '=' + cols[c]; }).join(', '));
  Logger.log('Bitácora: ' + anulHojaBitacora_().getName());
  Logger.log('Pacientes anulados hoy en la hoja: ' + Object.keys(getAnulados()).length);
}

/* ===================== INTERNAS ===================== */

function anulVerificarPin_(usuario, pin) {
  var clave = ANUL_USUARIOS[usuario];
  var cache = CacheService.getScriptCache();
  var kInt = 'anul_int_' + clave;
  var intentos = Number(cache.get(kInt) || 0);
  if (intentos >= ANUL_MAX_INTENTOS) {
    return 'Demasiados intentos con el PIN de ' + usuario + '. Espera 15 minutos o pide que lo desbloqueen.';
  }
  var guardado = PropertiesService.getScriptProperties().getProperty(clave);
  if (!guardado) return usuario + ' aún no tiene PIN asignado.';
  var partes = guardado.split(':');
  if (anulHash_(partes[0], pin) === partes[1]) {
    cache.remove(kInt);
    return true;
  }
  intentos++;
  cache.put(kInt, String(intentos), ANUL_BLOQUEO_SEG);
  var quedan = ANUL_MAX_INTENTOS - intentos;
  return 'PIN incorrecto.' + (quedan > 0 ? ' Te quedan ' + quedan + ' intento(s).' : ' Quedó bloqueado 15 minutos.');
}

function anulHash_(sal, pin) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + '|' + pin, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function anulHojaRegistros_() {
  var sh = SpreadsheetApp.getActive().getSheetByName('Registros');
  if (!sh) throw new Error('No existe la hoja Registros');
  return sh;
}

/** { Nombre: columna } por nombre de encabezado. Si crear=true, agrega las columnas de anulación al final (juntas). */
function anulColumnas_(sh, crear) {
  var lastCol = sh.getLastColumn();
  var enc = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var mapa = {};
  enc.forEach(function (h, i) {
    var k = anulNorm_(h);
    if (k && mapa[k] == null) mapa[k] = i + 1;
  });
  var faltan = ANUL_COLUMNAS.filter(function (c) { return mapa[anulNorm_(c)] == null; });
  if (faltan.length && crear) {
    // Se crean las 4 juntas para poder leerlas y escribirlas en bloque.
    if (faltan.length !== ANUL_COLUMNAS.length) throw new Error('Columnas de anulación incompletas en Registros: faltan ' + faltan.join(', '));
    sh.getRange(1, lastCol + 1, 1, 4).setValues([ANUL_COLUMNAS]).setFontWeight('bold');
    ANUL_COLUMNAS.forEach(function (c, i) { mapa[anulNorm_(c)] = lastCol + 1 + i; });
  }
  var out = {};
  ['ID', 'Nombres', 'Apellidos', 'CC', 'TipoDocumento', 'Tipo'].concat(ANUL_COLUMNAS).forEach(function (c) {
    out[c] = mapa[anulNorm_(c)] || null;
  });
  if (!out.ID) throw new Error('No encontré la columna ID en Registros');
  return out;
}

function anulBuscarFila_(sh, cols, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var ids = sh.getRange(2, cols.ID, last - 1, 1).getDisplayValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]).trim() === id) return i + 2;
  }
  return 0;
}

function anulHojaBitacora_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(ANUL_HOJA_BITACORA);
  if (!sh) {
    sh = ss.insertSheet(ANUL_HOJA_BITACORA);
    sh.getRange(1, 1, 1, 8).setValues([[
      'FechaHora', 'Usuario', 'IDPaciente', 'Paciente', 'Documento', 'Tipo', 'Motivo', 'Detalle'
    ]]).setFontWeight('bold').setBackground('#10295c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setColumnWidths(1, 8, 160);
  }
  // Protección: quien la edite a mano verá una advertencia.
  if (!sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) {
    sh.protect().setDescription('Bitácora de anulaciones: no editar a mano').setWarningOnly(true);
  }
  return sh;
}

function anulNorm_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

function anulSeguro_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
