/***********************************************************************
 *  REGISTRO PÚBLICO — Servicios Grancolombiana IPS
 *  ---------------------------------------------------------------
 *  Proyecto de Apps Script INDEPENDIENTE (no va dentro del proyecto
 *  principal). Es lo único que queda expuesto a internet.
 *
 *  Lo que puede hacer:     AGREGAR registros nuevos a la hoja.
 *  Lo que NO puede hacer:  leer, modificar ni borrar pacientes.
 *
 *  Quién lo llama:
 *   - La app de tarifas (Railway), por POST, con TOKEN secreto.
 *   - La app CTA (ATS / AIM / SEI), por GET ?app=cta (igual que antes).
 *
 *  Configuración (una sola vez):
 *   Configuración del proyecto ▸ Propiedades de la secuencia de comandos:
 *     TOKEN            = una clave larga al azar (la misma que REGISTRO_TOKEN en Railway)
 *     SPREADSHEET_ID   = 1fhPJS-WythchMBsvQiTfQ7bYQfc7T92c24UwnswgGkg
 *     PERMITIR_GET_LEGADO = SI   (solo mientras se actualizan los celulares
 *                                 con la versión vieja de la app; luego NO)
 ***********************************************************************/

var TZ = 'America/Bogota';
var VERSION_AVISO_VIGENTE = 'AP-2026-11';

// Columnas que ya existen en "Registros" (se escriben por NOMBRE, no por posición).
// Las que no existan se crean al final automáticamente.
var COLUMNAS_NUEVAS = [
  'TipoDocumento', 'AutorizaDatos', 'FechaAutorizacion', 'VersionAviso',
  'AcudienteNombre', 'AcudienteTipoDoc', 'AcudienteDocumento', 'AcudienteParentesco',
  'Origen', 'FormatosPendientes', 'TokenEncuesta', 'CorreoCierre'
];

/* ===================== ENTRADAS ===================== */

function doPost(e) {
  var datos;
  try {
    datos = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'json_invalido' });
  }
  if (!tokenValido_(datos.token)) return json_({ ok: false, error: 'no_autorizado' });
  delete datos.token;

  if (datos.app === 'cta') return json_(registrarCTA_(datos));
  if (datos.app === 'consentimiento') return json_(registrarConsentimiento_(datos));
  if (datos.app === 'encuesta') return json_(registrarEncuesta_(datos));
  return json_(registrarTarifas_(datos));
}

function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  // App CTA: sigue funcionando por GET como antes.
  if (p.app === 'cta') return json_(registrarCTA_(p));
  // Versión vieja de la app de tarifas guardada en celulares (transición).
  if (p.tipo && legadoPermitido_()) {
    p.origen = 'tarifas-legado';
    return ContentService.createTextOutput(registrarTarifas_(p).ok ? 'OK' : 'ERROR');
  }
  return ContentService.createTextOutput('Servicio de registro activo');
}

/* ===================== REGISTRO APP DE TARIFAS ===================== */

function registrarTarifas_(p) {
  var v = validar_(p, { exigirAutorizacion: p.origen !== 'tarifas-legado' });
  if (!v.ok) return v;

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = hojaRegistros_();
    var cols = asegurarColumnas_(sh);
    var doc = limpiarDoc_(p.cc, p.tipoDocumento);

    if (esDuplicadoReciente_(sh, cols, doc)) return { ok: true, duplicado: true };

    var ahora = new Date();
    var fila = {
      FechaHora: Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd HH:mm:ss'),
      ID: String(ahora.getTime()) + '-' + Math.floor(Math.random() * 9000 + 1000),
      Tipo: p.tipo, Empresa: p.empresa, Nombres: p.nombres, Apellidos: p.apellidos, CC: doc,
      Licencia: p.licencia, Edad: p.edad, Examenes: p.examenes, ExamenesHechos: '',
      Estado: 'Pendiente', Institucion: p.institucion, Programa: p.programa,
      Tarifa: p.tarifa, SIGA: p.siga,
      EnviarCertificado: 'No', EnvioCertificado: '', EstadoEnvioCertificado: '',
      Correo: p.correo, Celular: p.celular,
      FechaNacimiento: p.fechaNacimiento, Genero: p.genero,
      UsaLentes: (String(p.gafas || '').toUpperCase() === 'SI') ? 'Si' : 'No',
      UsaProtectoresAuditivos: 'No',
      CiudadResidencia: p.ciudadResidencia, EstadoCivil: p.estadoCivil,
      NumeroHijos: p.numeroHijos, NivelEducativo: p.nivelEducativo,
      TipoDocumento: p.tipoDocumento || 'CC',
      AutorizaDatos: p.autorizaDatos ? 'Si' : '',
      FechaAutorizacion: p.autorizaDatos ? Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd HH:mm:ss') : '',
      VersionAviso: p.autorizaDatos ? (p.versionAviso || VERSION_AVISO_VIGENTE) : '',
      AcudienteNombre: p.acudienteNombre, AcudienteTipoDoc: p.acudienteTipoDoc,
      AcudienteDocumento: p.acudienteDocumento, AcudienteParentesco: p.acudienteParentesco,
      Origen: p.origen || 'tarifas'
    };
    escribirFila_(sh, cols, fila);
    return { ok: true, id: fila.ID };
  } finally {
    lock.releaseLock();
  }
}

/* ===================== REGISTRO APP CTA ===================== */

function registrarCTA_(p) {
  // La app CTA usa "documento" y "email" en vez de "cc" y "correo".
  var base = { cc: p.documento, nombres: p.nombres, apellidos: p.apellidos, tipoDocumento: p.tipoDocumento };
  var v = validar_(base, { exigirAutorizacion: false });
  if (!v.ok) return v;

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = libro_();
    var sh = hojaRegistros_();
    var cols = asegurarColumnas_(sh);
    var ahora = new Date();
    var fecha = Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd HH:mm:ss');
    var doc = limpiarDoc_(p.documento, p.tipoDocumento);
    if (esDuplicadoReciente_(sh, cols, doc)) return { ok: true, exito: true, duplicado: true };
    var autoriza = (p.autorizaDatos === true || p.autorizaDatos === 'true');
    var particular = (String(p.pagador || '').toLowerCase() === 'particular');

    if (particular) {
      // CTA que paga en la clínica: va al registro normal, como cualquier paciente.
      // No entra a la hoja CTA (cuenta de cobro de la Aeronáutica) ni se marca asistido:
      // recepción confirma la llegada, cobra en caja y ahí se generan los formatos.
      escribirFila_(sh, cols, {
        FechaHora: fecha,
        ID: String(ahora.getTime()) + '-' + Math.floor(Math.random() * 9000 + 1000),
        Tipo: 'CTA ' + (p.sigla || '') + ' · Particular', Empresa: 'Particular',
        Nombres: p.nombres, Apellidos: p.apellidos, CC: doc, Licencia: p.sigla,
        Edad: p.edad, Examenes: p.examenes, ExamenesHechos: '', Estado: 'Pendiente',
        // Número, igual que la app de tarifas, para que el Tablero lo cobre en caja.
        Tarifa: Number(p.valorNumero) || Number(String(p.valor || '').replace(/\D/g, '')) || '',
        EnviarCertificado: 'No', Correo: p.email, Celular: p.celular,
        UsaLentes: 'No', UsaProtectoresAuditivos: 'No',
        TipoDocumento: p.tipoDocumento || 'CC',
        AutorizaDatos: autoriza ? 'Si' : '',
        FechaAutorizacion: autoriza ? fecha : '',
        VersionAviso: autoriza ? (p.versionAviso || VERSION_AVISO_VIGENTE) : '',
        Origen: 'cta-particular'
      });
      return { ok: true, exito: true, pagador: 'particular' };
    }

    escribirFila_(sh, cols, {
      FechaHora: fecha,
      ID: String(ahora.getTime()) + '-' + Math.floor(Math.random() * 9000 + 1000),
      Tipo: p.sigla || 'CTA', Empresa: 'AERONAUTICA CIVIL',
      Nombres: p.nombres, Apellidos: p.apellidos, CC: doc, Licencia: p.sigla,
      Edad: p.edad, Examenes: p.examenes, ExamenesHechos: '', Estado: 'Pendiente',
      Tarifa: p.valor, EnviarCertificado: 'No', Correo: p.email, Celular: p.celular,
      UsaLentes: 'No', UsaProtectoresAuditivos: 'No',
      Asistio: 'Si',                       // igual que la versión anterior
      TipoDocumento: p.tipoDocumento || 'CC',
      AutorizaDatos: autoriza ? 'Si' : '',
      FechaAutorizacion: autoriza ? fecha : '',
      VersionAviso: autoriza ? (p.versionAviso || VERSION_AVISO_VIGENTE) : '',
      Origen: p.origen === 'cta-web' ? 'cta-web' : 'cta',
      FormatosPendientes: 'Si'             // el proyecto principal los genera (procesarFormatosPendientes)
    });

    var shCTA = ss.getSheetByName('CTA');
    if (shCTA) {
      shCTA.appendRow([p.fechaHoy || fecha, p.sigla || '', doc, p.nombres || '', p.apellidos || '',
        p.edad || '', p.celular || '', p.email || '', p.valor || '',
        String(p.examenes || '').replace(/\|/g, ', ')].map(seguro_));
    }
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: 'serviciosgranco@gmail.com',
      subject: 'Nuevo Registro CTA (Aeronáutica Civil) - ' + (p.sigla || '') + ' - ' + (p.nombres || '') + ' ' + (p.apellidos || ''),
      htmlBody: '<h2>Nuevo Paciente - Certificacion Aeronautica</h2>' +
        '<p><b>Grupo:</b> ' + esc_(p.sigla) + '</p>' +
        '<p><b>Documento:</b> ' + esc_(p.documento) + '</p>' +
        '<p><b>Nombres:</b> ' + esc_(p.nombres) + ' ' + esc_(p.apellidos) + '</p>' +
        '<p><b>Edad:</b> ' + esc_(p.edad) + '</p>' +
        '<p><b>Celular:</b> ' + esc_(p.celular) + '</p>' +
        '<p><b>Email:</b> ' + esc_(p.email) + '</p>' +
        '<p><b>Valor:</b> ' + esc_(p.valor) + '</p>' +
        '<p><b>Examenes:</b> ' + esc_(String(p.examenes || '').replace(/\|/g, ', ')) + '</p>'
    });
  } catch (err) { Logger.log(err); }

  return { exito: true, ok: true };
}

/* ===================== VALIDACIÓN ===================== */

var TIPOS_DOC = ['CC', 'CE', 'PA', 'TI', 'PPT', 'PE'];

function validar_(p, opciones) {
  var tipo = String(p.tipoDocumento || 'CC').toUpperCase();
  if (TIPOS_DOC.indexOf(tipo) === -1) return { ok: false, error: 'tipo_documento_invalido' };

  var doc = limpiarDoc_(p.cc, tipo);
  if (!docValido_(doc, tipo)) return { ok: false, error: 'documento_invalido' };

  if (!String(p.nombres || '').trim() || !String(p.apellidos || '').trim()) {
    return { ok: false, error: 'nombre_incompleto' };
  }
  if (opciones.exigirAutorizacion) {
    if (!p.autorizaDatos) return { ok: false, error: 'sin_autorizacion_datos' };
    if (!p.fechaNacimiento) return { ok: false, error: 'sin_fecha_nacimiento' };
    if (!p.genero) return { ok: false, error: 'sin_sexo' };
    var edad = edadDesde_(p.fechaNacimiento);
    if (edad === null || edad < 14 || edad > 100) return { ok: false, error: 'fecha_nacimiento_invalida' };
    if (edad < 18 && (!String(p.acudienteNombre || '').trim() || !String(p.acudienteDocumento || '').trim())) {
      return { ok: false, error: 'menor_sin_acudiente' };
    }
  }
  return { ok: true };
}

function limpiarDoc_(doc, tipo) {
  var s = String(doc || '').trim().toUpperCase();
  var t = String(tipo || 'CC').toUpperCase();
  // Pasaporte y PPT/PE pueden tener letras; los demás solo dígitos.
  if (t === 'PA' || t === 'PE' || t === 'PPT') return s.replace(/[^A-Z0-9]/g, '');
  return s.replace(/\D/g, '');
}

function docValido_(doc, tipo) {
  if (!doc) return false;
  if (tipo === 'CC') return /^\d{6,10}$/.test(doc) && !/^(\d)\1+$/.test(doc);
  if (tipo === 'TI') return /^\d{10,11}$/.test(doc);
  if (tipo === 'CE') return /^\d{6,10}$/.test(doc);
  return /^[A-Z0-9]{5,20}$/.test(doc);
}

function edadDesde_(fechaIso) {
  var m = String(fechaIso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  var n = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  var h = new Date();
  var e = h.getFullYear() - n.getFullYear();
  var mm = h.getMonth() - n.getMonth();
  if (mm < 0 || (mm === 0 && h.getDate() < n.getDate())) e--;
  return e;
}

/* ===================== HOJA ===================== */

function libro_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Falta la propiedad SPREADSHEET_ID');
  return SpreadsheetApp.openById(id);
}

function hojaRegistros_() {
  var sh = libro_().getSheetByName('Registros');
  if (!sh) throw new Error('No existe la hoja Registros');
  return sh;
}

/** Devuelve { NombreColumna: númeroDeColumna } y crea al final las columnas nuevas que falten. */
function asegurarColumnas_(sh) {
  var lastCol = sh.getLastColumn();
  var enc = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var mapa = {};
  // Se compara sin espacios, tildes ni mayúsculas: "Ciudad de Residencia" = "CiudadResidencia".
  enc.forEach(function (h, i) {
    var k = norm_(h);
    if (k && mapa[k] == null) mapa[k] = i + 1;
  });
  COLUMNAS_NUEVAS.forEach(function (nombre) {
    if (mapa[norm_(nombre)] == null) {
      lastCol++;
      sh.getRange(1, lastCol).setValue(nombre).setFontWeight('bold');
      mapa[norm_(nombre)] = lastCol;
    }
  });
  mapa.__total = lastCol;
  return mapa;
}

function escribirFila_(sh, cols, obj) {
  var fila = [];
  for (var i = 0; i < cols.__total; i++) fila.push('');
  Object.keys(obj).forEach(function (k) {
    var c = cols[norm_(k)];
    if (c == null) { Logger.log('Columna no encontrada: ' + k); return; }
    fila[c - 1] = seguro_(obj[k]);
  });
  sh.appendRow(fila);
}

/** Evita que un texto que empieza por = + - @ se interprete como fórmula (#ERROR!). */
function seguro_(v) {
  if (v === null || v === undefined) return '';
  var s = String(v);
  if (s.length > 2000) s = s.substring(0, 2000);
  if (/^[=+\-@]/.test(s)) return "'" + s;
  return s;
}

function esDuplicadoReciente_(sh, cols, doc) {
  var last = sh.getLastRow();
  if (last < 2 || !doc) return false;
  var n = Math.min(10, last - 1);
  var colFecha = cols[norm_('FechaHora')], colCC = cols[norm_('CC')];
  var datos = sh.getRange(last - n + 1, 1, n, Math.max(colFecha, colCC)).getValues();
  var ahora = new Date().getTime();
  for (var k = datos.length - 1; k >= 0; k--) {
    var cc = String(datos[k][colCC - 1] || '').trim();
    var f = datos[k][colFecha - 1];
    var t = (f instanceof Date) ? f.getTime() : new Date(String(f).replace(' ', 'T') + '-05:00').getTime();
    if (cc === doc && !isNaN(t) && (ahora - t) < 60000) return true;
  }
  return false;
}

/* ===================== UTILIDADES ===================== */

function tokenValido_(t) {
  var esperado = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return !!esperado && String(t || '') === esperado;
}

function legadoPermitido_() {
  return String(PropertiesService.getScriptProperties().getProperty('PERMITIR_GET_LEGADO') || '').toUpperCase() === 'SI';
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function norm_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(de|del)\b/gi, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Ejecutar una vez desde el editor para comprobar que todo está configurado. */
function probarConfiguracion() {
  var props = PropertiesService.getScriptProperties().getProperties();
  Logger.log('TOKEN configurado: ' + (props.TOKEN ? 'sí (' + props.TOKEN.length + ' caracteres)' : 'NO'));
  Logger.log('PERMITIR_GET_LEGADO: ' + (props.PERMITIR_GET_LEGADO || 'NO'));
  var sh = hojaRegistros_();
  var cols = asegurarColumnas_(sh);
  Logger.log('Hoja Registros OK. Columnas: ' + cols.__total);
  Logger.log('Validación CC 1019061173: ' + JSON.stringify(validar_({ cc: '1019061173', nombres: 'A', apellidos: 'B' }, { exigirAutorizacion: false })));
  Logger.log('Validación CC 123456 repetido/111111: ' + JSON.stringify(validar_({ cc: '111111', nombres: 'A', apellidos: 'B' }, { exigirAutorizacion: false })));
}
