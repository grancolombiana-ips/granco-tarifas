/* ====================================================================
 * aviso.js — Estado en vivo del letrero "Sin cita previa".
 * Horario: lunes a viernes, 6:00 a 9:30 a.m. (hora de Bogotá).
 * No conoce los festivos: ese día mostrará "abierto" en horario.
 * ==================================================================== */
(function () {
  var ABRE = 6 * 60;        // 6:00 a.m.
  var CIERRA = 9 * 60 + 30; // 9:30 a.m.
  var AVISO_ULTIMO = 30;    // minutos antes del cierre para "último llamado"

  function ahoraBogota() {
    var partes = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    partes.forEach(function (p) { o[p.type] = p.value; });
    var dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { dia: dias[o.weekday], min: (Number(o.hour) % 24) * 60 + Number(o.minute) };
  }

  function estado() {
    var t = ahoraBogota();
    var habil = t.dia >= 1 && t.dia <= 5;
    // Vacaciones (js/vacaciones.js): hoy, o desde el cierre del día anterior.
    var vac = window.VACACIONES;
    if (vac && (vac.cerrado(0) || (vac.cerrado(1) && t.min >= CIERRA))) {
      return { clase: '', texto: 'En vacaciones · regresamos el ' + vac.textoRegreso };
    }
    if (habil && t.min >= ABRE && t.min < CIERRA) {
      var faltan = CIERRA - t.min;
      if (faltan <= AVISO_ULTIMO) {
        return { clase: 'ultimo', texto: 'Último llamado · cerramos en ' + faltan + ' min' };
      }
      return { clase: 'abierto', texto: 'Abierto ahora · hasta las 9:30 a.m.' };
    }
    if (habil && t.min < ABRE) return { clase: '', texto: 'Hoy abrimos a las 6:00 a.m.' };
    if (t.dia >= 1 && t.dia <= 4) return { clase: '', texto: 'Abrimos mañana a las 6:00 a.m.' };
    if (t.dia === 0) return { clase: '', texto: 'Abrimos mañana lunes a las 6:00 a.m.' };
    return { clase: '', texto: 'Abrimos el lunes a las 6:00 a.m.' };
  }

  function pintarEstado() {
    var el = document.getElementById('avEstado');
    if (!el) return;
    var e = estado();
    el.className = 'av-estado' + (e.clase ? ' ' + e.clase : '');
    el.querySelector('.av-estado-txt').textContent = e.texto;
  }

  function iniciar() {
    var caja = document.getElementById('avisoSinCita');
    if (!caja) return;
    pintarEstado();
    setInterval(pintarEstado, 30000);

    var items = caja.querySelectorAll('.av-item');
    var final = document.getElementById('avFinal');
    var cuenta = document.getElementById('avCuenta');
    function revisar() {
      var hechos = caja.querySelectorAll('.av-item[aria-pressed="true"]').length;
      cuenta.textContent = hechos + ' de ' + items.length;
      var listo = hechos === items.length;
      caja.classList.toggle('listo', listo);
      final.textContent = listo
        ? '✈️ ¡Listo para abordar! Te esperamos.'
        : 'Toca cada tarjeta para confirmar que estás listo.';
    }
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        revisar();
      });
    });
    revisar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
