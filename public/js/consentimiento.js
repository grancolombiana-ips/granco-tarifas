/* Después de registrarse: "Tus exámenes" + firma de consentimientos informados.
 * Escucha el evento gc:registrado que dispara js/cumplimiento.js.
 * Los textos vienen de js/consentimiento-textos.js (generado desde Apps Script). */
(function () {
  'use strict';
  var C = null;

  function cargarTextos(cb) {
    if (window.GC_CONSENT) return cb();
    var s = document.createElement('script');
    s.src = '/js/consentimiento-textos.js?v=' + Date.now();
    s.onload = cb;
    document.head.appendChild(s);
  }

  var css =
    '.ci-fondo{position:fixed;inset:0;background:rgba(8,20,48,.72);z-index:10000;display:flex;align-items:flex-end;justify-content:center;}' +
    '@media(min-width:700px){.ci-fondo{align-items:center;}}' +
    '.ci-hoja{background:#fff;width:100%;max-width:620px;max-height:94vh;overflow:auto;border-radius:18px 18px 0 0;font-family:inherit;color:#111827;}' +
    '@media(min-width:700px){.ci-hoja{border-radius:18px;}}' +
    '.ci-cab{background:linear-gradient(135deg,#0b2a5b,#1d4ed8);color:#fff;padding:18px 20px;position:sticky;top:0;z-index:2;}' +
    '.ci-cab h2{margin:0;font-size:20px;}.ci-cab p{margin:4px 0 0;font-size:14px;opacity:.9;}' +
    '.ci-cuerpo{padding:16px 20px 8px;}' +
    '.ci-ex{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 14px;padding:0;list-style:none;}' +
    '.ci-ex li{background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe;border-radius:999px;padding:5px 11px;font-size:13.5px;font-weight:600;}' +
    '.ci-caja{border:2px solid #e5e7eb;border-radius:14px;padding:12px 14px;margin:12px 0;}' +
    '.ci-caja.ok{border-color:#34d399;background:#f0fdf4;}' +
    '.ci-caja h3{margin:0 0 6px;font-size:16px;color:#0b2a5b;}' +
    '.ci-texto{background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;max-height:230px;overflow:auto;font-size:13.5px;line-height:1.45;}' +
    '.ci-texto h4{margin:8px 0 2px;font-size:13.5px;color:#1d4ed8;}.ci-texto p{margin:0 0 4px;}' +
    '.ci-l{display:block;font-weight:700;font-size:14px;margin:12px 0 4px;}' +
    '.ci-hoja select,.ci-hoja input[type=text]{width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px;font-family:inherit;box-sizing:border-box;}' +
    '.ci-dec{display:flex;gap:8px;flex-wrap:wrap;}' +
    '.ci-dec label{flex:1;min-width:150px;border:2px solid #e5e7eb;border-radius:10px;padding:10px;font-weight:700;font-size:14px;cursor:pointer;}' +
    '.ci-dec label.sel{border-color:#1d4ed8;background:#eff6ff;}' +
    '.ci-firma{display:block;width:100%;height:160px;border:2px dashed #94a3b8;border-radius:12px;background:#fff;touch-action:none;}' +
    '.ci-fila{display:flex;justify-content:space-between;align-items:center;margin-top:4px;font-size:12.5px;color:#6b7280;}' +
    '.ci-b{border:0;border-radius:999px;padding:12px 18px;font-weight:800;font-size:15px;cursor:pointer;font-family:inherit;}' +
    '.ci-b.p{background:#f59e0b;color:#111;}.ci-b.s{background:#fff;color:#111;border:1px solid #d1d5db;}.ci-b.m{padding:6px 12px;font-size:13px;}' +
    '.ci-b:disabled{opacity:.55;cursor:wait;}' +
    '.ci-err{color:#b91c1c;font-weight:700;font-size:14px;margin-top:8px;min-height:1px;}' +
    '.ci-pie{display:flex;gap:10px;justify-content:space-between;align-items:center;padding:12px 20px 18px;border-top:1px solid #e5e7eb;position:sticky;bottom:0;background:#fff;flex-wrap:wrap;}' +
    '.ci-nota{font-size:12.5px;color:#6b7280;line-height:1.4;}' +
    '.ci-aviso{background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:9px 12px;font-size:13.5px;margin:8px 0;}';

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function textoHtml(f) {
    var t = C.formatos[f], h = '<b>' + esc(t.titulo) + '</b>';
    if (t.pruebas) h += '<h4>Pruebas</h4><p>' + t.pruebas.map(function (x) { return '• ' + esc(x); }).join('<br>') + '</p>';
    t.bloques.forEach(function (b) { h += '<h4>' + esc(b[0]) + '</h4><p>' + esc(b[1]) + '</p>'; });
    return h + '<h4>Declaración</h4><p>' + esc(t.declaracion) + '</p>';
  }

  function mostrar(info) {
    C = window.GC_CONSENT;
    var d = info.datos || {};
    var examenes = String(d.examenes || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
    var formatos = C.formatosPara(d.examenes);
    var menor = !!String(d.acudienteNombre || '').trim();
    var nombre = String(d.nombres || '').trim().split(' ')[0];

    if (!document.getElementById('ci-css')) document.head.appendChild(el('style', { id: 'ci-css' }, css));
    var fondo = el('div', { class: 'ci-fondo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tus exámenes y consentimientos' });
    var hoja = el('div', { class: 'ci-hoja' });
    fondo.appendChild(hoja);

    var h = '<div class="ci-cab"><h2>✈️ ¡Listo' + (nombre ? ', ' + esc(nombre) : '') + '! Tu registro quedó guardado</h2>' +
      '<p>Te esperamos de lunes a viernes de 6:00 a 9:30 a. m., en ayunas' + (String(d.gafas || '').toUpperCase() === 'SI' ? ' y con tus lentes' : '') + '.</p></div>' +
      '<div class="ci-cuerpo"><b>Tus exámenes</b><ul class="ci-ex">' +
      (examenes.length ? examenes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li>Valoración médica</li>') + '</ul>';
    if (formatos.length) {
      h += '<b>Consentimiento informado</b><p class="ci-nota" style="margin:4px 0 0">Para ' + (formatos.length > 1 ? 'estos exámenes' : 'este examen') +
        ' necesitamos tu autorización firmada. Puedes leerla y firmarla ahora (toma 2 minutos) o hacerlo en la sede. ' +
        'Antes de la toma, el profesional te la explicará y resolverá tus dudas.</p>';
      if (menor) h += '<div class="ci-aviso">👤 Como eres menor de edad, debe leer y firmar tu acudiente: <b>' + esc(d.acudienteNombre) + '</b>.</div>';
      formatos.forEach(function (f, i) { h += cajaFormato(f, i, menor); });
    }
    h += '</div><div class="ci-pie"><span class="ci-nota" id="ci-estado">' + (formatos.length ? 'Recibirás tus consentimientos firmados en tu correo al final del día.' : '') + '</span>' +
      '<button type="button" class="ci-b s" id="ci-cerrar">' + (formatos.length ? 'Firmar en la sede' : 'Entendido') + '</button></div>';
    hoja.innerHTML = h;
    document.body.appendChild(fondo);
    document.body.style.overflow = 'hidden';

    var pendientes = formatos.length;
    document.getElementById('ci-cerrar').onclick = function () { fondo.remove(); document.body.style.overflow = ''; };

    formatos.forEach(function (f, i) {
      var caja = document.getElementById('ci-c' + i);
      var lienzo = caja.querySelector('canvas');
      var trazo = prepararLienzo(lienzo);
      caja.querySelector('[data-borrar]').onclick = function () { trazo.borrar(); };
      caja.querySelectorAll('.ci-dec label').forEach(function (l) {
        l.onclick = function () { caja.querySelectorAll('.ci-dec label').forEach(function (z) { z.classList.remove('sel'); }); l.classList.add('sel'); };
      });
      caja.querySelector('[data-firmar]').onclick = function () {
        var btn = this, err = caja.querySelector('.ci-err');
        var dec = (caja.querySelector('input[type=radio]:checked') || {}).value;
        var leido = caja.querySelector('input[data-leido]').checked;
        var meds = caja.querySelector('[data-meds]'), motivo = caja.querySelector('[data-motivo]');
        err.textContent = '';
        if (!leido) return (err.textContent = 'Marca la casilla de que leíste la información.');
        if (!dec) return (err.textContent = 'Elige si aceptas o no.');
        if (meds && !meds.value.trim()) return (err.textContent = 'Escribe los medicamentos que tomaste en los últimos 7 días, o "Ninguno".');
        var firma = trazo.imagen();
        if (!firma) return (err.textContent = 'Dibuja tu firma en el recuadro.');
        btn.disabled = true; btn.textContent = 'Enviando…';
        fetch('/api/consentimiento', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idRegistro: info.id, cc: d.cc, formato: f, decision: dec, firma: firma,
            motivo: motivo ? motivo.value : '', medicamentos: meds ? meds.value.trim() : '' })
        }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
          .then(function (res) {
            if (!res.ok) throw new Error(res.error || 'error');
            caja.classList.add('ok');
            caja.innerHTML = '<h3>✅ ' + esc(C.formatos[f].corto) + '</h3><p class="ci-nota" style="margin:0">Firmado (' + esc(dec === 'Acepta' ? 'aceptas' : 'no aceptas') +
              '). En la sede el profesional te explicará el procedimiento y firmará.</p>';
            pendientes--;
            if (!pendientes) {
              document.getElementById('ci-cerrar').textContent = 'Listo';
              document.getElementById('ci-cerrar').className = 'ci-b p';
              document.getElementById('ci-estado').textContent = 'Gracias. Recibirás una copia en tu correo al final del día.';
            }
          })
          .catch(function (e) {
            btn.disabled = false; btn.textContent = 'Firmar';
            err.textContent = 'No se pudo guardar la firma (' + String(e.message).replace(/[<>]/g, '') + '). Intenta de nuevo o fírmalo en la sede.';
          });
      };
    });
  }

  function cajaFormato(f, i, menor) {
    var t = C.formatos[f], tox = f === 'GCI-FOR-TOX-001';
    var h = '<div class="ci-caja" id="ci-c' + i + '"><h3>' + esc(t.corto) + '</h3>' +
      '<div class="ci-texto" tabindex="0">' + textoHtml(f) + '</div>';
    if (tox) {
      h += '<label class="ci-l">Motivo de la prueba</label><select data-motivo>' +
        t.motivos.map(function (m) { return '<option' + (m === 'Solicitud de la escuela de aviación' ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select>' +
        '<label class="ci-l">Medicamentos, suplementos o productos que tomaste en los últimos 7 días</label>' +
        '<input type="text" data-meds maxlength="400" placeholder="Escribe Ninguno si no tomaste nada">';
    }
    h += '<label style="display:flex;gap:8px;margin:12px 0 4px;font-size:14px;cursor:pointer"><input type="checkbox" data-leido style="width:20px;height:20px;flex:none">' +
      '<span>' + (menor ? 'Leí esta información como representante del menor.' : 'Leí esta información.') + '</span></label>' +
      '<div class="ci-dec"><label><input type="radio" name="ci-d' + i + '" value="Acepta"> ' + esc(t.acepta) + '</label>' +
      '<label><input type="radio" name="ci-d' + i + '" value="No acepta"> ' + esc(t.noAcepta) + '</label></div>' +
      '<label class="ci-l">Firma ' + (menor ? 'del acudiente' : '') + '</label><canvas class="ci-firma"></canvas>' +
      '<div class="ci-fila"><span>Firma con el dedo</span><button type="button" class="ci-b s m" data-borrar>Borrar</button></div>' +
      '<div class="ci-err" role="alert"></div>' +
      '<div style="text-align:right;margin-top:8px"><button type="button" class="ci-b p" data-firmar>Firmar</button></div></div>';
    return h;
  }

  function prepararLienzo(c) {
    var largo = 0, ctx;
    function ajustar() {
      var r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
      ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b1f4d';
      largo = 0;
    }
    ajustar();
    var dib = false, last = null;
    function pt(e) { var b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    c.addEventListener('pointerdown', function (e) { dib = true; last = pt(e); try { c.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    c.addEventListener('pointermove', function (e) {
      if (!dib) return; var p = pt(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      largo += Math.abs(p.x - last.x) + Math.abs(p.y - last.y); last = p; e.preventDefault();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { c.addEventListener(ev, function () { dib = false; }); });
    return {
      borrar: function () { ctx.clearRect(0, 0, c.width, c.height); largo = 0; },
      imagen: function () {
        if (largo < 60) return '';
        var o = document.createElement('canvas'), w = 600, h = Math.round(600 * c.height / c.width);
        o.width = w; o.height = h;
        var x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(c, 0, 0, w, h);
        return o.toDataURL('image/png');
      }
    };
  }

  document.addEventListener('gc:registrado', function (e) {
    var info = e.detail || {};
    if (!info.id) return;
    cargarTextos(function () { try { mostrar(info); } catch (err) { console.error(err); } });
  });
  // Precarga los textos para que la ventana aparezca de inmediato.
  window.addEventListener('load', function () { setTimeout(function () { cargarTextos(function () {}); }, 1500); });
})();
