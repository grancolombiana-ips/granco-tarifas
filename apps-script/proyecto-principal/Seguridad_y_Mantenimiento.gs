/***********************************************************************
 *  SEGURIDAD Y MANTENIMIENTO — Proyecto principal
 *  Pegar como archivo NUEVO del proyecto principal (Seguridad_y_Mantenimiento.gs).
 *
 *  Contiene:
 *   1) diagnosticoDuplicados()      — dice qué versión de las funciones repetidas está activa
 *   2) apagarBorradosAutomaticos()  — quita los disparadores que borran registros
 *   3) setupTriggers()              — NUEVA versión: ya no instala borrados
 *   4) procesarFormatosPendientes() — genera los formatos de los registros CTA
 *   5) instalarDisparadorFormatos() — lo programa cada 5 minutos
 *
 *  IMPORTANTE: borrar la función setupTriggers() vieja del archivo de
 *  mantenimiento (la que incluye eliminarNoAsistentes y eliminarDuplicados),
 *  para que no queden dos con el mismo nombre.
 ***********************************************************************/

/* ═══════════ 1) DIAGNÓSTICO DE FUNCIONES REPETIDAS ═══════════
   Apps Script usa la ÚLTIMA definición que carga cuando hay dos funciones
   o variables con el mismo nombre en archivos distintos. Ejecutar esta
   función (▶) y leer el registro de ejecución. */
function diagnosticoDuplicados() {
  var PLANTILLA_NUEVA = '1nH6DJbN7BEvM98EzvolE0dtR9HHu_K8SkknGXPIC_rM'; // archivo con generarFormatosPorCC(cc, fechaAsistio)
  var PLANTILLA_VIEJA = '16g0OYflZmhm7LrkvC0t9W-s7hLKc9pblMIX5F2EVylQ'; // archivo "VERSIÓN 2" con setupCarpetas()

  Logger.log('── Formatos de especialistas ──');
  if (PLANTILLAS.cardiologia === PLANTILLA_NUEVA) {
    Logger.log('✅ Activo: el archivo NUEVO (generarFormatosPorCC con fecha de asistencia).');
  } else if (PLANTILLAS.cardiologia === PLANTILLA_VIEJA) {
    Logger.log('⚠️ Activo: el archivo VIEJO ("VERSIÓN 2"). Se están usando plantillas antiguas.');
  } else {
    Logger.log('? PLANTILLAS.cardiologia = ' + PLANTILLAS.cardiologia);
  }
  Logger.log('CARPETAS.oftalmologia = ' + CARPETAS.oftalmologia +
    (CARPETAS.oftalmologia === '1jzwNkQkY-R5rigM13IN87ukpgCeVZslS' ? ' (archivo nuevo)' : ' (archivo viejo)'));
  Logger.log('generarFormatosPorCC recibe ' + generarFormatosPorCC.length + ' parámetro(s) (el nuevo recibe 2).');

  Logger.log('── Caja ──');
  var cobro = registrarCobro.toString();
  if (cobro.indexOf('hojaCaja_') > -1) {
    Logger.log('✅ registrarCobro activo: versión de 9 columnas (la que usa la hoja Caja desde el 14/07/2026).');
  } else {
    Logger.log('⚠️ registrarCobro activo: versión de 7 columnas (cajaHoja_). No coincide con la hoja actual.');
  }
  Logger.log('getResumenCaja lee ' + (getResumenCaja.toString().indexOf('last-1,9') > -1 ? '9 columnas ✅' : '7 columnas ⚠️'));
}

/* ═══════════ 2) APAGAR BORRADOS AUTOMÁTICOS ═══════════
   Ejecutar UNA vez (▶). Quita los disparadores de eliminarNoAsistentes
   y eliminarDuplicados. Las funciones siguen existiendo pero ya no se
   ejecutan solas. Los demás disparadores (backup, archivo histórico,
   cierre de oftalmología, limpieza de formatos) no se tocan. */
function apagarBorradosAutomaticos() {
  var APAGAR = ['eliminarNoAsistentes', 'eliminarDuplicados'];
  var quitados = 0;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (APAGAR.indexOf(t.getHandlerFunction()) > -1) {
      ScriptApp.deleteTrigger(t);
      quitados++;
    }
  });
  Logger.log('Disparadores de borrado quitados: ' + quitados);
  ScriptApp.getProjectTriggers().forEach(function (t) {
    Logger.log('Sigue activo: ' + t.getHandlerFunction());
  });
}

/* ═══════════ 3) setupTriggers (NUEVA) ═══════════
   Igual que antes, pero sin los borrados automáticos. */
function setupTriggers() {
  var FUNCIONES_A_CREAR = [
    { fn: 'backupSemanal',     tipo: 'semanal', dia: ScriptApp.WeekDay.MONDAY, hora: 2 },
    { fn: 'archivarHistorico', tipo: 'semanal', dia: ScriptApp.WeekDay.MONDAY, hora: 3 }
  ];
  var NOMBRES = FUNCIONES_A_CREAR.map(function (c) { return c.fn; })
    .concat(['eliminarNoAsistentes', 'eliminarDuplicados']);
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (NOMBRES.indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
  FUNCIONES_A_CREAR.forEach(function (cfg) {
    ScriptApp.newTrigger(cfg.fn).timeBased().onWeekDay(cfg.dia).atHour(cfg.hora).create();
  });
  Logger.log('setupTriggers: backup y archivo histórico instalados (sin borrados automáticos).');
}

/* ═══════════ 4) FORMATOS PENDIENTES (registros CTA) ═══════════
   El proyecto "Registro público" ya no puede llamar a generarFormatosPorCC
   (vive en este proyecto), así que marca la columna FormatosPendientes = "Si".
   Esta función los genera y deja constancia. */
function procesarFormatosPendientes() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    var sh = hoja_();
    var last = sh.getLastRow();
    if (last < 2) return;
    var enc = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var colPend = enc.indexOf('FormatosPendientes') + 1;
    var colCC = enc.indexOf('CC') + 1;
    if (colPend < 1 || colCC < 1) return;

    var desde = Math.max(2, last - 300 + 1); // los pendientes siempre están al final
    var n = last - desde + 1;
    var pend = sh.getRange(desde, colPend, n, 1).getValues();
    var ccs = sh.getRange(desde, colCC, n, 1).getValues();
    for (var i = 0; i < n; i++) {
      if (String(pend[i][0]) !== 'Si') continue;
      var cc = String(ccs[i][0] || '').trim();
      var celda = sh.getRange(desde + i, colPend);
      try {
        generarFormatosPorCC(cc, new Date());
        celda.setValue('Generados ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'));
      } catch (err) {
        celda.setValue('Error: ' + err.message);
        Logger.log('Formatos CC ' + cc + ': ' + err);
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/* ═══════════ 5) PROGRAMAR LOS FORMATOS PENDIENTES ═══════════
   Ejecutar UNA vez (▶). */
function instalarDisparadorFormatos() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'procesarFormatosPendientes') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('procesarFormatosPendientes').timeBased().everyMinutes(5).create();
  Logger.log('procesarFormatosPendientes programado cada 5 minutos.');
}
