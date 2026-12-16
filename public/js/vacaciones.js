/* ====================================================================
 * vacaciones.js — Letrero de vacaciones (página principal y /cta).
 * Aparece desde que se publica y se quita solo el día del regreso.
 * Para otras vacaciones basta con cambiar las fechas y los textos.
 * ==================================================================== */
(function () {
  var SALIDA = '2026-12-18';   // primer día sin atención
  var REGRESO = '2027-01-12';  // primer día de atención otra vez
  var TXT_ULTIMO_DIA = '17 de diciembre';
  var TXT_REGRESO = '12 de enero';

  // Fecha de Bogotá como AAAA-MM-DD, desplazada los días que se pidan.
  function fechaBogota(dias) {
    var p = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date(Date.now() + (dias || 0) * 86400000))
      .forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }

  // La usa aviso.js para no decir "Abierto ahora" durante las vacaciones.
  window.VACACIONES = {
    textoRegreso: TXT_REGRESO,
    cerrado: function (dias) {
      var f = fechaBogota(dias);
      return f >= SALIDA && f < REGRESO;
    }
  };

  function pintar() {
    if (fechaBogota() >= REGRESO || document.getElementById('letreroVacaciones')) return;
    var estilo = document.createElement('style');
    estilo.textContent =
      '#letreroVacaciones{display:flex;align-items:center;gap:14px;box-sizing:border-box;' +
      'width:calc(100% - 32px);max-width:640px;margin:18px auto;padding:16px 18px;text-align:left;' +
      'background:#ffc94a;color:#0b2a66;border-radius:18px;' +
      "font-family:'Outfit',system-ui,sans-serif;box-shadow:0 8px 24px rgba(11,42,102,.16)}" +
      '#letreroVacaciones .vac-ico{font-size:36px;line-height:1;flex:none}' +
      '#letreroVacaciones b{display:block;font-size:20px;line-height:1.2;font-weight:700}' +
      '#letreroVacaciones p{margin:4px 0 0;font-size:16px;line-height:1.4;color:inherit}' +
      '#letreroVacaciones strong{font-weight:700;white-space:nowrap}';
    document.head.appendChild(estilo);

    var caja = document.createElement('section');
    caja.id = 'letreroVacaciones';
    caja.setAttribute('aria-label', 'Aviso de vacaciones');
    caja.innerHTML = '<span class="vac-ico" aria-hidden="true">🏖️</span><div>' +
      '<b>Nos vamos de vacaciones</b>' +
      '<p>Atendemos hasta el <strong>' + TXT_ULTIMO_DIA + '</strong> y regresamos el <strong>' + TXT_REGRESO + '</strong>.</p></div>';
    var cabecera = document.querySelector('header');
    if (cabecera) cabecera.insertAdjacentElement('afterend', caja);
    else document.body.insertBefore(caja, document.body.firstChild);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar);
  else pintar();
})();
