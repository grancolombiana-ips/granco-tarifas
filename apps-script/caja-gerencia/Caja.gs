/***********************************************************************
 *  CAJA DEL DÍA — proyecto aparte, SOLO CONSULTA
 *  No toca el sistema interno (que sigue en "Solo yo").
 *
 *  - Se ejecuta con la cuenta de la IPS (USER_DEPLOYING) y la abre
 *    cualquier persona que inicie sesión con una cuenta de Google
 *    (Implementación: "Cualquier usuario con cuenta de Google").
 *  - Solo lee la hoja "Caja" (permiso de solo lectura). No crea, edita
 *    ni borra cobros; los cobros se siguen registrando en el Tablero.
 ***********************************************************************/

var SPREADSHEET_ID = '1fhPJS-WythchMBsvQiTfQ7bYQfc7T92c24UwnswgGkg';
var TZ = 'America/Bogota';

function doGet(){
  return HtmlService.createHtmlOutputFromFile('CajaVista')
    .setTitle('Caja del día — Grancolombiana IPS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getResumenCaja(fecha){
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
