/***********************************************************************
 *  REEMPLAZOS PARA Código.gs (proyecto principal)
 *
 *  A) doGet:  reemplazar TODA la función doGet actual (desde
 *     "function doGet(e){" hasta el "return ContentService.createTextOutput('OK')"
 *     y su "}" final) por la de abajo.
 *     - Quita los bloques repetidos.
 *     - Quita las entradas públicas (tipo, accion=extra, app=cta): ahora las
 *       atiende el proyecto "Registro público".
 *     - ?vista=audiogramas (el enlace del menú de tableros) ahora abre la
 *       lista de audiometrías pendientes; antes devolvía solo "OK".
 *
 *  B) doPost: BORRAR la función doPost (está al final de Código.gs).
 *
 *  C) actualizarAsistio: reemplazar por la versión de abajo (misma lógica,
 *     sin el bloque que nunca se ejecutaba después del return).
 ***********************************************************************/

function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var vista = String(p.vista || '');

  function pagina_(archivo, titulo) {
    return HtmlService.createHtmlOutputFromFile(archivo)
      .setTitle(titulo + ' · Grancolombiana')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  function plantilla_(t, titulo) {
    return t.evaluate()
      .setTitle(titulo + ' · Grancolombiana')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  // Mismo orden de prioridad que la versión anterior.
  if (vista === 'buscarpdf') return pagina_('BuscarPDFsUI', 'Buscar documentos por cédula');
  if (vista === 'caja') return pagina_('CajaVista', 'Caja del día');
  if (vista === 'consentimientos' && p.clave && p.clave === CLAVE_TABLERO) {
    return pagina_('consentimientos', 'Consentimientos');
  }
  if ((p.clave && p.clave === CLAVE_TABLERO) || p.tablero === CLAVE_TABLERO) {
    return pagina_('Tablero', 'Recepción');
  }

  switch (vista) {
    case 'formatos':
      return pagina_('formatos', 'Formatos del día');
    case 'menu': {
      var tMenu = HtmlService.createTemplateFromFile('menu');
      tMenu.scriptUrl = ScriptApp.getService().getUrl();
      return plantilla_(tMenu, 'Panel');
    }
    case 'tableros': {
      var tRol = HtmlService.createTemplateFromFile('tableros');
      tRol.scriptUrl = ScriptApp.getService().getUrl();
      return plantilla_(tRol, 'Tableros');
    }
    case 'otorrino': {
      var tOto = HtmlService.createTemplateFromFile('otorrino_form');
      var pac = buscarPacienteOtorrino(p.cc || '');
      tOto.paciente = pac || { nombre: '(sin datos)', documento: p.cc || '', edad: '' };
      tOto.fechaHoy = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy');
      return plantilla_(tOto, 'Otorrino');
    }
    case 'audios':
    case 'audiogramas':
      return plantilla_(HtmlService.createTemplateFromFile('audios'), 'Audiometrías pendientes');
    case 'audiograma': {
      var t = HtmlService.createTemplateFromFile('audiograma');
      var paciente = buscarPacienteAudiograma(p.cc || '');
      t.paciente = paciente || { nombre: '(sin datos)', documento: p.cc || '', edad: '' };
      t.fechaHoy = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy');
      return plantilla_(t, 'Audiograma');
    }
  }
  return ContentService.createTextOutput('OK');
}

function actualizarAsistio(id, valor) {
  var f = _buscarFila(id); if (!f) return { ok: false, msg: 'Paciente no encontrado' };
  var actual = f.sh.getRange(f.row, 26).getValue(); // Asistio
  if (String(actual) === 'Si') return { ok: true, yaEstaba: true };
  if (valor !== 'Si') return { ok: false, msg: 'La asistencia solo se puede marcar como Sí' };

  var ahora = new Date();                    // momento exacto del check-in
  f.sh.getRange(f.row, 26).setValue('Si');   // Asistio
  f.sh.getRange(f.row, 30).setValue(ahora);  // FechaAsistio
  var cc = String(f.sh.getRange(f.row, 7).getValue()).trim();
  try {
    generarFormatosPorCC(cc, ahora);
    return { ok: true, formatosGenerados: true };
  } catch (err) {
    Logger.log(err);
    // La asistencia queda confirmada; se avisa para revisar los formatos a mano.
    return { ok: true, formatosGenerados: false, errorFormatos: err.message };
  }
}
