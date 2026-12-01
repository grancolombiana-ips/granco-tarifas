/* =====================================================================
 * Tarifas y exámenes del convenio CTA (Aerocivil: ATS / AIM / SEI).
 * Copia fiel de la tabla de la página anterior (tiiny.site), por edad.
 * La usan la página /cta (para mostrar el valor) y el servidor
 * (para calcularlo de nuevo y no confiar en lo que mande el navegador).
 * Para cambiar un precio o un examen, se cambia SOLO aquí.
 * ===================================================================== */
(function (raiz) {
  var EX = {
    MED: 'EXAMEN MEDICO AERONAUTICO',
    OPTO: 'OFTALMOLOGIA (Optometria)',
    OFTA: 'OFTALMOLOGIA (Valoración completa)',
    OFTA2: 'OFTALMOLOGIA (Valoración Completa)',
    ORL: 'OTORRINOLARINGOLOGIA',
    PSIQ: 'PSIQUIATRIA',
    CARD: 'CARDIOLOGIA',
    NEURO: 'NEUROLOGIA',
    CH: 'CH',
    PO: 'PARCIAL DE ORINA',
    GLI: 'GLICEMIA',
    AUDIO: 'AUDIOMETRIA',
    EKG: 'EKG',
    LIP: 'PERFIL LIPIDICO',
    CREA: 'CREATININA',
    ESF: 'PRUEBA DE ESFUERZO'
  };

  var BASICO = ['MED', 'OPTO', 'CH', 'PO', 'GLI', 'AUDIO'];
  var ESP_ATS_25 = ['MED', 'OFTA', 'ORL', 'PSIQ', 'CH', 'PO', 'GLI', 'AUDIO'];
  var ESP_ATS_30 = ['MED', 'OFTA', 'ORL', 'CARD', 'NEURO', 'PSIQ', 'CH', 'PO', 'GLI', 'AUDIO', 'EKG'];
  var ESP_ATS_35 = ['MED', 'OFTA', 'ORL', 'CARD', 'NEURO', 'PSIQ', 'CH', 'PO', 'GLI', 'AUDIO', 'LIP', 'CREA', 'EKG'];
  var ESP_ATS_40 = ['MED', 'OFTA', 'ORL', 'CARD', 'NEURO', 'PSIQ', 'CH', 'PO', 'GLI', 'AUDIO', 'LIP', 'CREA', 'ESF'];
  var BAS_EKG = ['MED', 'OPTO', 'CH', 'PO', 'GLI', 'AUDIO', 'EKG'];
  var BAS_LIP_EKG = ['MED', 'OPTO', 'CH', 'PO', 'GLI', 'AUDIO', 'LIP', 'EKG'];
  var ATS_61 = ['MED', 'OFTA2', 'CH', 'PO', 'GLI', 'AUDIO', 'LIP', 'CREA', 'ESF'];
  var AIM_SEI = ['MED', 'OPTO', 'ORL', 'CARD', 'NEURO', 'PSIQ', 'CH', 'PO', 'GLI', 'AUDIO', 'LIP', 'CREA', 'EKG'];

  // [edad desde, valor, exámenes] — cada fila vale hasta la edad anterior a la siguiente.
  var TABLA = {
    ATS: [
      [0, 600000, BASICO], [25, 630000, ESP_ATS_25], [27, 600000, ESP_ATS_25],
      [30, 630000, ESP_ATS_30], [32, 600000, BAS_EKG], [35, 670000, ESP_ATS_35],
      [37, 670000, BAS_LIP_EKG], [40, 780000, ESP_ATS_40], [42, 670000, BAS_LIP_EKG],
      [45, 740000, ESP_ATS_40], [47, 670000, BAS_LIP_EKG], [50, 670000, ESP_ATS_40],
      [52, 680000, BAS_LIP_EKG], [55, 740000, ESP_ATS_40], [56, 680000, BAS_LIP_EKG],
      [60, 780000, ESP_ATS_40], [61, 760000, ATS_61], [65, 730000, ESP_ATS_40]
    ],
    AIM: [[0, 730000, AIM_SEI], [30, 660000, AIM_SEI], [40, 670000, AIM_SEI], [47, 730000, AIM_SEI], [63, 600000, AIM_SEI]],
    SEI: [[0, 730000, AIM_SEI], [30, 660000, AIM_SEI], [40, 670000, AIM_SEI], [47, 730000, AIM_SEI], [63, 600000, AIM_SEI]]
  };

  var GRUPOS = [
    { sigla: 'ATS', nombre: 'Controlador de Tránsito Aéreo' },
    { sigla: 'AIM', nombre: 'Gestión de Información Aeronáutica' },
    { sigla: 'SEI', nombre: 'Salvamento y Extinción de Incendios' }
  ];

  function calcular(sigla, edad) {
    var filas = TABLA[String(sigla || '').toUpperCase()];
    edad = parseInt(edad, 10);
    if (!filas || !(edad >= 1 && edad <= 120)) return null;
    var f = filas[0];
    for (var i = 0; i < filas.length; i++) if (edad >= filas[i][0]) f = filas[i];
    return { valor: f[1], examenes: f[2].map(function (k) { return EX[k]; }) };
  }

  function formatearCOP(v) {
    return '$' + Number(v).toLocaleString('es-CO', { maximumFractionDigits: 0 }).replace(/,/g, '.') + ' COP';
  }

  var api = { calcular: calcular, formatearCOP: formatearCOP, GRUPOS: GRUPOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.CTA = api;
})(this);
