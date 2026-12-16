/* ====================================================================
 * vacaciones.js — Letrero de vacaciones (página principal y /cta).
 * Aparece desde que se publica y se quita solo el día del regreso.
 * Para otras vacaciones basta con cambiar las fechas y los textos.
 * ==================================================================== */
(function () {
  var SALIDA = '2026-12-18';   // primer día sin atención
  var REGRESO = '2027-01-12';  // primer día de atención otra vez
  var CIERRE = 9 * 60 + 30;    // el último día se cierra a las 9:30 a.m.
  var TXT_ULTIMO_DIA = '17 de diciembre';
  var TXT_REGRESO = '12 de enero';
  var TXT_DESPEDIDA = '¡Gracias por confiar en nosotros! Esperamos verte cuando regresemos, para seguir volando juntos. ✈️';

  // Fecha de Bogotá como AAAA-MM-DD, desplazada los días que se pidan.
  function fechaBogota(dias) {
    var p = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date(Date.now() + (dias || 0) * 86400000))
      .forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }

  function minutosBogota() {
    var p = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return (Number(p.hour) % 24) * 60 + Number(p.minute);
  }

  function enVacaciones(dias) {
    var f = fechaBogota(dias);
    return f >= SALIDA && f < REGRESO;
  }

  // Cerrado: durante las vacaciones, o desde el cierre del último día.
  function cerrado() {
    return enVacaciones(0) || (enVacaciones(1) && minutosBogota() >= CIERRE);
  }

  // La usa aviso.js para no decir "Abierto ahora" durante las vacaciones.
  window.VACACIONES = {
    textoRegreso: TXT_REGRESO,
    cerrado: cerrado
  };

  // Cambia los textos a la hora de cierre y quita el letrero al regreso.
  function actualizar() {
    var caja = document.getElementById('letreroVacaciones');
    var sub = document.querySelector('.av-sub'); // "No necesitas agendar: solo ven a la clínica."
    var c = cerrado();
    if (sub) sub.style.display = c ? 'none' : '';
    if (!caja) return;
    if (fechaBogota() >= REGRESO) { caja.remove(); return; }
    var regreso = '<strong>' + TXT_REGRESO + '</strong>.';
    caja.querySelector('b').textContent = c ? 'Cerrado por vacaciones' : 'Nos vamos de vacaciones';
    caja.querySelector('p').innerHTML = c
      ? 'Regresamos el ' + regreso
      : 'Atendemos hasta el <strong>' + TXT_ULTIMO_DIA + '</strong> y regresamos el ' + regreso;
  }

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
      '#letreroVacaciones .vac-adios{margin-top:10px;padding-top:10px;border-top:1px solid rgba(11,42,102,.25);font-weight:500}' +
      '#letreroVacaciones strong{font-weight:700;white-space:nowrap}';
    document.head.appendChild(estilo);

    var caja = document.createElement('section');
    caja.id = 'letreroVacaciones';
    caja.setAttribute('aria-label', 'Aviso de vacaciones');
    caja.innerHTML = '<span class="vac-ico" aria-hidden="true">🏖️</span><div>' +
      '<b></b><p></p><p class="vac-adios">' + TXT_DESPEDIDA + '</p></div>';
    var cabecera = document.querySelector('header');
    if (cabecera) cabecera.insertAdjacentElement('afterend', caja);
    else document.body.insertBefore(caja, document.body.firstChild);
    actualizar();
    setInterval(actualizar, 30000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar);
  else pintar();
})();
