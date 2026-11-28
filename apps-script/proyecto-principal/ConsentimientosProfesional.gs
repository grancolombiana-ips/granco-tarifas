/***********************************************************************
 *  CONSENTIMIENTOS (profesional) + CORREO DE CIERRE CON ENCUESTA
 *  ---------------------------------------------------------------
 *  Proyecto principal. Necesita también Consentimientos_comun.gs.
 *
 *  1) Página  ?vista=consentimientos&clave=<CLAVE_TABLERO>  (computadores de la IPS)
 *     - Lista los consentimientos que el paciente firmó en su celular y
 *       que faltan por confirmar. El profesional elige su nombre, marca
 *       "expliqué y resolví dudas" y firma → PDF final con las dos firmas.
 *     - Lista los pacientes de hoy que necesitan consentimiento y no lo han
 *       firmado: se puede firmar ahí mismo (paciente y profesional).
 *  2) enviarCorreosCierre(): todos los días a las 3:00 p. m. envía a cada
 *     paciente atendido hoy UN correo con sus exámenes, sus consentimientos
 *     en PDF y el enlace a la encuesta de satisfacción.
 *
 *  Profesionales: hoja "Profesionales consentimiento" (se crea con la bacterióloga
 *  Karen Gabriela Ronderos, Reg. 1000688312, para los dos formatos)
 *     Nombre | Profesión | Registro | Formatos (vacío = todos) | Activo (Si/No)
 ***********************************************************************/

var CPROF_TZ = 'America/Bogota';
var CPROF_HOJA_PROF = 'Profesionales consentimiento';
var CPROF_URL_ENCUESTA = 'https://granco-tarifas-production.up.railway.app/encuesta';
var CPROF_REMITENTE = 'Servicios Grancolombiana IPS';
// Profesional que informa y firma los dos consentimientos (toma de muestras y toxicología).
// Para agregar otra persona, se agrega una fila en la hoja "Profesionales consentimiento".
var CPROF_PROFESIONAL_BASE = { nombre: 'Karen Gabriela Ronderos', profesion: 'Bacterióloga', registro: '1000688312' };

/* ===================== PÁGINA DEL PROFESIONAL ===================== */

/** Datos para la página: profesionales, consentimientos por confirmar y pacientes sin firmar (hoy). */
function cprofDatosPagina() {
  var ss = SpreadsheetApp.getActive();
  var hoy = Utilities.formatDate(new Date(), CPROF_TZ, 'yyyy-MM-dd');
  var hoja = consentHoja_(ss);
  var porConfirmar = [], completos = [], firmados = {};
  var last = hoja.getLastRow();
  if (last >= 2) {
    var n = Math.min(400, last - 1);
    var v = hoja.getRange(last - n + 1, 1, n, CONSENT_COLS.length).getDisplayValues();
    v.forEach(function (r) {
      var o = {};
      CONSENT_COLS.forEach(function (c, i) { o[c] = r[i]; });
      if (String(o.FechaHora).slice(0, 10) !== hoy) return;
      firmados[o.IDRegistro + '|' + o.Formato] = true;
      var item = { id: o.IDConsentimiento, hora: String(o.FechaHora).slice(11, 16), paciente: o.Paciente,
        documento: o.Documento, formato: o.Formato, nombreFormato: CONSENT_FORMATOS[o.Formato] ? CONSENT_FORMATOS[o.Formato].corto : o.Formato,
        decision: o.Decision, firmante: o.Firmante, parentesco: o.Parentesco, motivo: o.Motivo, medicamentos: o.Medicamentos,
        profesional: o.Profesional, horaProf: String(o.FechaHoraProf).slice(11, 16) };
      if (o.PdfFinalID) completos.push(item); else porConfirmar.push(item);
    });
  }

  var sinFirmar = [];
  cprofRegistrosDeHoy_().forEach(function (r) {
    consentFormatosPara_(r.examenes).forEach(function (f) {
      if (firmados[r.id + '|' + f]) return;
      sinFirmar.push({ idRegistro: r.id, paciente: r.paciente, documento: r.documento, formato: f,
        nombreFormato: CONSENT_FORMATOS[f].corto, asistio: r.asistio, menor: r.menor, acudiente: r.acudiente });
    });
  });

  return {
    hoy: hoy, profesionales: cprofProfesionales_(), porConfirmar: porConfirmar, completos: completos, sinFirmar: sinFirmar,
    textos: CONSENT_FORMATOS, confirmaProf: CONSENT_CONFIRMA_PROF
  };
}

/** El profesional confirma un consentimiento firmado por el paciente en su celular. */
function cprofConfirmar(idConsentimiento, nombreProfesional, firmaProfesional, explicado) {
  if (explicado !== true) throw new Error('Debe confirmar que explicó el procedimiento y resolvió las dudas.');
  if (!consentFirmaValida_(firmaProfesional)) throw new Error('Falta la firma del profesional.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActive();
    var hoja = consentHoja_(ss);
    var fila = cprofBuscarConsent_(hoja, idConsentimiento);
    if (!fila) throw new Error('No encontré el consentimiento ' + idConsentimiento);
    var o = cprofLeerFila_(hoja, fila);
    if (o.PdfFinalID) return { ok: true, yaEstaba: true };
    var prof = cprofProfesional_(nombreProfesional, o.Formato);

    var firmaPac = cprofDataUrlDeArchivo_(o.FirmaPacienteID);
    var reg = cprofRegistroPorId_(o.IDRegistro) || {};
    var rec = cprofRec_(o, reg, firmaPac);
    return cprofCerrar_(hoja, fila, rec, prof, firmaProfesional, DriveApp.getFileById(o.PdfPacienteID).getParents().next());
  } finally {
    lock.releaseLock();
  }
}

/** Firma completa en el computador de la IPS (paciente sin celular o que no firmó al registrarse). */
function cprofFirmarEnSitio(d) {
  d = d || {};
  if (!CONSENT_FORMATOS[d.formato]) throw new Error('Formato inválido');
  if (d.decision !== 'Acepta' && d.decision !== 'No acepta') throw new Error('Falta la decisión del paciente.');
  if (!consentFirmaValida_(d.firmaPaciente)) throw new Error('Falta la firma del paciente.');
  if (d.explicado !== true) throw new Error('Debe confirmar que explicó el procedimiento y resolvió las dudas.');
  if (!consentFirmaValida_(d.firmaProfesional)) throw new Error('Falta la firma del profesional.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActive();
    var hoja = consentHoja_(ss);
    var reg = cprofRegistroPorId_(d.idRegistro);
    if (!reg) throw new Error('No encontré el registro del paciente.');
    if (consentFormatosPara_(reg.examenes).indexOf(d.formato) < 0) throw new Error('Este consentimiento no aplica a los exámenes del paciente.');
    if (cprofExiste_(hoja, d.idRegistro, d.formato)) throw new Error('Este paciente ya tiene ese consentimiento hoy. Actualice la página.');
    var prof = cprofProfesional_(d.profesional, d.formato);
    var ahora = new Date();
    var o = {
      IDConsentimiento: 'CI-' + Utilities.formatDate(ahora, CPROF_TZ, 'yyyyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100),
      FechaHora: Utilities.formatDate(ahora, CPROF_TZ, 'yyyy-MM-dd HH:mm:ss'),
      IDRegistro: reg.id, Formato: d.formato, VersionTexto: CONSENT_VERSION, Documento: reg.documento,
      Paciente: reg.paciente, Decision: d.decision,
      Firmante: reg.menor ? reg.acudiente : reg.paciente, Parentesco: reg.menor ? (reg.parentesco || 'Representante') : '',
      Motivo: d.formato === 'GCI-FOR-TOX-001' ? consentLimpiar_(d.motivo, 120) : '',
      Medicamentos: d.formato === 'GCI-FOR-TOX-001' ? (consentLimpiar_(d.medicamentos, 400) || 'Ninguno') : '',
      OrigenFirma: 'equipo de la IPS (firma presencial)', IP: '', Dispositivo: ''
    };
    var carpeta = consentCarpeta_();
    var base = o.Documento + '_' + o.Formato + '_' + o.IDConsentimiento;
    var png = Utilities.newBlob(Utilities.base64Decode(d.firmaPaciente.split(',')[1]), 'image/png', base + '_firma.png');
    o.FirmaPacienteID = carpeta.createFile(png).getId();
    o.Estado = 'Firmado en sitio';
    hoja.appendRow(CONSENT_COLS.map(function (c) { return cprofSeguro_(o[c] || ''); }));
    var fila = hoja.getLastRow();
    var rec = cprofRec_(o, reg, d.firmaPaciente);
    return cprofCerrar_(hoja, fila, rec, prof, d.firmaProfesional, carpeta);
  } finally {
    lock.releaseLock();
  }
}

/** Enlace para ver el PDF (solo desde la cuenta de la IPS). */
function cprofUrlPdf(idConsentimiento) {
  var hoja = consentHoja_(SpreadsheetApp.getActive());
  var fila = cprofBuscarConsent_(hoja, idConsentimiento);
  if (!fila) return '';
  var o = cprofLeerFila_(hoja, fila);
  var id = o.PdfFinalID || o.PdfPacienteID;
  return id ? 'https://drive.google.com/file/d/' + id + '/view' : '';
}

/* ===================== CORREO DE CIERRE (3:00 p. m.) ===================== */

function enviarCorreosCierre() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var ss = SpreadsheetApp.getActive();
    var sh = ss.getSheetByName('Registros');
    var cols = cprofColumnas_(sh, ['TokenEncuesta', 'CorreoCierre']);
    var hoy = Utilities.formatDate(new Date(), CPROF_TZ, 'yyyy-MM-dd');
    var pdfs = cprofPdfsDeHoy_(ss, hoy);
    var last = sh.getLastRow();
    if (last < 2) return;
    var n = Math.min(400, last - 1), ini = last - n + 1;
    var v = sh.getRange(ini, 1, n, sh.getLastColumn()).getValues();
    var enviados = 0, omitidos = 0;
    for (var i = 0; i < v.length; i++) {
      var r = v[i];
      var g = function (c) { return cols[c] ? r[cols[c] - 1] : ''; };
      if (String(g('Asistio')) !== 'Si') continue;
      var fa = g('FechaAsistio');
      if (!cprofEsFecha_(fa) || Utilities.formatDate(fa, CPROF_TZ, 'yyyy-MM-dd') !== hoy) continue;
      if (String(g('CorreoCierre'))) continue;
      if (String(g('Anulado')).toLowerCase() === 'si') continue;
      var correo = String(g('Correo') || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) { omitidos++; continue; }
      if (MailApp.getRemainingDailyQuota() < 3) { Logger.log('Cuota de correo agotada: los pacientes que faltan quedan sin correo de cierre hoy.'); break; }

      var id = String(g('ID'));
      var token = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
      var nombre = String(g('Nombres') || '').trim().split(' ')[0];
      var examenes = String(g('Examenes') || '').split('|').map(function (x) { return x.trim(); }).filter(String);
      var adj = (pdfs[id] || []).map(function (fid) { try { return DriveApp.getFileById(fid).getBlob(); } catch (e) { return null; } }).filter(Boolean);
      var enlace = CPROF_URL_ENCUESTA + '?id=' + encodeURIComponent(id) + '&t=' + token;
      try {
        MailApp.sendEmail({
          to: correo,
          subject: 'Gracias por tu visita · Servicios Grancolombiana IPS',
          htmlBody: cprofHtmlCorreo_(nombre, examenes, adj.length, enlace),
          body: 'Hola ' + nombre + '. Exámenes realizados hoy: ' + examenes.join(', ') + '. Encuesta: ' + enlace,
          attachments: adj,
          name: CPROF_REMITENTE
        });
        sh.getRange(ini + i, cols.TokenEncuesta).setValue(token);
        sh.getRange(ini + i, cols.CorreoCierre).setValue(Utilities.formatDate(new Date(), CPROF_TZ, 'yyyy-MM-dd HH:mm') + ' · ' + adj.length + ' PDF');
        enviados++;
      } catch (err) {
        sh.getRange(ini + i, cols.CorreoCierre).setValue('ERROR: ' + String(err.message || err).slice(0, 120));
      }
    }
    Logger.log('Correos de cierre enviados: ' + enviados + ' · sin correo válido: ' + omitidos);
  } finally {
    lock.releaseLock();
  }
}

/** Ejecutar UNA vez: programa el correo de cierre todos los días a las 3:00 p. m. */
function instalarDisparadorCorreoCierre() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'enviarCorreosCierre') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('enviarCorreosCierre').timeBased().everyDays(1).atHour(15).nearMinute(0).inTimezone(CPROF_TZ).create();
  Logger.log('Listo: enviarCorreosCierre quedará corriendo todos los días entre 3:00 y 3:15 p. m.');
}

/** Ejecutar desde el editor: muestra qué se enviaría hoy, SIN enviar nada. */
function probarCorreoCierre() {
  var ss = SpreadsheetApp.getActive();
  consentHoja_(ss); cprofProfesionales_();
  var sh = ss.getSheetByName('Registros');
  var cols = cprofColumnas_(sh, ['TokenEncuesta', 'CorreoCierre']);
  var hoy = Utilities.formatDate(new Date(), CPROF_TZ, 'yyyy-MM-dd');
  var pdfs = cprofPdfsDeHoy_(ss, hoy);
  var regs = cprofRegistrosDeHoy_().filter(function (r) { return r.asistio === 'Si'; });
  Logger.log('Atendidos hoy: ' + regs.length + ' · con PDF de consentimiento: ' + Object.keys(pdfs).length +
    ' · cuota de correo restante: ' + MailApp.getRemainingDailyQuota() + ' · columnas TokenEncuesta=' + cols.TokenEncuesta + ', CorreoCierre=' + cols.CorreoCierre);
  regs.slice(0, 5).forEach(function (r) {
    Logger.log('- ' + r.paciente + ' · correo ' + (r.correo ? 'sí' : 'NO') + ' · PDFs ' + ((pdfs[r.id] || []).length) + ' · ya enviado: ' + (r.correoCierre ? 'sí' : 'no'));
  });
}

/* ===================== INTERNAS ===================== */

function cprofHtmlCorreo_(nombre, examenes, nPdf, enlace) {
  var e = consentEsc_;
  var lista = examenes.length ? examenes.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') : '<li>Valoración médica</li>';
  return '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">' +
    '<div style="background:#10295c;color:#fff;padding:18px 22px;border-radius:12px 12px 0 0">' +
    '<div style="font-size:13px;opacity:.85">Servicios Grancolombiana IPS</div>' +
    '<div style="font-size:20px;font-weight:bold;margin-top:4px">¡Gracias por tu visita, ' + e(nombre) + '! ✈️</div></div>' +
    '<div style="border:1px solid #e5e7eb;border-top:0;padding:20px 22px;border-radius:0 0 12px 12px">' +
    '<p style="margin:0 0 8px"><b>Exámenes y valoraciones de hoy</b></p><ul style="margin:0 0 16px;padding-left:20px">' + lista + '</ul>' +
    (nPdf ? '<p style="margin:0 0 16px">Adjuntamos ' + (nPdf === 1 ? 'tu consentimiento informado firmado' : 'tus ' + nPdf + ' consentimientos informados firmados') +
      ' en PDF. Guárdalos: son tu copia.</p>' : '') +
    '<p style="margin:0 0 6px"><b>¿Cómo te atendimos?</b> Son 6 preguntas, menos de un minuto. Tu opinión nos ayuda a mejorar.</p>' +
    '<p style="text-align:center;margin:18px 0"><a href="' + e(enlace) + '" style="background:#f59e0b;color:#111;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;display:inline-block">Responder la encuesta</a></p>' +
    '<p style="font-size:12px;color:#6b7280;margin:16px 0 0">Los resultados y certificados se entregan por los canales habituales de la IPS. ' +
    'Si tienes una queja, sugerencia o felicitación puedes escribirla en la encuesta o responder este correo. ' +
    'Tus datos se tratan conforme a la Ley 1581 de 2012 y a nuestra política de privacidad.</p></div></div>';
}

/** { IDRegistro: [pdfId, ...] } con el PDF final (o el del paciente si falta la firma del profesional). */
function cprofPdfsDeHoy_(ss, hoy) {
  var hoja = consentHoja_(ss);
  var out = {};
  var last = hoja.getLastRow();
  if (last < 2) return out;
  var n = Math.min(600, last - 1);
  var v = hoja.getRange(last - n + 1, 1, n, CONSENT_COLS.length).getDisplayValues();
  var ci = function (c) { return consentCol_(c) - 1; };
  v.forEach(function (r) {
    if (String(r[ci('FechaHora')]).slice(0, 10) !== hoy) return;
    var id = r[ci('PdfFinalID')] || r[ci('PdfPacienteID')];
    if (!id) return;
    (out[r[ci('IDRegistro')]] = out[r[ci('IDRegistro')]] || []).push(id);
  });
  return out;
}

function cprofRegistrosDeHoy_() {
  var sh = SpreadsheetApp.getActive().getSheetByName('Registros');
  var cols = cprofColumnas_(sh, []);
  var hoy = Utilities.formatDate(new Date(), CPROF_TZ, 'yyyy-MM-dd');
  var last = sh.getLastRow();
  if (last < 2) return [];
  var n = Math.min(300, last - 1);
  var v = sh.getRange(last - n + 1, 1, n, sh.getLastColumn()).getValues();
  var out = [];
  v.forEach(function (r) {
    var o = cprofObjReg_(r, cols);
    if (o.fecha !== hoy || o.anulado) return;
    out.push(o);
  });
  return out;
}

function cprofRegistroPorId_(id) {
  var sh = SpreadsheetApp.getActive().getSheetByName('Registros');
  var cols = cprofColumnas_(sh, []);
  var last = sh.getLastRow();
  if (last < 2) return null;
  var n = Math.min(800, last - 1);
  var ids = sh.getRange(last - n + 1, cols.ID, n, 1).getDisplayValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]).trim() === String(id)) {
      return cprofObjReg_(sh.getRange(last - n + 1 + i, 1, 1, sh.getLastColumn()).getValues()[0], cols);
    }
  }
  return null;
}

function cprofObjReg_(r, cols) {
  var g = function (c) { return cols[c] ? r[cols[c] - 1] : ''; };
  var f = g('FechaHora');
  var fecha = cprofEsFecha_(f) ? Utilities.formatDate(f, CPROF_TZ, 'yyyy-MM-dd') : String(f || '').slice(0, 10);
  var acud = String(g('AcudienteNombre') || '').trim();
  return {
    id: String(g('ID')).trim(), fecha: fecha,
    paciente: (String(g('Nombres') || '') + ' ' + String(g('Apellidos') || '')).trim(),
    documento: String(g('CC') || '').trim(), tipoDoc: String(g('TipoDocumento') || 'CC'),
    fechaNacimiento: cprofEsFecha_(g('FechaNacimiento')) ? Utilities.formatDate(g('FechaNacimiento'), CPROF_TZ, 'yyyy-MM-dd') : String(g('FechaNacimiento') || ''),
    empresa: String(g('Empresa') || g('Institucion') || ''),
    examenes: String(g('Examenes') || ''), asistio: String(g('Asistio') || ''),
    correo: String(g('Correo') || ''), correoCierre: String(g('CorreoCierre') || ''),
    anulado: String(g('Anulado') || '').toLowerCase() === 'si',
    menor: !!acud, acudiente: acud, parentesco: String(g('AcudienteParentesco') || ''),
    acudienteDoc: (String(g('AcudienteTipoDoc') || '') + ' ' + String(g('AcudienteDocumento') || '')).trim()
  };
}

/** Mapa de columnas de Registros por nombre. Crea al final las de 'crear' si faltan. */
function cprofColumnas_(sh, crear) {
  var lastCol = sh.getLastColumn();
  var enc = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var mapa = {};
  enc.forEach(function (h, i) { var k = anulNorm_(h); if (k && mapa[k] == null) mapa[k] = i + 1; });
  (crear || []).forEach(function (c) {
    if (mapa[anulNorm_(c)] == null) { lastCol++; sh.getRange(1, lastCol).setValue(c).setFontWeight('bold'); mapa[anulNorm_(c)] = lastCol; }
  });
  var out = {};
  ['ID', 'FechaHora', 'Tipo', 'Empresa', 'Institucion', 'Nombres', 'Apellidos', 'CC', 'TipoDocumento', 'FechaNacimiento',
   'Examenes', 'Asistio', 'FechaAsistio', 'Correo', 'Anulado', 'AcudienteNombre', 'AcudienteTipoDoc', 'AcudienteDocumento',
   'AcudienteParentesco', 'TokenEncuesta', 'CorreoCierre'].forEach(function (c) { out[c] = mapa[anulNorm_(c)] || null; });
  if (!out.ID) throw new Error('No encontré la columna ID en Registros');
  return out;
}

function cprofRec_(o, reg, firmaPac) {
  return {
    id: o.IDConsentimiento, formato: o.Formato, fechaHora: o.FechaHora, idRegistro: o.IDRegistro,
    paciente: o.Paciente, tipoDoc: reg.tipoDoc || 'CC', documento: o.Documento,
    fechaNacimiento: reg.fechaNacimiento || '', empresa: reg.empresa || '', decision: o.Decision,
    firmante: o.Parentesco ? o.Firmante : '', parentesco: o.Parentesco,
    firmanteDoc: o.Parentesco ? (reg.acudienteDoc || '') : '',
    motivo: o.Motivo, medicamentos: o.Medicamentos, firmaPaciente: firmaPac,
    origenFirma: o.OrigenFirma, ip: o.IP, dispositivo: o.Dispositivo
  };
}

function cprofCerrar_(hoja, fila, rec, prof, firmaProfesional, carpeta) {
  var ahora = new Date();
  rec.profesional = prof.nombre; rec.profesion = prof.profesion; rec.registroProf = prof.registro;
  rec.fechaHoraProf = Utilities.formatDate(ahora, CPROF_TZ, 'yyyy-MM-dd HH:mm:ss');
  rec.firmaProfesional = firmaProfesional;
  var base = rec.documento + '_' + rec.formato + '_' + rec.id;
  var png = Utilities.newBlob(Utilities.base64Decode(firmaProfesional.split(',')[1]), 'image/png', base + '_firma_prof.png');
  var idFirmaProf = carpeta.createFile(png).getId();
  var pdf = consentPdf_(rec, base + '_FINAL.pdf');
  var archivo = carpeta.createFile(pdf);
  var hash = consentHash_(pdf);
  var set = function (c, val) { hoja.getRange(fila, consentCol_(c)).setValue(cprofSeguro_(val)); };
  set('Estado', rec.decision === 'Acepta' ? 'Completo' : 'Completo - no acepta');
  set('Profesional', prof.nombre); set('Profesion', prof.profesion); set('RegistroProf', prof.registro);
  set('FechaHoraProf', rec.fechaHoraProf); set('FirmaProfID', idFirmaProf);
  set('PdfFinalID', archivo.getId()); set('HashFinal', hash);
  return { ok: true, id: rec.id, url: 'https://drive.google.com/file/d/' + archivo.getId() + '/view' };
}

function cprofProfesionales_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(CPROF_HOJA_PROF);
  if (!sh) {
    sh = ss.insertSheet(CPROF_HOJA_PROF);
    sh.getRange(1, 1, 1, 5).setValues([['Nombre', 'Profesión', 'Registro', 'Formatos', 'Activo']])
      .setFontWeight('bold').setBackground('#10295c').setFontColor('#ffffff');
    sh.getRange(2, 1, 1, 5).setValues([[CPROF_PROFESIONAL_BASE.nombre, CPROF_PROFESIONAL_BASE.profesion,
      CPROF_PROFESIONAL_BASE.registro, 'GCI-FOR-CIN-001, GCI-FOR-TOX-001', 'Si']]);
    sh.getRange(2, 3).setNumberFormat('@').setValue(CPROF_PROFESIONAL_BASE.registro);
    sh.setFrozenRows(1);
    sh.setColumnWidths(1, 5, 220);
  }
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getDisplayValues()
    .filter(function (r) { return r[0] && String(r[4]).trim().toLowerCase() !== 'no'; })
    .map(function (r) { return { nombre: r[0].trim(), profesion: r[1].trim(), registro: r[2].trim(), formatos: r[3].trim() }; });
}

function cprofProfesional_(nombre, formato) {
  var p = cprofProfesionales_().filter(function (x) { return x.nombre === String(nombre || '').trim(); })[0];
  if (!p) throw new Error('Seleccione un profesional de la lista.');
  if (p.formatos && p.formatos.indexOf(formato) < 0) throw new Error(p.nombre + ' no está habilitado(a) para el formato ' + formato + '.');
  return p;
}

function cprofBuscarConsent_(hoja, id) {
  var last = hoja.getLastRow();
  if (last < 2) return 0;
  var ids = hoja.getRange(2, 1, last - 1, 1).getDisplayValues();
  for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

function cprofExiste_(hoja, idRegistro, formato) {
  var last = hoja.getLastRow();
  if (last < 2) return false;
  var n = Math.min(600, last - 1);
  var v = hoja.getRange(last - n + 1, 1, n, CONSENT_COLS.length).getDisplayValues();
  var a = consentCol_('IDRegistro') - 1, b = consentCol_('Formato') - 1;
  return v.some(function (r) { return String(r[a]) === String(idRegistro) && r[b] === formato; });
}

function cprofLeerFila_(hoja, fila) {
  var r = hoja.getRange(fila, 1, 1, CONSENT_COLS.length).getDisplayValues()[0];
  var o = {};
  CONSENT_COLS.forEach(function (c, i) { o[c] = r[i]; });
  return o;
}

function cprofDataUrlDeArchivo_(id) {
  if (!id) return '';
  var b = DriveApp.getFileById(id).getBlob();
  return 'data:image/png;base64,' + Utilities.base64Encode(b.getBytes());
}

function cprofEsFecha_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }

function cprofSeguro_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
