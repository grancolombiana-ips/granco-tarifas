/* ====================================================================
 * cumplimiento.js — Servicios Grancolombiana IPS
 * Agrega a los 4 formularios de la app (Primera vez, Renovación, FAA, Otros):
 *   - Tipo de documento validado (CC, CE, PA, TI, PPT, PE)
 *   - Sexo y fecha de nacimiento obligatorios (identificación correcta)
 *   - Datos del acudiente cuando el paciente es menor de 18 años
 *   - Autorización de tratamiento de datos (Ley 1581 de 2012), registrada con versión
 *   - Envío seguro por POST a /api/registro, con confirmación real de guardado
 * Se carga al final de index.html y no cambia el diseño de la app.
 * ==================================================================== */
(function () {
  'use strict';

  var VERSION_AVISO = 'AP-2026-11';

  var FORMULARIOS = {
    pv:    { boton: 'pvConfirmContact', error: 'pvContactErr', fecha: 'pvFecha', funcion: 'pvConfirmContact' },
    rv:    { boton: 'rvConfirmEmpresa', error: 'rvDatosErr',   fecha: 'rvFecha', funcion: 'rvConfirmEmpresa' },
    faa:   { boton: 'faaConfirm',       error: 'faaErr',       fecha: null,      funcion: 'faaConfirm' },
    otros: { boton: 'otrosConfirm',     error: 'otrosErr',     fecha: null,      funcion: 'otrosConfirm' }
  };

  var TIPOS_DOC = [
    ['CC', 'Cédula de ciudadanía'], ['CE', 'Cédula de extranjería'], ['PA', 'Pasaporte'],
    ['TI', 'Tarjeta de identidad'], ['PPT', 'Permiso por Protección Temporal'], ['PE', 'Permiso Especial de Permanencia']
  ];

  var IDENT = {}; // datos validados por formulario, se agregan al registro al enviarlo

  /* ---------------- utilidades ---------------- */
  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (html != null) n.innerHTML = html;
    return n;
  }
  function edadDesde(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var n = new Date(+m[1], +m[2] - 1, +m[3]), h = new Date();
    var e = h.getFullYear() - n.getFullYear(), d = h.getMonth() - n.getMonth();
    if (d < 0 || (d === 0 && h.getDate() < n.getDate())) e--;
    return e;
  }
  function limpiarDoc(v, tipo) {
    var s = String(v || '').trim().toUpperCase();
    return (tipo === 'PA' || tipo === 'PPT' || tipo === 'PE') ? s.replace(/[^A-Z0-9]/g, '') : s.replace(/\D/g, '');
  }
  function docValido(doc, tipo) {
    if (!doc) return false;
    if (tipo === 'CC') return /^\d{6,10}$/.test(doc) && !/^(\d)\1+$/.test(doc);
    if (tipo === 'TI') return /^\d{10,11}$/.test(doc);
    if (tipo === 'CE') return /^\d{6,10}$/.test(doc);
    return /^[A-Z0-9]{5,20}$/.test(doc);
  }
  // Quita caracteres que podrían inyectar código en el resumen de la página.
  function sanear(id) {
    var i = $(id);
    if (i) i.value = i.value.replace(/[<>"'`&]/g, '').replace(/\s+/g, ' ').trim();
  }
  function fechaDe(p) {
    var f = FORMULARIOS[p].fecha ? $(FORMULARIOS[p].fecha) : $(p + 'FechaNac');
    return f ? f.value : '';
  }

  /* ---------------- estilos mínimos ---------------- */
  var css = '' +
    '.gc-lbl{font-size:12px;color:#5a6678;margin:8px 0 4px;display:block;font-weight:600;}' +
    '.gc-acud{background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:12px;margin:10px 0;display:none;}' +
    '.gc-acud.on{display:block;}' +
    '.gc-acud .t{font-size:13px;font-weight:700;color:#9a3412;margin-bottom:6px;}' +
    '.gc-consent{display:flex;gap:10px;align-items:flex-start;background:#f0f6fc;border:1px solid #c9dcf0;border-radius:10px;padding:12px;margin:12px 0;font-size:12.5px;line-height:1.5;color:#1a2330;text-align:left;}' +
    '.gc-consent input{width:20px;height:20px;flex:none;margin-top:2px;accent-color:#0c3b6e;}' +
    '.gc-consent a{color:#0c3b6e;font-weight:700;}' +
    '.gc-banner{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;border-radius:12px;padding:14px 16px;font-size:14px;box-shadow:0 6px 24px rgba(0,0,0,.18);display:none;}' +
    '.gc-banner.err{background:#fef2f2;border:2px solid #f87171;color:#991b1b;display:block;}' +
    '.gc-banner.ok{background:#f0fdf4;border:2px solid #4ade80;color:#166534;display:block;}' +
    '.gc-banner button{margin-top:8px;border:0;border-radius:8px;padding:8px 14px;background:#991b1b;color:#fff;font-weight:700;cursor:pointer;}';
  document.head.appendChild(el('style', {}, css));

  /* ---------------- campos nuevos en cada formulario ---------------- */
  function opcionesTipoDoc() {
    return TIPOS_DOC.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('');
  }

  function prepararFormulario(p) {
    var cc = $(p + 'CC');
    if (!cc || $(p + 'TipoDoc')) return;

    // Tipo de documento, antes del número
    var tipo = el('select', { id: p + 'TipoDoc', class: 'empresa-select', 'aria-label': 'Tipo de documento' }, opcionesTipoDoc());
    cc.parentNode.insertBefore(tipo, cc);
    cc.setAttribute('placeholder', 'Número de documento');
    tipo.addEventListener('change', function () {
      cc.setAttribute('inputmode', /^(PA|PPT|PE)$/.test(tipo.value) ? 'text' : 'numeric');
    });

    // Sexo, después del número
    var sexo = el('select', { id: p + 'Sexo', class: 'empresa-select', 'aria-label': 'Sexo' },
      '<option value="">— Sexo —</option><option>Femenino</option><option>Masculino</option><option>Indeterminado / Intersexual</option>');
    cc.parentNode.insertBefore(sexo, cc.nextSibling);

    // Fecha de nacimiento: FAA y Otros no la tenían
    var ancla = sexo;
    if (!FORMULARIOS[p].fecha) {
      var lbl = el('label', { class: 'gc-lbl', for: p + 'FechaNac' }, 'Fecha de nacimiento');
      var f = el('input', { type: 'date', id: p + 'FechaNac', max: new Date().toISOString().slice(0, 10) });
      ancla.parentNode.insertBefore(lbl, ancla.nextSibling);
      lbl.parentNode.insertBefore(f, lbl.nextSibling);
      ancla = f;
    } else if (p === 'pv') {
      // En Primera vez la fecha no tenía etiqueta y se confundía con la fecha del examen.
      var fe = $(FORMULARIOS[p].fecha);
      if (fe) {
        fe.parentNode.insertBefore(el('label', { class: 'gc-lbl', for: fe.id }, 'Fecha de nacimiento'), fe);
        fe.setAttribute('max', new Date().toISOString().slice(0, 10));
      }
    }

    // Acudiente (se muestra solo si es menor de edad)
    var acud = el('div', { id: p + 'Acudiente', class: 'gc-acud' },
      '<div class="t">El paciente es menor de 18 años: datos del padre, madre o representante legal</div>' +
      '<input type="text" id="' + p + 'AcudNombre" placeholder="Nombre completo del acudiente" />' +
      '<select id="' + p + 'AcudTipoDoc" class="empresa-select">' + opcionesTipoDoc() + '</select>' +
      '<input type="text" id="' + p + 'AcudDoc" placeholder="Documento del acudiente" />' +
      '<select id="' + p + 'AcudParentesco" class="empresa-select"><option value="">— Parentesco —</option>' +
      '<option>Madre</option><option>Padre</option><option>Representante legal</option></select>');
    ancla.parentNode.insertBefore(acud, ancla.nextSibling);

    var revisarMenor = function () {
      var e = edadDesde(fechaDe(p));
      if (e === null && p === 'pv' && typeof PV !== 'undefined') e = Number(PV.edad) || null;
      acud.classList.toggle('on', e !== null && e < 18);
    };
    var fechaInput = FORMULARIOS[p].fecha ? $(FORMULARIOS[p].fecha) : $(p + 'FechaNac');
    if (fechaInput) fechaInput.addEventListener('change', revisarMenor);
    // RV pide la fecha en un paso anterior: se revisa al mostrar este paso.
    cc.addEventListener('focus', revisarMenor);
    setTimeout(revisarMenor, 0);

    // Autorización de datos, justo antes del botón de enviar
    var boton = document.querySelector('[onclick="' + FORMULARIOS[p].boton + '()"]');
    if (boton) {
      var c = el('label', { class: 'gc-consent' },
        '<input type="checkbox" id="' + p + 'Autoriza" />' +
        '<span>Autorizo a <b>Servicios Grancolombiana IPS S.A.S.</b> (NIT 830.069.567-2) para tratar mis datos ' +
        'personales, incluidos mis datos de salud, con el fin de prestarme el servicio, expedir mis certificados ' +
        'y enviarme mis resultados, según su <a href="/privacidad" target="_blank" rel="noopener">aviso de privacidad y ' +
        'política de tratamiento de datos</a> (Ley 1581 de 2012). Las preguntas sobre datos sensibles son de respuesta ' +
        'facultativa, salvo las necesarias para el examen.</span>');
      boton.parentNode.insertBefore(c, boton);
    }
  }

  /* ---------------- validación antes de cada envío ---------------- */
  function mostrarError(p, msg) {
    var e = $(FORMULARIOS[p].error);
    if (e) { e.textContent = msg; e.style.display = 'block'; e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else alert(msg);
  }

  function validar(p) {
    var tipo = ($(p + 'TipoDoc') || {}).value || 'CC';
    var doc = limpiarDoc(($(p + 'CC') || {}).value, tipo);
    if (!docValido(doc, tipo)) {
      return 'Revisa el número de documento: ' + (tipo === 'CC' ? 'la cédula debe tener entre 6 y 10 dígitos.' : 'el formato no es válido para ' + tipo + '.');
    }
    if (tipo === 'CC' && /^3\d{9}$/.test(doc)) {
      if (!confirm('El número ' + doc + ' parece un celular. ¿Es realmente tu número de cédula?')) return 'Corrige el número de documento.';
    }
    var sexo = ($(p + 'Sexo') || {}).value;
    if (!sexo) return 'Selecciona tu sexo (dato obligatorio para la historia clínica).';
    var fecha = fechaDe(p);
    var edad = edadDesde(fecha);
    if (edad === null) return 'Ingresa tu fecha de nacimiento.';
    if (edad < 14 || edad > 100) return 'Revisa tu fecha de nacimiento.';
    var acud = {};
    if (edad < 18) {
      $(p + 'Acudiente').classList.add('on');
      acud = {
        acudienteNombre: ($(p + 'AcudNombre').value || '').replace(/[<>"'`&]/g, '').trim(),
        acudienteTipoDoc: $(p + 'AcudTipoDoc').value,
        acudienteDocumento: limpiarDoc($(p + 'AcudDoc').value, $(p + 'AcudTipoDoc').value),
        acudienteParentesco: $(p + 'AcudParentesco').value
      };
      if (!acud.acudienteNombre || !acud.acudienteDocumento || !acud.acudienteParentesco) {
        return 'Como eres menor de edad, completa los datos de tu padre, madre o representante legal.';
      }
    }
    if (!($(p + 'Autoriza') || {}).checked) return 'Debes leer y aceptar la autorización de tratamiento de datos para continuar.';

    $(p + 'CC').value = doc; // el formulario original guarda el número ya limpio
    IDENT[p] = Object.assign({
      tipoDocumento: tipo, genero: sexo, fechaNacimiento: fecha,
      autorizaDatos: true, versionAviso: VERSION_AVISO
    }, acud);
    return null;
  }

  function envolver(p) {
    var nombre = FORMULARIOS[p].funcion;
    var original = window[nombre];
    if (typeof original !== 'function') return;
    window[nombre] = function () {
      ['Nombres', 'Apellidos', 'Correo', 'Celular', 'Ciudad', 'Siga'].forEach(function (c) { sanear(p + c); });
      if (p === 'otros') sanear('otrosExamen');
      // Primero se validan los campos originales (nombre, celular…) con la función de siempre,
      // pero solo después de validar identidad y autorización.
      var err = validar(p);
      if (err) { mostrarError(p, err); return; }
      return original.apply(this, arguments);
    };
  }

  /* ---------------- envío seguro ---------------- */
  function prefijoDe(d) {
    var t = String(d.tipo || '');
    if (t === 'Examen FAA') return 'faa';
    if (t === 'Otros') return 'otros';
    if (t.indexOf('Primera vez') > -1 || t.indexOf('Vencido') === 0) return 'pv';
    return 'rv';
  }

  function extrasDe(p) {
    var v = function (id) { var n = $(p + id); return n ? n.value.trim() : ''; };
    return {
      ciudadResidencia: v('Ciudad'), estadoCivil: v('EstadoCivil'),
      numeroHijos: v('Hijos'), nivelEducativo: v('NivelEducativo')
    };
  }

  var banner = el('div', { class: 'gc-banner', role: 'alert' });
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(banner); });
  if (document.body) document.body.appendChild(banner);

  var MENSAJES = {
    documento_invalido: 'el número de documento no es válido',
    sin_autorizacion_datos: 'falta la autorización de datos',
    sin_fecha_nacimiento: 'falta la fecha de nacimiento',
    menor_sin_acudiente: 'faltan los datos del acudiente',
    demasiados_intentos: 'se hicieron demasiados intentos; espera unos minutos',
    sin_conexion_hoja: 'no hubo conexión con el sistema',
    servidor_no_configurado: 'el sistema está en mantenimiento'
  };

  function enviar(d, intento) {
    return fetch('/api/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (res) {
        if (res && res.ok) {
          banner.className = 'gc-banner ok';
          banner.innerHTML = '✅ Tu registro quedó guardado. Te esperamos en la sede.';
          setTimeout(function () { banner.className = 'gc-banner'; }, 5000);
          // Avisa a js/consentimiento.js para mostrar los exámenes y los consentimientos a firmar.
          if (res.id) {
            try { document.dispatchEvent(new CustomEvent('gc:registrado', { detail: { id: res.id, datos: d } })); } catch (e) {}
          }
          return res;
        }
        throw new Error((res && MENSAJES[res.error]) || (res && res.error) || 'error desconocido');
      })
      .catch(function (err) {
        if ((intento || 0) < 1 && /conexi|Failed to fetch|NetworkError/i.test(err.message)) {
          return new Promise(function (ok) { setTimeout(ok, 2500); }).then(function () { return enviar(d, 1); });
        }
        banner.className = 'gc-banner err';
        banner.innerHTML = '⚠️ <b>Tu registro NO quedó guardado</b> (' + String(err.message).replace(/[<>]/g, '') + ').<br>' +
          'Puedes intentarlo de nuevo o mostrar esta pantalla en recepción.<br>';
        var b = el('button', { type: 'button' }, 'Intentar de nuevo');
        b.onclick = function () { banner.className = 'gc-banner'; enviar(d, 0); };
        banner.appendChild(b);
        return { ok: false };
      });
  }

  // Reemplaza el envío anterior (GET con los datos en la dirección y sin confirmación).
  window.enviarSheets = function (d) {
    var p = prefijoDe(d);
    var datos = Object.assign({}, d, extrasDe(p), IDENT[p] || {});
    return enviar(datos, 0);
  };
  // Los datos adicionales ya viajan en el mismo registro.
  window.enviarDatosAdicionales = function () {};

  /* ---------------- acceso de empleados (clave validada en el servidor) ---------------- */
  window.checkPassword = function () {
    var input = $('pwdInput'), err = $('pwdErr');
    fetch('/api/acceso', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clave: input.value.trim() })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.ok) {
        $('screenPassword').style.display = 'none';
        input.value = '';
        if (typeof window.startPrimeraVez === 'function') window.startPrimeraVez();
      } else if (err) err.style.display = 'block';
    }).catch(function () { if (err) err.style.display = 'block'; });
  };

  /* ---------------- inicio ---------------- */
  function iniciar() {
    Object.keys(FORMULARIOS).forEach(function (p) { prepararFormulario(p); envolver(p); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
