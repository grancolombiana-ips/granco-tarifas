/***********************************************************************
 *  CAJA CON MONEDA (COP / USD)
 *  Reemplaza registrarCobro y getResumenCaja del archivo de la app CTA
 *  (el que tiene hojaCaja_ con 9 columnas, que es la versión activa).
 *
 *  - Agrega la columna 10 "Moneda" en la hoja Caja (COP o USD).
 *  - Los movimientos anteriores, sin moneda, se cuentan como COP.
 *  - Los totales en pesos (E, T, DB, DC, total) siguen igual que antes,
 *    así el cierre de caja en pesos no cambia. Los dólares se suman
 *    aparte en res.usd y nunca se mezclan con los pesos.
 ***********************************************************************/

function registrarCobro(data){
  data = data || {};
  var sh = hojaCaja_();
  if (!sh.getRange(1, 10).getValue()) sh.getRange(1, 10).setValue('Moneda').setFontWeight('bold');
  var ahora = new Date();
  var fecha = Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd');
  var hora  = Utilities.formatDate(ahora, TZ, 'HH:mm');
  var ts    = Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd HH:mm:ss');

  (data.pagos || []).forEach(function(p){
    var valor = Number(p.valor) || 0;
    if (valor <= 0) return;
    var moneda = (String(p.moneda || '').toUpperCase() === 'USD') ? 'USD' : 'COP';
    sh.appendRow([ts, fecha, hora, data.paciente||'', data.cc||'', data.siga||'',
                  p.forma||'', valor, data.concepto||'', moneda]);
  });
  return getResumenCaja(fecha);
}

function getResumenCaja(fecha){
  var sh = hojaCaja_();
  var f = fecha || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var res = { fecha:f, E:0, T:0, DB:0, DC:0, total:0, count:0, entries:[],
              usd: { E:0, T:0, DB:0, DC:0, total:0, count:0 } };

  var last = sh.getLastRow();
  if (last >= 2){
    var data = sh.getRange(2, 1, last - 1, 10).getValues();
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
