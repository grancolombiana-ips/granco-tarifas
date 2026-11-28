/***********************************************************************
 *  ANULACIÓN DE PACIENTES CON BITÁCORA
 *  ---------------------------------------------------------------
 *  Reemplaza el botón "Eliminar" del Tablero. Nada se borra:
 *   - La fila del paciente queda en "Registros" marcada como anulada
 *     (Anulado, AnuladoPor, FechaAnulacion, MotivoAnulacion).
 *   - Cada anulación se agrega a la hoja "Bitácora de anulaciones",
 *     que está protegida y nunca se edita.
 *   - Los formatos en Drive no se tocan.
 *
 *  Al anular se elige quién lo hace ("Recepción 1" o "Recepción 2")
 *  y el motivo. No se pide PIN.
 ***********************************************************************/

var ANUL_USUARIOS = ['Recepción 1', 'Recepción 2'];
var ANUL_MOTIVOS = [
  'Registro duplicado',
  'Registro de prueba',
  'Datos de otro paciente',
  'El paciente desistió antes de la atención',
  'Otro'
];
var ANUL_HOJA_BITACORA = 'Bitácora de anulaciones';
var ANUL_COLUMNAS = ['Anulado', 'AnuladoPor', 'FechaAnulacion', 'MotivoAnulacion'];
var ANUL_TZ = 'America/Bogota';

/* ===================== LLAMADAS DESDE EL TABLERO ===================== */

/** Lista para la ventana de anulación (usuarios y motivos). */
function getOpcionesAnulacion() {
  return { usuarios: ANUL_USUARIOS, motivos: ANUL_MOTIVOS };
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
function anularPaciente(id, usuario, motivo, detalle) {
  id = String(id || '').trim();
  usuario = String(usuario || '');
  motivo = String(motivo || '');
  detalle = String(detalle || '').trim().substring(0, 500);

  if (!id) return { ok: false, error: 'Falta el paciente.' };
  if (ANUL_USUARIOS.indexOf(usuario) === -1) return { ok: false, error: 'Elige quién anula.' };
  if (ANUL_MOTIVOS.indexOf(motivo) === -1) return { ok: false, error: 'Elige un motivo.' };
  if (motivo === 'Otro' && detalle.length < 5) return { ok: false, error: 'Escribe el detalle del motivo.' };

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

/** Prueba rápida de configuración. */
function probarAnulacion() {
  var sh = anulHojaRegistros_();
  var cols = anulColumnas_(sh, true);
  Logger.log('Columnas de anulación en Registros: ' + ANUL_COLUMNAS.map(function (c) { return c + '=' + cols[c]; }).join(', '));
  Logger.log('Bitácora: ' + anulHojaBitacora_().getName());
  Logger.log('Pacientes anulados hoy en la hoja: ' + Object.keys(getAnulados()).length);
}

/* ===================== INTERNAS ===================== */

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
