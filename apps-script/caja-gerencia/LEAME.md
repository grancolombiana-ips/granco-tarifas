# Caja del día para gerencia (abogadoctor + cuenta de la IPS)

Proyecto aparte, solo de consulta. El sistema interno sigue cerrado como estaba.

## Instalación (10 min, con la cuenta ipsserviciosgrancolombiana@gmail.com)

1. Entre a https://script.google.com y cree un **proyecto nuevo**. Nómbrelo «Granco · Caja gerencia».
2. Configuración del proyecto (engranaje) → marque **Mostrar el archivo de manifiesto "appsscript.json"**.
3. Reemplace el contenido de `appsscript.json` por el de este paquete.
4. Reemplace `Código.gs` por el contenido de `Caja.gs`.
5. Cree un archivo HTML llamado exactamente **CajaVista** y pegue `CajaVista.html`.
6. Implementar → Nueva implementación → Aplicación web.
   - Ejecutar como: **Usuario que accede a la aplicación web**
   - Quién tiene acceso: **Cualquier usuario con cuenta de Google**
   - Implementar y copie la URL (termina en /exec).
7. Abra la URL con cada cuenta (servicios y abogadoctor) y acepte los permisos la primera vez.

## Quién entra
- Solo las cuentas de la lista PERMITIDOS: ipsserviciosgrancolombiana@gmail.com y abogadoctor@gmail.com.
- Cualquier otra cuenta ve «Acceso no autorizado», aunque tenga el enlace.
- La página solo lee la hoja Caja; no puede registrar ni borrar cobros.

## Si dice «no se puede abrir» o «no autorizado» con la cuenta correcta
Pasa cuando hay varias cuentas de Google abiertas en el mismo navegador: Google usa la primera.
Abra el enlace en una ventana de incógnito o en un perfil de Chrome con una sola cuenta.
