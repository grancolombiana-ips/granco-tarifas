/***********************************************************************
 *  CONSENTIMIENTOS Y ENCUESTA — parte pública (proyecto "Registro público")
 *  ---------------------------------------------------------------
 *  Necesita también el archivo Consentimientos_comun.gs en este proyecto.
 *
 *  doPost recibe (siempre con TOKEN, desde el servidor de Railway):
 *    app:'consentimiento'  → guarda la firma del paciente (PNG + PDF en Drive
 *                            y una fila en la hoja "Consentimientos").
 *    app:'encuesta'        → guarda la encuesta de satisfacción (una por atención).
 *
 *  Este proyecto solo AGREGA: no puede leer historias ni modificar pacientes.
 *  Para validar, lee únicamente las columnas ID, CC, Examenes, FechaHora y
 *  TokenEncuesta de las últimas filas de "Registros".
 ***********************************************************************/

var CONSENT_HORAS_VALIDEZ = 18;          // se puede firmar hasta 18 h después del registro
var ENCUESTA_DIAS_VALIDEZ = 15;          // el enlace de la encuesta vale 15 días
var ENCUESTA_HOJA = 'Encuesta satisfacción';
var ENCUESTA_COLS = ['FechaHora', 'IDRegistro', 'Documento', 'Paciente', 'Tipo', 'FechaAtencion',
  'Experiencia', 'Recomendaria', 'TiempoAtencion', 'TratoPersonal', 'ClaridadInformacion',
  'InstalacionesLimpieza', 'TipoComentario', 'Comentario'];

/** Busca la fila de un registro por ID en las últimas 600 filas. */
function buscarRegistro_(id) {
  id = String(id || '').trim();
  if (!/^\d{10,15}-\d{4}$/.test(id)) return null;
  var sh = hojaRegistros_();
  var cols = asegurarColumnas_(sh);
  var last = sh.getLastRow();
  if (last < 2) return null;
  var n = Math.min(600, last - 1);
  var colId = cols[norm_('ID')];
  var ids = sh.getRange(last - n + 1, colId, n, 1).getValues();
  for (var k = ids.length - 1; k >= 0; k--) {
    if (String(ids[k][0]).trim() === id) {
      var fila = last - n + 1 + k;
      var vals = sh.getRange(fila, 1, 1, cols.__total).getValues()[0];
      var get = function (nombre) { var c = cols[norm_(nombre)]; return c ? vals[c - 1] : ''; };
      return { sh: sh, cols: cols, fila: fila, get: get };
    }
  }
  return null;
}

function fechaDe_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? null : v;
  var t = new Date(String(v || '').replace(' ', 'T') + '-05:00');
  return isNaN(t.getTime()) ? null : t;
}

/* ===================== CONSENTIMIENTO (firma del paciente) ===================== */

function registrarConsentimiento_(p) {
  var formato = String(p.formato || '');
  if (!CONSENT_FORMATOS[formato]) return { ok: false, error: 'formato_invalido' };
  if (p.decision !== 'Acepta' && p.decision !== 'No acepta') return { ok: false, error: 'decision_invalida' };
  if (!consentFirmaValida_(p.firma)) return { ok: false, error: 'firma_invalida' };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var r = buscarRegistro_(p.idRegistro);
    if (!r) return { ok: false, error: 'registro_no_encontrado' };
    var doc = String(r.get('CC') || '').trim();
    if (!doc || doc !== limpiarDoc_(p.cc, r.get('TipoDocumento') || 'CC')) return { ok: false, error: 'documento_no_coincide' };
    var fReg = fechaDe_(r.get('FechaHora'));
    if (!fReg || (Date.now() - fReg.getTime()) > CONSENT_HORAS_VALIDEZ * 3600000) return { ok: false, error: 'registro_vencido' };
    if (consentFormatosPara_(r.get('Examenes')).indexOf(formato) < 0) return { ok: false, error: 'formato_no_aplica' };
    if (String(r.get('Anulado') || '').toLowerCase() === 'si') return { ok: false, error: 'registro_anulado' };

    var ss = libro_();
    var hoja = consentHoja_(ss);
    if (consentYaExiste_(hoja, p.idRegistro, formato)) return { ok: true, duplicado: true };

    var ahora = new Date();
    var menor = !!String(r.get('AcudienteNombre') || '').trim();
    var rec = {
      id: 'CI-' + Utilities.formatDate(ahora, TZ, 'yyyyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100),
      formato: formato,
      fechaHora: Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd HH:mm:ss'),
      idRegistro: String(p.idRegistro),
      paciente: (String(r.get('Nombres') || '') + ' ' + String(r.get('Apellidos') || '')).trim(),
      tipoDoc: String(r.get('TipoDocumento') || 'CC'),
      documento: doc,
      fechaNacimiento: String(r.get('FechaNacimiento') || ''),
      empresa: String(r.get('Empresa') || r.get('Institucion') || ''),
      decision: p.decision,
      firmante: menor ? String(r.get('AcudienteNombre')) : '',
      firmanteDoc: menor ? (String(r.get('AcudienteTipoDoc') || '') + ' ' + String(r.get('AcudienteDocumento') || '')).trim() : '',
      parentesco: menor ? String(r.get('AcudienteParentesco') || 'Representante') : '',
      motivo: formato === 'GCI-FOR-TOX-001' ? motivoValido_(p.motivo) : '',
      medicamentos: formato === 'GCI-FOR-TOX-001' ? (consentLimpiar_(p.medicamentos, 400) || 'Ninguno') : '',
      firmaPaciente: p.firma,
      origenFirma: 'app de registro (celular del usuario)',
      ip: consentLimpiar_(p.ip, 60),
      dispositivo: consentLimpiar_(p.dispositivo, 200)
    };

    var carpeta = consentCarpeta_();
    var base = rec.documento + '_' + formato + '_' + rec.id;
    var png = Utilities.newBlob(Utilities.base64Decode(rec.firmaPaciente.split(',')[1]), 'image/png', base + '_firma.png');
    var archivoFirma = carpeta.createFile(png);
    var pdf = consentPdf_(rec, base + '_usuario.pdf');
    var archivoPdf = carpeta.createFile(pdf);
    var hash = consentHash_(pdf);

    var fila = {};
    fila.IDConsentimiento = rec.id; fila.FechaHora = rec.fechaHora; fila.IDRegistro = rec.idRegistro;
    fila.Formato = formato; fila.VersionTexto = CONSENT_VERSION; fila.Documento = rec.documento;
    fila.Paciente = rec.paciente; fila.Decision = rec.decision;
    fila.Firmante = rec.firmante || rec.paciente; fila.Parentesco = rec.parentesco;
    fila.Motivo = rec.motivo; fila.Medicamentos = rec.medicamentos;
    fila.OrigenFirma = rec.origenFirma; fila.IP = rec.ip; fila.Dispositivo = rec.dispositivo;
    fila.FirmaPacienteID = archivoFirma.getId(); fila.PdfPacienteID = archivoPdf.getId(); fila.HashPaciente = hash;
    fila.Estado = rec.decision === 'Acepta' ? 'Pendiente profesional' : 'No acepta - pendiente profesional';
    hoja.appendRow(CONSENT_COLS.map(function (c) { return seguro_(fila[c] || ''); }));
    return { ok: true, id: rec.id };
  } finally {
    lock.releaseLock();
  }
}

function motivoValido_(m) {
  m = String(m || '').trim();
  var lista = CONSENT_FORMATOS['GCI-FOR-TOX-001'].motivos;
  if (lista.indexOf(m) >= 0) return m;
  if (/^Otro: /.test(m)) return consentLimpiar_(m, 120);
  return 'Solicitud de la escuela de aviación';
}

function consentYaExiste_(hoja, idRegistro, formato) {
  var last = hoja.getLastRow();
  if (last < 2) return false;
  var n = Math.min(800, last - 1);
  var c1 = consentCol_('IDRegistro'), c2 = consentCol_('Formato');
  var v = hoja.getRange(last - n + 1, 1, n, Math.max(c1, c2)).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][c1 - 1]) === String(idRegistro) && String(v[i][c2 - 1]) === formato) return true;
  }
  return false;
}

/* ===================== ENCUESTA DE SATISFACCIÓN ===================== */

var ENC_OPC = {
  experiencia: ['Muy buena', 'Buena', 'Regular', 'Mala', 'Muy mala'],
  recomendaria: ['Definitivamente sí', 'Probablemente sí', 'Probablemente no', 'Definitivamente no'],
  claridad: ['Sí', 'En parte', 'No'],
  tipoComentario: ['', 'Felicitación', 'Sugerencia', 'Queja o reclamo']
};

function registrarEncuesta_(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var r = buscarRegistro_(p.id);
    if (!r) return { ok: false, error: 'enlace_invalido' };
    var tok = String(r.get('TokenEncuesta') || '');
    if (!tok || tok !== String(p.t || '')) return { ok: false, error: 'enlace_invalido' };
    var fAt = fechaDe_(r.get('FechaAsistio')) || fechaDe_(r.get('FechaHora'));
    if (fAt && (Date.now() - fAt.getTime()) > ENCUESTA_DIAS_VALIDEZ * 86400000) return { ok: false, error: 'enlace_vencido' };

    var ss = libro_();
    var sh = ss.getSheetByName(ENCUESTA_HOJA);
    if (!sh) {
      sh = ss.insertSheet(ENCUESTA_HOJA);
      sh.getRange(1, 1, 1, ENCUESTA_COLS.length).setValues([ENCUESTA_COLS]).setFontWeight('bold')
        .setBackground('#10295c').setFontColor('#ffffff');
      sh.setFrozenRows(1);
    }
    var last = sh.getLastRow();
    if (last >= 2) {
      var n = Math.min(1500, last - 1);
      var ids = sh.getRange(last - n + 1, 2, n, 1).getValues();
      for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(p.id)) return { ok: true, duplicado: true };
    }

    var escala = function (v) { v = parseInt(v, 10); return (v >= 1 && v <= 5) ? v : ''; };
    var opc = function (v, lista) { return lista.indexOf(String(v || '')) >= 0 ? String(v) : ''; };
    var fila = {
      FechaHora: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'),
      IDRegistro: String(p.id), Documento: String(r.get('CC') || ''),
      Paciente: (String(r.get('Nombres') || '') + ' ' + String(r.get('Apellidos') || '')).trim(),
      Tipo: String(r.get('Tipo') || ''),
      FechaAtencion: fAt ? Utilities.formatDate(fAt, TZ, 'yyyy-MM-dd') : '',
      Experiencia: opc(p.experiencia, ENC_OPC.experiencia),
      Recomendaria: opc(p.recomendaria, ENC_OPC.recomendaria),
      TiempoAtencion: escala(p.tiempo), TratoPersonal: escala(p.trato),
      ClaridadInformacion: opc(p.claridad, ENC_OPC.claridad),
      InstalacionesLimpieza: escala(p.instalaciones),
      TipoComentario: opc(p.tipoComentario, ENC_OPC.tipoComentario),
      Comentario: consentLimpiar_(p.comentario, 1500)
    };
    if (!fila.Experiencia || !fila.Recomendaria) return { ok: false, error: 'faltan_respuestas' };
    sh.appendRow(ENCUESTA_COLS.map(function (c) { return seguro_(fila[c]); }));

    if (fila.TipoComentario === 'Queja o reclamo' || fila.Experiencia === 'Mala' || fila.Experiencia === 'Muy mala') {
      avisarPqrs_(fila);
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function avisarPqrs_(f) {
  try {
    var para = PropertiesService.getScriptProperties().getProperty('PQRS_CORREO') || Session.getEffectiveUser().getEmail();
    var cuerpo = 'Se recibió una encuesta que requiere gestión como PQRS.\n\n' +
      'Paciente: ' + f.Paciente + ' (' + f.Documento + ')\nFecha de atención: ' + f.FechaAtencion +
      '\nExperiencia: ' + f.Experiencia + '\nRecomendaría: ' + f.Recomendaria +
      '\nTipo de comentario: ' + (f.TipoComentario || '-') + '\nComentario: ' + (f.Comentario || '-') +
      '\n\nRegistrar en el procedimiento de PQRS y responder dentro de los términos.';
    MailApp.sendEmail(para, 'PQRS desde encuesta de satisfacción · ' + f.Paciente, cuerpo);
  } catch (e) {
    Logger.log('No se pudo enviar aviso PQRS: ' + e);
  }
}

/** Ejecutar una vez desde el editor: crea las hojas/carpeta y pide los permisos de Drive. */
function probarConsentimientos() {
  var ss = libro_();
  consentHoja_(ss);
  var carpeta = consentCarpeta_();
  Logger.log('Carpeta de consentimientos: ' + carpeta.getName() + ' (OK)');
  var rec = {
    id: 'CI-PRUEBA', formato: 'GCI-FOR-TOX-001', fechaHora: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'),
    idRegistro: 'PRUEBA', paciente: 'PACIENTE DE PRUEBA', tipoDoc: 'CC', documento: '0',
    decision: 'Acepta', motivo: 'Solicitud de la escuela de aviación', medicamentos: 'Ninguno', firmaPaciente: ''
  };
  var pdf = consentPdf_(rec, 'PRUEBA_consentimiento.pdf');
  Logger.log('PDF de prueba generado: ' + pdf.getBytes().length + ' bytes, hash ' + consentHash_(pdf).slice(0, 12) + '… (no se guardó)');
  Logger.log('Formatos para "Cuadro Hemático|Toxicología": ' + consentFormatosPara_('Cuadro Hemático|Toxicología').join(', '));
}
