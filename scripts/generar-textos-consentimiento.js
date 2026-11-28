// Genera public/js/consentimiento-textos.js a partir de apps-script/comun/Consentimientos_comun.gs,
// para que la app muestre EXACTAMENTE el mismo texto que queda en el PDF.
// Uso: node scripts/generar-textos-consentimiento.js   (después de cambiar un texto)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const origen = path.join(__dirname, '..', 'apps-script', 'comun', 'Consentimientos_comun.gs');
const destino = path.join(__dirname, '..', 'public', 'js', 'consentimiento-textos.js');
const codigo = fs.readFileSync(origen, 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(codigo + '\n;this.__out={v:CONSENT_VERSION,f:CONSENT_FORMATOS,fn:consentFormatosPara_.toString()};', ctx);
const salida = '// ARCHIVO GENERADO por scripts/generar-textos-consentimiento.js — no editar a mano.\n' +
  'window.GC_CONSENT = ' + JSON.stringify({ version: ctx.__out.v, formatos: ctx.__out.f }, null, 1) + ';\n' +
  'window.GC_CONSENT.formatosPara = ' + ctx.__out.fn + ';\n';
fs.writeFileSync(destino, salida);
console.log('Generado', path.relative(process.cwd(), destino), '(' + salida.length + ' bytes)');
