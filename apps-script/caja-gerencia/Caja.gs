/***********************************************************************
 *  CAJA DEL DÍA — acceso para cuentas autorizadas
 *  Proyecto aparte, solo de consulta. No toca el sistema interno.
 *
 *  - Se ejecuta con la cuenta de quien abre la página (USER_ACCESSING),
 *    así Google sabe quién es y solo deja pasar a las cuentas de la lista.
 *  - Solo lee la hoja "Caja" (permiso de solo lectura). No crea, edita
 *    ni borra cobros; los cobros se siguen registrando en el Tablero.
 *  - Para dar acceso a otra cuenta: agréguela a PERMITIDOS y compártale
 *    la hoja "Registro Empresas Grancolombiana" (como lector basta).
 ***********************************************************************/

var SPREADSHEET_ID = '1fhPJS-WythchMBsvQiTfQ7bYQfc7T92c24UwnswgGkg';
var TZ = 'America/Bogota';
var PERMITIDOS = [
  'ipsserviciosgrancolombiana@gmail.com',
  'abogadoctor@gmail.com'
];

function correoActual_(){
  return String(Session.getActiveUser().getEmail() || '').toLowerCase().trim();
}

function autorizado_(){
  var c = correoActual_();
  return c !== '' && PERMITIDOS.indexOf(c) > -1;
}

function doGet(){
  if (!autorizado_()){
    var c = correoActual_() || 'cuenta no identificada';
    return HtmlService.createHtmlOutput(
      '<div style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;text-align:center">' +
      '<h2 style="color:#0b3b5c">Acceso no autorizado</h2>' +
      '<p>La cuenta <b>' + c.replace(/[<>&]/g,'') + '</b> no tiene permiso para ver la caja del día.</p>' +
      '<p style="color:#666">Si tiene varias cuentas abiertas en el navegador, abra este enlace en una ventana donde solo esté abierta la cuenta autorizada.</p></div>'
    ).setTitle('Caja del día');
  }
  return HtmlService.createHtmlOutputFromFile('CajaVista')
    .setTitle('Caja del día — Grancolombiana IPS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getResumenCaja(fecha){
  if (!autorizado_()) throw new Error('Cuenta no autorizada.');
  var sh = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('Caja');
  var f = (fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha))
    ? fecha : Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var res = { fecha:f, E:0, T:0, DB:0, DC:0, total:0, count:0, entries:[],
              usd: { E:0, T:0, DB:0, DC:0, total:0, count:0 } };
  if (!sh) return JSON.stringify(res);

  var last = sh.getLastRow();
  if (last >= 2){
    var cols = Math.min(10, sh.getLastColumn());
    var data = sh.getRange(2, 1, last - 1, cols).getValues();
    for (var i = 0; i < data.length; i++){
      var r = data[i];
      var fd = (r[1] instanceof Date)
        ? Utilities.formatDate(r[1], TZ, 'yyyy-MM-dd')
        : String(r[1]).substring(0, 10);
      if (fd !== f) continue;
      var forma = String(r[6] || '');
      var valor = Number(r[7]) || 0;
      var moneda = (String(r[9] || '').toUpperCase() === 'USD') ? 'USD' : 'COP';
      var bolsa = (moneda === 'USD') ? res.usd : res;
      if (bolsa[forma] != null) bolsa[forma] += valor;
      bolsa.total += valor;
      if (moneda === 'USD') res.usd.count++;
      res.count++;
      res.entries.push({
        hora: (r[2] instanceof Date) ? Utilities.formatDate(r[2], TZ, 'HH:mm') : String(r[2] || ''),
        paciente: r[3] || '', cc: String(r[4] || ''), siga: r[5] || '',
        forma: forma, valor: valor, concepto: r[8] || '', moneda: moneda
      });
    }
  }
  return JSON.stringify(res);
}
