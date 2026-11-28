/***********************************************************************
 *  CONSENTIMIENTOS — TEXTOS Y FORMATO DEL PDF (archivo COMÚN)
 *  ---------------------------------------------------------------
 *  Este MISMO archivo se pega en los dos proyectos de Apps Script:
 *    - "Granco · Registro público"   (guarda la firma del paciente)
 *    - "Grancolombiana IPS - Registros" (firma del profesional y correo)
 *  Si se cambia un texto, se cambia aquí, se sube CONSENT_VERSION y se pega
 *  en los dos proyectos y en public/js/consentimiento.js de la app.
 *
 *  Fuente de los textos (aprobados):
 *    GCI-FOR-CIN-001  Anexo 1 de GCI-PRO-CIN-001 v1.0 (27/11/2026)
 *    GCI-FOR-TOX-001  V02 (protocolo GCI-PRO-TOX-001)
 *  Adaptados a firma electrónica en dos tiempos (paciente y profesional),
 *  como trazabilidad temporal mientras la firma se hace en MedSystem.
 ***********************************************************************/

var CONSENT_VERSION = 'APP-2026-11';
var CONSENT_IPS = 'SERVICIOS GRANCOLOMBIANA IPS S.A.S.';
var CONSENT_NIT = 'NIT 830.069.567-2';

var CONSENT_FORMATOS = {
  'GCI-FOR-CIN-001': {
    titulo: 'CONSENTIMIENTO INFORMADO PARA TOMA DE MUESTRAS DE SANGRE Y ORINA',
    corto: 'Toma de muestras de sangre y orina',
    versionFormato: '1.0',
    bloques: [
      ['Procedimiento', 'Toma de sangre de una vena del brazo (venopunción) y recolección de una muestra de orina, para los exámenes de laboratorio que exige la evaluación médica aeronáutica según su clase de certificado y su edad.'],
      ['Para qué sirve', 'Los resultados ayudan al médico examinador a evaluar su estado de salud y a emitir el concepto de aptitud. Si se encuentra un valor alterado, se le informará y se le orientará para su atención.'],
      ['Riesgos', 'Dolor leve en el momento de la punción; morado (hematoma) en el sitio; mareo o desmayo; con muy poca frecuencia, inflamación de la vena (flebitis), infección o lesión de un nervio con sensación de corriente u hormigueo. Si siente corrientazo o mareo durante la toma, avísenos de inmediato.'],
      ['Alternativas', 'Si no acepta la toma, el concepto médico aeronáutico queda pendiente hasta que presente los resultados de un laboratorio de su elección.'],
      ['Confidencialidad', 'Los resultados hacen parte de su historia clínica. Al empleador solo se entrega el concepto de aptitud.']
    ],
    declaracion: 'Leí la información de este consentimiento. Entiendo que, antes de la toma, el profesional que la realiza me la explicará personalmente y resolverá mis preguntas. Sé que puedo no aceptar o retirar mi consentimiento antes de terminar el procedimiento.',
    acepta: 'ACEPTO la toma de muestras',
    noAcepta: 'NO ACEPTO la toma de muestras'
  },

  'GCI-FOR-TOX-001': {
    titulo: 'CONSENTIMIENTO INFORMADO PARA TAMIZAJE DE SUSTANCIAS PSICOACTIVAS (TOXICOLOGÍA)',
    corto: 'Toxicología (sustancias psicoactivas)',
    versionFormato: '2.0',
    pruebas: [
      'Tamizaje de sustancias psicoactivas en orina (panel multisustancias)',
      'Cadena de custodia (división y sellado de la muestra en frascos A y B)',
      'Prueba confirmatoria (GC/MS o LC-MS/MS) en el laboratorio de referencia Colcan, si el tamizaje resulta positivo'
    ],
    motivos: ['Ingreso', 'Periódico', 'Egreso', 'Post-incapacidad', 'Accidente de trabajo', 'Sospecha razonable',
      'Personal aeronáutico (RAC 67 / RAC 120)', 'Solicitud de la empresa', 'Solicitud de la escuela de aviación', 'Otro'],
    bloques: [
      ['A. Tamizaje en orina', 'Se me entregará un frasco rotulado con mis datos para recoger una muestra de orina en el baño. Antes de entrar debo dejar bolsos, chaquetas y objetos personales afuera y lavarme las manos. Al salir entregaré el frasco directamente al personal del laboratorio, que verificará la temperatura, el volumen y el aspecto de la muestra. Si la muestra no cumple estas condiciones, se me podrá pedir una segunda muestra. La muestra se analiza de inmediato con una prueba rápida que detecta metabolitos de drogas por encima de un valor de corte. El tamizaje es una prueba cualitativa y orientativa: un resultado positivo es solo presuntivo y no establece consumo, cantidad ni estado de alteración.'],
      ['B. Confirmación', 'Si el tamizaje es positivo, la orina se divide en mi presencia en dos frascos sellados que firmaré. El frasco A se envía para prueba confirmatoria al laboratorio de referencia Colcan y el frasco B se conserva sellado como contramuestra. Mientras llega la confirmación, el concepto ante la empresa queda como pendiente. Puedo solicitar que el frasco B se analice en otro laboratorio, asumiendo su costo.'],
      ['Riesgos y molestias', 'La prueba no es invasiva y no tiene riesgos para la salud. La única molestia posible es la incomodidad de recoger la muestra.'],
      ['Medicamentos', 'Algunos medicamentos, suplementos o productos pueden dar un resultado positivo en el tamizaje. Por eso declaro abajo los que he consumido en los últimos 7 días.'],
      ['Consecuencias de no realizar la prueba', 'Si no autorizo la prueba, la evaluación quedará incompleta y la IPS informará a la empresa solicitante que no se realizó por decisión del evaluado. Las consecuencias laborales de esa decisión dependen de la empresa y de su reglamento, no de la IPS.'],
      ['Uso y confidencialidad', 'Los resultados son datos sensibles, hacen parte de mi historia clínica y se tratan con reserva (Ley 23 de 1981, Ley 1581 de 2012 y Resolución 1995 de 1999). A la empresa solo se le comunica el concepto de aptitud, sin revelar la sustancia detectada (Resolución 1843 de 2025). Un resultado positivo me lo comunica el médico de forma privada. En el personal aeronáutico se reporta a la UAEAC lo que exigen el RAC 67 y el RAC 120. Las muestras negativas se descartan a los 7 días; las contramuestras de casos positivos se conservan selladas mínimo un año.']
    ],
    declaracion: 'Leí la información sobre las pruebas, su propósito, el manejo de mis resultados y las consecuencias de no realizarlas. Entiendo que, antes de la toma, el profesional me la explicará personalmente y resolverá mis preguntas, y que puedo retirar este consentimiento antes de la toma de la muestra (formato GCI-FOR-HCL-004). Certifico que la muestra que entregaré es mía y no ha sido alterada.',
    acepta: 'AUTORIZO las pruebas',
    noAcepta: 'NO AUTORIZO las pruebas'
  }
};

var CONSENT_CONFIRMA_PROF = 'Confirmo que expliqué personalmente al usuario el procedimiento, su propósito, riesgos y alternativas, que verifiqué su comprensión y resolví sus preguntas antes de iniciar.';

/** Qué consentimientos aplican según el texto de la columna Examenes. */
function consentFormatosPara_(examenes) {
  // Quita las tildes (marcas U+0300 a U+036F que deja normalize('NFD')).
  var tildes = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');
  var t = String(examenes || '').normalize('NFD').replace(tildes, '').toLowerCase();
  var out = [];
  if (/cuadro|hemat|orina|glicemia|glucosa|glicosuria|perfil|lipid|creatinina|colesterol|triglic|laborat|sangre|hemoglob/.test(t)) {
    out.push('GCI-FOR-CIN-001');
  }
  if (/toxico|psicoactiv|drogas/.test(t)) out.push('GCI-FOR-TOX-001');
  return out;
}

function consentEsc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * HTML del consentimiento listo para convertir a PDF.
 * rec: { id, formato, fechaHora, idRegistro, paciente, tipoDoc, documento, fechaNacimiento,
 *        empresa, cargo, decision ('Acepta'|'No acepta'), firmante, firmanteDoc, parentesco,
 *        motivo, medicamentos, firmaPaciente (dataURL), ip, dispositivo,
 *        profesional, profesion, registroProf, fechaHoraProf, firmaProfesional (dataURL) }
 */
function consentHtml_(rec) {
  var f = CONSENT_FORMATOS[rec.formato];
  if (!f) throw new Error('Formato de consentimiento desconocido: ' + rec.formato);
  var e = consentEsc_;
  var acepta = rec.decision === 'Acepta';
  var css = 'body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#111;margin:0;}' +
    '.enc{width:100%;border-collapse:collapse;margin-bottom:10px;}' +
    '.enc td{border:1px solid #444;padding:5px 7px;font-size:9.5pt;vertical-align:middle;}' +
    '.tit{font-weight:bold;text-align:center;font-size:11pt;}' +
    'h2{font-size:10.5pt;margin:10px 0 3px;color:#0c3b6e;}' +
    'p{margin:0 0 6px;line-height:1.35;text-align:justify;}' +
    '.dat{width:100%;border-collapse:collapse;margin:6px 0;}' +
    '.dat td{border:1px solid #999;padding:4px 6px;font-size:9.5pt;}' +
    '.dat td.k{background:#eef3f8;font-weight:bold;width:28%;}' +
    '.dec{border:2px solid #0c3b6e;padding:6px 8px;margin:8px 0;font-weight:bold;}' +
    '.fir{width:100%;border-collapse:collapse;margin-top:8px;}' +
    '.fir td{border:1px solid #999;padding:6px;vertical-align:top;width:50%;font-size:9.5pt;}' +
    '.fir img{max-height:70px;max-width:230px;display:block;margin:4px 0;}' +
    '.traz{font-size:8pt;color:#444;margin-top:8px;border-top:1px solid #bbb;padding-top:4px;}' +
    '.pend{color:#b45309;font-weight:bold;}';

  var h = '<html><head><meta charset="utf-8"><style>' + css + '</style></head><body>';
  h += '<table class="enc"><tr><td rowspan="2" style="width:30%;text-align:center"><b>' + e(CONSENT_IPS) + '</b><br>' + e(CONSENT_NIT) + '</td>' +
    '<td class="tit" colspan="2">' + e(f.titulo) + '</td></tr>' +
    '<tr><td>Código: <b>' + e(rec.formato) + '</b> · Versión ' + e(f.versionFormato) + '</td>' +
    '<td>Texto: ' + e(CONSENT_VERSION) + ' · Consentimiento n.º ' + e(rec.id) + '</td></tr></table>';

  h += '<table class="dat">' +
    '<tr><td class="k">Nombre completo</td><td>' + e(rec.paciente) + '</td></tr>' +
    '<tr><td class="k">Tipo y n.º de documento</td><td>' + e(rec.tipoDoc) + ' ' + e(rec.documento) + '</td></tr>' +
    (rec.fechaNacimiento ? '<tr><td class="k">Fecha de nacimiento</td><td>' + e(rec.fechaNacimiento) + '</td></tr>' : '') +
    (rec.empresa ? '<tr><td class="k">Empresa / institución</td><td>' + e(rec.empresa) + '</td></tr>' : '') +
    '<tr><td class="k">Fecha y hora de la firma del usuario</td><td>' + e(rec.fechaHora) + '</td></tr>' +
    (rec.formato === 'GCI-FOR-TOX-001' ? '<tr><td class="k">Motivo de la prueba</td><td>' + e(rec.motivo || '') + '</td></tr>' : '') +
    '</table>';

  if (f.pruebas) {
    h += '<h2>Pruebas objeto del consentimiento</h2><p>' + f.pruebas.map(function (x) { return '☑ ' + e(x); }).join('<br>') + '</p>';
  }
  f.bloques.forEach(function (b) { h += '<h2>' + e(b[0]) + '</h2><p>' + e(b[1]) + '</p>'; });
  if (rec.formato === 'GCI-FOR-TOX-001') {
    h += '<table class="dat"><tr><td class="k">Medicamentos, suplementos o productos de los últimos 7 días</td><td>' + e(rec.medicamentos || 'Ninguno') + '</td></tr></table>';
  }
  h += '<h2>Declaración</h2><p>' + e(f.declaracion) + '</p>';
  h += '<div class="dec">' + (acepta ? '☑ ' + e(f.acepta) + ' &nbsp;&nbsp; ☐ ' + e(f.noAcepta)
                                     : '☐ ' + e(f.acepta) + ' &nbsp;&nbsp; ☑ ' + e(f.noAcepta)) + '</div>';

  var firmaPac = rec.firmaPaciente ? '<img src="' + rec.firmaPaciente + '">' : '<i>(sin firma)</i>';
  var quien = rec.parentesco ? (e(rec.firmante) + ' — ' + e(rec.parentesco) + ' del usuario menor de edad<br>Doc.: ' + e(rec.firmanteDoc))
                             : (e(rec.firmante || rec.paciente) + '<br>Doc.: ' + e(rec.tipoDoc) + ' ' + e(rec.documento));
  var prof = rec.profesional
    ? '<img src="' + rec.firmaProfesional + '">' + e(rec.profesional) + '<br>' + e(rec.profesion) + (rec.registroProf ? ' · Reg. ' + e(rec.registroProf) : '') +
      '<br>Fecha y hora: ' + e(rec.fechaHoraProf) + '<br><span style="font-size:8.5pt">' + e(CONSENT_CONFIRMA_PROF) + '</span>'
    : '<span class="pend">Pendiente: el profesional confirma la explicación y firma antes de iniciar el procedimiento.</span>';
  h += '<table class="fir"><tr><td><b>Firma del ' + (rec.parentesco ? 'representante' : 'usuario') + '</b>' + firmaPac + quien + '</td>' +
    '<td><b>Profesional que informa</b>' + prof + '</td></tr></table>';

  h += '<div class="traz">Firma electrónica (Ley 527 de 1999; Decreto 1074 de 2015). Registro de atención: ' + e(rec.idRegistro) +
    ' · Usuario firmó desde: ' + e(rec.origenFirma || 'app de registro') + (rec.ip ? ' · IP ' + e(rec.ip) : '') +
    (rec.dispositivo ? ' · ' + e(String(rec.dispositivo).slice(0, 120)) : '') +
    '. La huella SHA-256 de este PDF queda registrada en la hoja Consentimientos para verificar que no se modifique. ' +
    'Revocatoria o disentimiento: formato GCI-FOR-HCL-004. Este documento hace parte de la historia clínica.</div>';
  return h + '</body></html>';
}

/** PDF (Blob) a partir del registro. */
function consentPdf_(rec, nombreArchivo) {
  var html = consentHtml_(rec);
  return Utilities.newBlob(html, 'text/html', 'c.html').getAs('application/pdf').setName(nombreArchivo);
}

/** Huella SHA-256 (hex) de un Blob. */
function consentHash_(blob) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, blob.getBytes());
  return b.map(function (x) { return ('0' + (x & 0xff).toString(16)).slice(-2); }).join('');
}

/** Valida una firma en formato dataURL PNG (tamaño razonable). */
function consentFirmaValida_(dataUrl) {
  var s = String(dataUrl || '');
  return /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length > 800 && s.length < 400000;
}

/** Hoja "Consentimientos" (la crea si no existe) y mapa de columnas. */
var CONSENT_COLS = ['IDConsentimiento', 'FechaHora', 'IDRegistro', 'Formato', 'VersionTexto', 'Documento', 'Paciente',
  'Decision', 'Firmante', 'Parentesco', 'Motivo', 'Medicamentos', 'OrigenFirma', 'IP', 'Dispositivo',
  'FirmaPacienteID', 'PdfPacienteID', 'HashPaciente', 'Estado', 'Profesional', 'Profesion', 'RegistroProf',
  'FechaHoraProf', 'FirmaProfID', 'PdfFinalID', 'HashFinal'];

function consentHoja_(ss) {
  var sh = ss.getSheetByName('Consentimientos');
  if (!sh) {
    sh = ss.insertSheet('Consentimientos');
    sh.getRange(1, 1, 1, CONSENT_COLS.length).setValues([CONSENT_COLS]).setFontWeight('bold')
      .setBackground('#10295c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.protect().setDescription('Consentimientos: no editar a mano').setWarningOnly(true);
  }
  return sh;
}

function consentCol_(nombre) { return CONSENT_COLS.indexOf(nombre) + 1; }

/** Carpeta de Drive "Consentimientos informados/AAAA-MM" (la crea si no existe). */
function consentCarpeta_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CONSENT_FOLDER_ID');
  var raiz;
  if (id) {
    raiz = DriveApp.getFolderById(id);
  } else {
    var it = DriveApp.getFoldersByName('Consentimientos informados');
    raiz = it.hasNext() ? it.next() : DriveApp.createFolder('Consentimientos informados');
    props.setProperty('CONSENT_FOLDER_ID', raiz.getId());
  }
  var mes = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM');
  var it2 = raiz.getFoldersByName(mes);
  return it2.hasNext() ? it2.next() : raiz.createFolder(mes);
}

function consentLimpiar_(s, max) {
  return String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().substring(0, max || 300);
}
