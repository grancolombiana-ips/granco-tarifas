// ARCHIVO GENERADO por scripts/generar-textos-consentimiento.js — no editar a mano.
window.GC_CONSENT = {
 "version": "APP-2026-11",
 "formatos": {
  "GCI-FOR-CIN-001": {
   "titulo": "CONSENTIMIENTO INFORMADO PARA TOMA DE MUESTRAS DE SANGRE Y ORINA",
   "corto": "Toma de muestras de sangre y orina",
   "versionFormato": "1.0",
   "bloques": [
    [
     "Procedimiento",
     "Toma de sangre de una vena del brazo (venopunción) y recolección de una muestra de orina, para los exámenes de laboratorio que exige la evaluación médica aeronáutica según su clase de certificado y su edad."
    ],
    [
     "Para qué sirve",
     "Los resultados ayudan al médico examinador a evaluar su estado de salud y a emitir el concepto de aptitud. Si se encuentra un valor alterado, se le informará y se le orientará para su atención."
    ],
    [
     "Riesgos",
     "Dolor leve en el momento de la punción; morado (hematoma) en el sitio; mareo o desmayo; con muy poca frecuencia, inflamación de la vena (flebitis), infección o lesión de un nervio con sensación de corriente u hormigueo. Si siente corrientazo o mareo durante la toma, avísenos de inmediato."
    ],
    [
     "Alternativas",
     "Si no acepta la toma, el concepto médico aeronáutico queda pendiente hasta que presente los resultados de un laboratorio de su elección."
    ],
    [
     "Confidencialidad",
     "Los resultados hacen parte de su historia clínica. Al empleador solo se entrega el concepto de aptitud."
    ]
   ],
   "declaracion": "Leí la información de este consentimiento. Entiendo que, antes de la toma, el profesional que la realiza me la explicará personalmente y resolverá mis preguntas. Sé que puedo no aceptar o retirar mi consentimiento antes de terminar el procedimiento.",
   "acepta": "ACEPTO la toma de muestras",
   "noAcepta": "NO ACEPTO la toma de muestras"
  },
  "GCI-FOR-TOX-001": {
   "titulo": "CONSENTIMIENTO INFORMADO PARA TAMIZAJE DE SUSTANCIAS PSICOACTIVAS (TOXICOLOGÍA)",
   "corto": "Toxicología (sustancias psicoactivas)",
   "versionFormato": "2.0",
   "pruebas": [
    "Tamizaje de sustancias psicoactivas en orina (panel multisustancias)",
    "Cadena de custodia (división y sellado de la muestra en frascos A y B)",
    "Prueba confirmatoria (GC/MS o LC-MS/MS) en el laboratorio de referencia Colcan, si el tamizaje resulta positivo"
   ],
   "motivos": [
    "Ingreso",
    "Periódico",
    "Egreso",
    "Post-incapacidad",
    "Accidente de trabajo",
    "Sospecha razonable",
    "Personal aeronáutico (RAC 67 / RAC 120)",
    "Solicitud de la empresa",
    "Solicitud de la escuela de aviación",
    "Otro"
   ],
   "bloques": [
    [
     "A. Tamizaje en orina",
     "Se me entregará un frasco rotulado con mis datos para recoger una muestra de orina en el baño. Antes de entrar debo dejar bolsos, chaquetas y objetos personales afuera y lavarme las manos. Al salir entregaré el frasco directamente al personal del laboratorio, que verificará la temperatura, el volumen y el aspecto de la muestra. Si la muestra no cumple estas condiciones, se me podrá pedir una segunda muestra. La muestra se analiza de inmediato con una prueba rápida que detecta metabolitos de drogas por encima de un valor de corte. El tamizaje es una prueba cualitativa y orientativa: un resultado positivo es solo presuntivo y no establece consumo, cantidad ni estado de alteración."
    ],
    [
     "B. Confirmación",
     "Si el tamizaje es positivo, la orina se divide en mi presencia en dos frascos sellados que firmaré. El frasco A se envía para prueba confirmatoria al laboratorio de referencia Colcan y el frasco B se conserva sellado como contramuestra. Mientras llega la confirmación, el concepto ante la empresa queda como pendiente. Puedo solicitar que el frasco B se analice en otro laboratorio, asumiendo su costo."
    ],
    [
     "Riesgos y molestias",
     "La prueba no es invasiva y no tiene riesgos para la salud. La única molestia posible es la incomodidad de recoger la muestra."
    ],
    [
     "Medicamentos",
     "Algunos medicamentos, suplementos o productos pueden dar un resultado positivo en el tamizaje. Por eso declaro abajo los que he consumido en los últimos 7 días."
    ],
    [
     "Consecuencias de no realizar la prueba",
     "Si no autorizo la prueba, la evaluación quedará incompleta y la IPS informará a la empresa solicitante que no se realizó por decisión del evaluado. Las consecuencias laborales de esa decisión dependen de la empresa y de su reglamento, no de la IPS."
    ],
    [
     "Uso y confidencialidad",
     "Los resultados son datos sensibles, hacen parte de mi historia clínica y se tratan con reserva (Ley 23 de 1981, Ley 1581 de 2012 y Resolución 1995 de 1999). A la empresa solo se le comunica el concepto de aptitud, sin revelar la sustancia detectada (Resolución 1843 de 2025). Un resultado positivo me lo comunica el médico de forma privada. En el personal aeronáutico se reporta a la UAEAC lo que exigen el RAC 67 y el RAC 120. Las muestras negativas se descartan a los 7 días; las contramuestras de casos positivos se conservan selladas mínimo un año."
    ]
   ],
   "declaracion": "Leí la información sobre las pruebas, su propósito, el manejo de mis resultados y las consecuencias de no realizarlas. Entiendo que, antes de la toma, el profesional me la explicará personalmente y resolverá mis preguntas, y que puedo retirar este consentimiento antes de la toma de la muestra (formato GCI-FOR-HCL-004). Certifico que la muestra que entregaré es mía y no ha sido alterada.",
   "acepta": "AUTORIZO las pruebas",
   "noAcepta": "NO AUTORIZO las pruebas"
  }
 }
};
window.GC_CONSENT.formatosPara = function consentFormatosPara_(examenes) {
  // Quita las tildes (marcas U+0300 a U+036F que deja normalize('NFD')).
  var tildes = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');
  var t = String(examenes || '').normalize('NFD').replace(tildes, '').toLowerCase();
  var out = [];
  if (/cuadro|hemat|orina|glicemia|glucosa|glicosuria|perfil|lipid|creatinina|colesterol|triglic|laborat|sangre|hemoglob/.test(t)) {
    out.push('GCI-FOR-CIN-001');
  }
  if (/toxico|psicoactiv|drogas/.test(t)) out.push('GCI-FOR-TOX-001');
  return out;
};
