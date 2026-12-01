# Instalación — Fase 1: cierre de acceso público y registro conforme (Res. 3100)

Rama: `cumplimiento-3100`. Hágalo en este orden, idealmente por la tarde después de las 2 p. m. (sin pacientes en sede), para no dejar la app sin registro en ningún momento. Tiempo estimado: 45 minutos.

---

## Paso 1. Crear el proyecto "Registro público" (10 min)

1. Con la cuenta de la clínica, abra https://script.google.com y haga clic en **Nuevo proyecto**. Llámelo `Granco · Registro público`.
2. Borre el contenido de `Código.gs` y pegue el archivo `apps-script/registro-publico/RegistroPublico.gs`.
3. Vaya a **Configuración del proyecto** (ícono de engranaje) ▸ **Propiedades de la secuencia de comandos** y agregue estas tres:

   | Propiedad | Valor |
   |---|---|
   | `TOKEN` | una clave larga al azar, por ejemplo de 40 letras y números (guárdela, la usará en el paso 2) |
   | `SPREADSHEET_ID` | `1fhPJS-WythchMBsvQiTfQ7bYQfc7T92c24UwnswgGkg` |
   | `PERMITIR_GET_LEGADO` | `SI` |

4. En el editor elija la función `probarConfiguracion` y haga clic en ▶ **Ejecutar**. Acepte los permisos. En el registro debe aparecer "Hoja Registros OK". Esto también crea al final de la hoja Registros las 10 columnas nuevas (TipoDocumento, AutorizaDatos, etc.).
5. Vaya a **Implementar ▸ Nueva implementación ▸ Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. Copie la URL que termina en `/exec`. Esta es la **URL del registro público**.

> Este proyecto es lo único que queda abierto a internet, y solo puede **agregar** filas. No puede leer, cambiar ni borrar pacientes.

## Paso 2. Variables en Railway (5 min)

En Railway ▸ proyecto `granco-tarifas` ▸ **Variables**, agregue:

| Variable | Valor |
|---|---|
| `REGISTRO_URL` | la URL del registro público (paso 1.6) |
| `REGISTRO_TOKEN` | el mismo `TOKEN` del paso 1.3 |
| `CLAVE_EMPLEADOS` | una clave **nueva** para "Acceso empleados" (no use 7087: estaba visible en la página) |

## Paso 3. Publicar el código nuevo de la app (5 min)

Suba la rama `cumplimiento-3100` a GitHub y únala a `main` (o suba los archivos del .zip). Railway vuelve a publicar la app solo.

Cambios en la app:
- `server.js`: recibe los registros en `/api/registro` y los reenvía con el token, valida la clave de empleados en `/api/acceso`, limita los envíos repetidos y agrega cabeceras de seguridad.
- `public/js/cumplimiento.js`: tipo de documento, sexo y fecha de nacimiento obligatorios (también en FAA y Otros), datos del acudiente para menores de 18, autorización de datos con versión, y aviso real si el registro **no** se guardó.
- `public/privacidad.html`: aviso de privacidad (que lo revise el gerente, por ser abogado).
- `index.html` y `empleados.html`: ya no traen la clave 7087 ni la dirección del Apps Script.
- Se borraron 13 versiones viejas de la página que seguían publicadas.

**Prueba:** abra la app en el celular, haga un registro de prueba (tipo "Otros", con su propia cédula) y confirme que:
1. Aparece el mensaje verde "Tu registro quedó guardado".
2. La fila llegó a Registros con TipoDocumento, Genero, FechaNacimiento, AutorizaDatos = Si y VersionAviso.

Después borre esa fila de prueba a mano.

## Paso 4. App CTA (ATS / AIM / SEI) — nueva página /cta

La página de tiiny.site se reemplaza por **https://granco-tarifas-production.up.railway.app/cta**, dentro de la misma app y con su propio controlador (`/api/cta`).

1. En el proyecto **Granco · Registro público**, reemplace `Código.gs` por `apps-script/registro-publico/RegistroPublico.gs` y publique una **nueva versión** (Implementar ▸ Gestionar implementaciones ▸ ✏️ ▸ Nueva versión). La URL no cambia.
2. Suba los cambios de la app a Railway (no requiere variables nuevas: usa REGISTRO_URL y REGISTRO_TOKEN).
3. Comparta el enlace /cta con la Aeronáutica en lugar del de tiiny.site.

Qué hace:
- El paciente elige grupo (ATS, AIM, SEI) y **quién paga**:
  - **Aeronáutica Civil (convenio):** queda igual que antes: Registros con empresa AERONAUTICA CIVIL, hoja CTA para la cuenta de cobro, correo de aviso, asistencia marcada y formatos automáticos.
  - **Particular:** entra al registro normal (empresa Particular, tipo «CTA ATS · Particular»). No va a la hoja CTA. Recepción confirma la llegada y cobra en caja como a cualquier particular.
- El valor y los exámenes se calculan en el servidor con `public/js/cta-tarifas.js` (copia exacta de la tabla de tiiny.site). Para cambiar un precio se edita solo ese archivo.
- Pide tipo de documento y la autorización de datos (Ley 1581), y le dice al paciente si el registro se guardó o no.

## Paso 5. Proyecto principal (15 min)

Abra el Apps Script de la hoja "Registro Empresas Grancolombiana".

1. **Diagnóstico.** Cree un archivo nuevo `Seguridad_y_Mantenimiento.gs` y pegue `apps-script/proyecto-principal/Seguridad_y_Mantenimiento.gs`. Ejecute ▶ `diagnosticoDuplicados` y lea el registro:
   - Si dice que el archivo NUEVO está activo, en el archivo viejo ("VERSIÓN 2", el que tiene `setupCarpetas`) borre `var PLANTILLAS`, `var CARPETAS`, `generarFormatosPorCC`, `generarUno` y `borrarFormatosPorCC`.
   - Si dice que el VIEJO está activo, **no borre nada todavía** y avíseme: se están usando plantillas antiguas.
   - Caja: si el diagnóstico confirma la versión de 9 columnas, borre `cajaHoja_`, `registrarCobro` y `getResumenCaja` del archivo "CAJA — control de pagos del día" (no se usan desde el 14/07/2026).
2. **Borrados automáticos.** En el archivo de mantenimiento, borre la función `setupTriggers` vieja. Luego ejecute ▶ `apagarBorradosAutomaticos`. El registro debe decir que quitó los disparadores de `eliminarNoAsistentes` y `eliminarDuplicados`.
3. **Código.gs.** Siga `apps-script/proyecto-principal/doGet_reemplazo.gs`:
   - Reemplace `doGet` completo.
   - Borre `doPost`.
   - Reemplace `actualizarAsistio`.
4. Ejecute ▶ `instalarDisparadorFormatos` (genera cada 5 minutos los formatos de los registros CTA).
5. **Cerrar el acceso.** En **Configuración del proyecto**, active "Mostrar el archivo de manifiesto appsscript.json". Abra `appsscript.json` y cambie `"access": "ANYONE_ANONYMOUS"` por `"access": "MYSELF"` (o pegue `apps-script/proyecto-principal/appsscript.json`).
6. Vaya a **Implementar ▸ Gestionar implementaciones ▸ ✏️ Editar** la implementación actual. En Versión elija **Nueva versión**, confirme que "Quién tiene acceso" dice **Solo yo** y haga clic en **Implementar**. Al editar la implementación existente, la URL `/exec` no cambia, así que los accesos directos de Drive siguen funcionando.

## Paso 5b. Caja en pesos y dólares (5 min)

En el proyecto principal:
1. Abra el archivo de la app CTA (el que tiene `hojaCaja_` con 9 columnas). Borre ahí las funciones `registrarCobro` y `getResumenCaja`, y pegue en su lugar el contenido de `apps-script/proyecto-principal/Caja_Moneda.gs`.
2. Reemplace todo el archivo HTML `Tablero` por `apps-script/proyecto-principal/Tablero.html`.
3. Reemplace todo el archivo HTML `CajaVista` por `apps-script/proyecto-principal/CajaVista.html`.
4. Publique una **nueva versión** en Gestionar implementaciones.

Cambios:
- Cada pago tiene un selector **COP $ / USD US$**. Los pacientes FAA aparecen en USD 150 por defecto.
- La hoja Caja guarda la moneda en la columna 10. Los cobros anteriores, sin moneda, se cuentan como pesos.
- El cierre de caja muestra los pesos igual que antes y los dólares en una tarjeta aparte. Nunca se suman entre sí.

## Paso 5c. Anular en vez de Eliminar (5 min)

Hágalo junto con el Paso 5b (el `Tablero.html` nuevo ya trae el botón **⊘ Anular**).

1. En el proyecto principal cree un archivo nuevo `Anulacion.gs` y pegue `apps-script/proyecto-principal/Anulacion.gs`.
2. En `Código.gs` **borre la función `eliminarPaciente`** completa, para que nadie pueda borrar pacientes.
3. Ejecute ▶ `probarAnulacion`. Esto crea en Registros las columnas `Anulado`, `AnuladoPor`, `FechaAnulacion` y `MotivoAnulacion`, y la hoja **Bitácora de anulaciones** (protegida).
4. Publique una **nueva versión** en Gestionar implementaciones.

**Prueba:** haga un registro de prueba, ábralo en el Tablero ▸ **⊘ Anular** ▸ elija quién anula (Recepción 1 o 2) y el motivo "Registro de prueba". Debe desaparecer de la lista, verse con **Ver anulados** y quedar una fila en la Bitácora.

Los formatos en Drive de un paciente anulado **no se borran**.

## Paso 6. Verificar (5 min)

- En una **ventana de incógnito** abra la URL del proyecto principal con `?vista=buscarpdf`. Debe pedir iniciar sesión en Google y **no** mostrar el buscador.
- En un equipo con la sesión de la clínica, abra el Tablero, el buscador de PDF, audiometrías y otorrino. Todos deben funcionar igual que antes.
- Al día siguiente, revise que los registros nocturnos ya no desaparecen.

## Paso 7. Dos semanas después

Cambie `PERMITIR_GET_LEGADO` a `NO` en el proyecto público (para entonces ningún celular tendrá la versión vieja de la app). Cambie también `CLAVE_TABLERO` (`granco2026`), porque estuvo visible en la página de tableros.

---

## Si algo sale mal

- **El Tablero o los formatos no abren:** en Gestionar implementaciones, edite y elija la versión anterior. Avíseme.
- **Los registros de la app no llegan:** revise las variables de Railway del paso 2. El mensaje rojo en la app dice el motivo (token, conexión, documento inválido…).
- **Otra herramienta dejó de funcionar:** probablemente llamaba al proyecto principal sin sesión (por ejemplo, otra app o un portal). Debe pasar a usar la URL del registro público o leer la hoja directamente.

## Pendiente, no incluido en esta fase

- **Certificado médico laboral:** por decisión de la IPS se dejó igual. Riesgo documentado: sale con hallazgos normales fijos y la firma de la médica laboral sin revisión médica. Recomendación: que el médico registre el concepto antes del envío.
- **Bitácora de todos los cambios (no solo anulaciones):** siguiente fase, si se necesita.
- **Historia clínica de respaldo con notas firmadas que no se pueden modificar:** siguiente fase.

---

## Fase 2 · Consentimientos informados (toma de muestras y toxicología) + correo de cierre con encuesta

**Qué hace**

1. El paciente se registra en la app y ve **sus exámenes**. Si tiene laboratorios o toxicología, puede leer y **firmar con el dedo** el consentimiento (GCI-FOR-CIN-001 y/o GCI-FOR-TOX-001) o dejarlo para la sede. Si es menor, firma el acudiente.
2. En la sede, el profesional abre **Consentimientos** (`?vista=consentimientos&clave=<CLAVE_TABLERO>`), le explica el procedimiento y resuelve sus dudas, elige su nombre, marca la confirmación y firma. Se genera el **PDF final con las dos firmas** y su huella SHA-256. Si el paciente no firmó en el celular, se firma todo ahí mismo (pestaña «Sin firmar»).
3. A las **3:00 p. m.** cada paciente atendido ese día recibe **un solo correo** con sus exámenes, sus consentimientos en PDF y el enlace a la **encuesta de satisfacción** (6 preguntas + comentario). Si califica la atención como mala o muy mala, o deja una queja, llega un aviso de PQRS.

Psicología y psiquiatría siguen en MedSystem.

**Dónde queda todo**: en Drive, la carpeta `Consentimientos informados/AAAA-MM` (PDF y firmas). En el libro de Registros, las hojas `Consentimientos`, `Profesionales consentimiento` y `Encuesta satisfacción`, y las columnas nuevas `TokenEncuesta` y `CorreoCierre`.

### Paso 1 · Proyecto «Registro público»
1. Crea el archivo `Consentimientos_comun.gs` y pega `apps-script/comun/Consentimientos_comun.gs`.
2. Crea `ConsentimientosPublico.gs` y pega `apps-script/registro-publico/ConsentimientosPublico.gs`.
3. Reemplaza `RegistroPublico.gs`. Cambian dos cosas: `doPost` atiende `consentimiento` y `encuesta`, y hay columnas nuevas.
4. Opcional: en Propiedades del script, agrega `PQRS_CORREO` con el correo que recibe las quejas. Si no lo pones, se usa el correo del dueño del proyecto.
5. Ejecuta `probarConsentimientos` y **acepta los permisos nuevos de Drive**.
6. Implementar ▸ Gestionar implementaciones ▸ editar la implementación actual ▸ **Nueva versión**. La URL no cambia.

### Paso 2 · Proyecto principal
1. Crea `Consentimientos_comun.gs` con **el mismo contenido** del paso 1.
2. Crea `ConsentimientosProfesional.gs` y pega `apps-script/proyecto-principal/ConsentimientosProfesional.gs`.
3. Crea el archivo HTML `consentimientos` y pega `apps-script/proyecto-principal/consentimientos.html`.
4. En `doGet` de `Código.gs`, después de la línea de `caja`, agrega:
   ```js
   if (vista === 'consentimientos' && p.clave && p.clave === CLAVE_TABLERO) {
     return pagina_('consentimientos', 'Consentimientos');
   }
   ```
5. Ejecuta `probarCorreoCierre`. **No envía nada**: crea las hojas y muestra quiénes recibirían correo hoy. Acepta los permisos.
6. La hoja **Profesionales consentimiento** se crea con **Karen Gabriela Ronderos · Bacterióloga · Reg. 1000688312** para los dos consentimientos, y su nombre aparece ya seleccionado al firmar. Si más adelante otra persona toma muestras, se agrega una fila (Activo = `Si`).
7. Ejecuta **una vez** `instalarDisparadorCorreoCierre`.
8. Implementar ▸ editar las implementaciones en uso ▸ **Nueva versión**.
9. Guarda en los computadores de laboratorio y toma de muestras el marcador: `<URL /exec>?vista=consentimientos&clave=<CLAVE_TABLERO>`.

### Paso 3 · App (Railway)
Al hacer *merge* del PR, Railway publica la app sola. No hay variables nuevas.

### Si cambia un texto del consentimiento
1. Edita `apps-script/comun/Consentimientos_comun.gs` y sube `CONSENT_VERSION`.
2. Corre `node scripts/generar-textos-consentimiento.js`, que actualiza el texto que ve el paciente en la app.
3. Pega el archivo en los dos proyectos.

**Límite de correo**: Gmail gratuito permite unos 100 correos al día. Si se agota, a los que falten no les llega el correo de ese día (queda registrado en el registro de ejecución).
