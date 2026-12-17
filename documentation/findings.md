# Informe de hallazgos

## 1. Introducción

Este informe reúne los defectos encontrados en SauceDemo (UI) y en Restful Booker (API). No agrega hallazgos nuevos: consolida lo registrado en la [exploración manual de UI](manual-exploration-ui.md), la [exploración manual de API](manual-exploration-api.md), la [estrategia](strategy.md) y los [casos de prueba](test-cases.md).

El cliente final es un banco, así que el criterio principal para clasificar cada hallazgo es su efecto sobre los montos, la integridad de las transacciones y el aislamiento entre usuarios.

**Convención:** `UI-xx` y `API-xx` son defectos; `R-xx` son riesgos de la [matriz de riesgos](strategy.md); `TC-xx` son casos de [test-cases.md](test-cases.md).

**Tests de defectos conocidos:** cada defecto tiene un test en [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) o [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) marcado con `test.fail()`. El test describe el comportamiento correcto y hoy falla; CI queda en verde y, si el defecto se corrige, Playwright lo reporta como "passed unexpectedly".

## 2. Resumen

| ID | Título | Severidad | Prioridad | Riesgo | Caso | Test automatizado (`test.fail()`) |
|---|---|---|---|---|---|---|
| [UI-01](#ui-01-item-total-con-error-de-coma-flotante-distinto-del-recibo-pdf) | "Item total" con error de coma flotante, distinto del recibo PDF | Media-Alta | Alta | R-01 | TC-UI-09 (TC-UI-13 candidato) | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-01: Item total de Bike Light + Fleece Jacket se muestra exactamente como $59.98" |
| [UI-02](#ui-02-el-carrito-persiste-al-cambiar-de-usuario) | El carrito persiste al cambiar de usuario | Alta | Alta | R-02 | TC-UI-10 | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-02: el carrito queda vacío al cerrar sesión y entrar con otro usuario en el mismo navegador" |
| [UI-03](#ui-03-reset-app-state-no-actualiza-los-botones) | Reset App State no actualiza los botones | Media | Media | R-04 | TC-UI-11 | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-03: tras Reset App State los botones vuelven a \"Add to cart\" sin recargar" |
| [UI-04](#ui-04-el-checkout-acepta-campos-con-solo-espacios) | El checkout acepta campos con solo espacios | Media | Media | R-03 | TC-UI-12 | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-04: el checkout rechaza First Name, Last Name y Zip con solo espacios" |
| [API-01](#api-01-auth-con-credenciales-inválidas-responde-200) | `POST /auth` con credenciales inválidas responde 200 | Media | Media | R-07 | TC-API-02 | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-01: POST /auth con credenciales inválidas responde 401" |
| [API-02](#api-02-post-booking-sin-firstname-responde-500) | `POST /booking` sin `firstname` responde 500 | Alta | Alta | R-07 | TC-API-09 | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-02: POST /booking sin firstname responde 400" |
| [API-03](#api-03-post-booking-acepta-fechas-incoherentes-y-montos-negativos) | POST, PUT y PATCH aceptan fechas incoherentes y montos negativos | Alta | Alta | R-06 | TC-API-10, TC-API-11 | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-03: POST /booking con checkout anterior a checkin responde 400" y "API-03: POST /booking con totalprice negativo responde 400" |
| [API-04](#api-04-totalprice-no-numérico-se-acepta-y-se-guarda-como-null) | `totalprice` no numérico se acepta y se guarda como `null` | Alta | Alta | R-06 | TC-API-12 | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-04: POST /booking con totalprice no numérico responde 400" |
| [API-05](#api-05-put-y-delete-sobre-un-id-inexistente-responden-405) | PUT y DELETE sobre un id inexistente responden 405 | Baja-Media | Baja | R-07 | TC-API-07 | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-05: PUT con token sobre un id inexistente responde 404" y "API-05: DELETE con token sobre un id inexistente responde 404" |

**Totales:** 9 defectos (4 de UI y 5 de API). Por severidad: 4 Alta (UI-02, API-02, API-03, API-04), 1 Media-Alta (UI-01), 3 Media (UI-03, UI-04, API-01) y 1 Baja-Media (API-05). Los tres hallazgos que tocan montos (UI-01, API-03 y API-04) son los más relevantes para el banco.

## 3. Hallazgos de UI (SauceDemo)

### UI-01: "Item total" con error de coma flotante, distinto del recibo PDF

| Campo | Detalle |
|---|---|
| ID | UI-01 |
| Título | El subtotal "Item total" se muestra con error de coma flotante y no coincide con el recibo PDF (standard_user) |
| Descripción | En Checkout Overview, "Item total" se muestra con decimales de coma flotante sin redondear. El recibo de "Generate PDF order" de la misma orden muestra el monto correcto, así que la aplicación da dos montos distintos para la misma transacción. Tax y Total sí son correctos. |
| Precondiciones | Sesión iniciada con `standard_user`. Carrito vacío. |
| Datos de prueba | Caso 1: Sauce Labs Bike Light ($9.99) + Sauce Labs Fleece Jacket ($49.99). Caso 2: Sauce Labs Fleece Jacket ($49.99) + Sauce Labs Onesie ($7.99). Datos de checkout: cualquier First Name, Last Name y Zip válidos. |
| Pasos para reproducir | 1. Con el carrito vacío, agregar Sauce Labs Bike Light y Sauce Labs Fleece Jacket.<br>2. Abrir el carrito.<br>3. Clic en Checkout.<br>4. Llenar First Name, Last Name y Zip/Postal Code.<br>5. Clic en Continue.<br>6. Revisar "Item total" en Checkout Overview. |
| Resultado esperado | Item total: $59.98. Tax: $4.80. Total: $64.78. |
| Resultado actual | Item total: **$59.980000000000004**. Tax: $4.80 (correcto). Total: $64.78 (correcto).<br>Caso 2: Item total **$57.980000000000004** (esperado $57.98). Tax $4.64 y Total $62.62 correctos.<br>El recibo de "Generate PDF order" de la misma orden (9:36 AM) muestra Item total **$59.98**. |
| Severidad | Media-Alta |
| Prioridad | Alta |
| Frecuencia | Siempre (determinista) |
| Tipo | Funcional: cálculo y presentación de montos |
| Área | Checkout Overview |
| Riesgo de producto para un banco | Alto. Todo monto presentado al cliente debe ser exacto y cuadrar con lo cobrado y con el comprobante; aquí el subtotal en pantalla ($59.980000000000004) no coincide con el del recibo ($59.98) para la misma transacción. Al acumularse en muchas transacciones, estas diferencias dificultan la conciliación contable y generan observaciones en auditorías y ante los entes de control. No es Crítica porque el Total cobrado es correcto: el error está en la presentación, no en el cobro. |
| Logs / consola | Sin errores en consola (incógnito). En Network no hay peticiones durante el checkout, así que el cálculo ocurre en el cliente. |
| Evidencia | Caso mínimo 1: [UI-01-07-overview-minimal-bike-light-fleece.png](evidence/ui/UI-01-07-overview-minimal-bike-light-fleece.png)<br>Caso mínimo 2: [UI-01-08-overview-minimal-fleece-onesie.png](evidence/ui/UI-01-08-overview-minimal-fleece-onesie.png)<br>Recibo: [UI-01-09-receipt-pdf-correct-amount.png](evidence/ui/UI-01-09-receipt-pdf-correct-amount.png), [UI-01-10-receipt.pdf](evidence/ui/UI-01-10-receipt.pdf)<br>Combinaciones: [UI-01-01](evidence/ui/UI-01-01-overview-6-items-ok.png), [UI-01-02](evidence/ui/UI-01-02-overview-without-backpack.png), [UI-01-03](evidence/ui/UI-01-03-overview-without-bike-light.png), [UI-01-04](evidence/ui/UI-01-04-overview-without-bolt-tshirt.png), [UI-01-05 caso A](evidence/ui/UI-01-05-case-a-fail.png), [UI-01-06 caso B](evidence/ui/UI-01-06-case-b-ok.png)<br>Videos: [UI-01-video-exploration.mp4](evidence/ui/UI-01-video-exploration.mp4), [UI-01-video-minimal-console-receipt.mp4](evidence/ui/UI-01-video-minimal-console-receipt.mp4)<br>Índice y tabla de combinaciones: [evidence/ui/README.md](evidence/ui/README.md) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com/checkout-step-two.html · 15 y 16 de diciembre de 2026 |
| Test que lo reproduce | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-01: Item total de Bike Light + Fleece Jacket se muestra exactamente como $59.98" (TC-UI-09). El caso mínimo 2 y los casos A y B quedan como candidato a parametrizar (TC-UI-13). |

**Dependencia de la combinación y del orden** (detalle en [manual-exploration-ui.md](manual-exploration-ui.md)):

- Con 2 productos, el orden en que se agregan no cambia el resultado.
- Con 3 o más, el resultado depende de los productos y del orden. Con los mismos 5 productos (los 6 menos la Onesie): caso A (Red T-Shirt primero) da Item total **$121.94999999999999**; caso B (orden del inventario) da **$121.95**. En ambos, Tax $9.76 y Total $131.71.
- Causa probable: los precios se suman como `number` de JavaScript (coma flotante binaria) y el resultado se muestra sin redondear; el impuesto se redondea a 2 decimales, por eso Tax y Total salen bien.

### UI-02: el carrito persiste al cambiar de usuario

| Campo | Detalle |
|---|---|
| ID | UI-02 |
| Título | El carrito persiste al cambiar de usuario (aislamiento de sesión) |
| Descripción | El carrito queda guardado en localStorage y el logout no lo limpia. El siguiente usuario que inicia sesión en el mismo navegador ve el carrito del anterior. |
| Precondiciones | Navegador sin sesión activa. |
| Datos de prueba | `standard_user` y `problem_user` / `secret_sauce`. Productos usados en el test: Sauce Labs Backpack y Sauce Labs Bike Light. |
| Pasos para reproducir | 1. Iniciar sesión con `standard_user` y agregar Sauce Labs Backpack y Sauce Labs Bike Light (el contador muestra 2).<br>2. Hacer Logout.<br>3. Iniciar sesión con `problem_user` en el mismo navegador.<br>4. Abrir el carrito. |
| Resultado esperado | El carrito del segundo usuario está vacío (o muestra solo sus propios productos). |
| Resultado actual | El segundo usuario ve el carrito del primero. Según el test, el contador del header no se muestra tras el cambio de usuario; la fuga solo se ve al abrir el carrito. |
| Severidad | Alta |
| Prioridad | Alta |
| Frecuencia | Siempre (3 de 3: exploración manual, test automatizado y reproducción del 17 dic 2026). |
| Tipo | Seguridad / aislamiento de sesión |
| Área | Carrito, Logout, Login |
| Riesgo de producto para un banco | Alto: exponer o mezclar datos entre usuarios que comparten un dispositivo. |
| Logs / consola | Consola: solo errores 401 de events.backtrace.io (telemetría de terceros, ajenos al defecto). Application, Local Storage: cart-contents = [4,0] (IDs de Backpack y Bike Light) sigue presente después del cambio de usuario. |
| Evidencia | Carrito de standard_user: [UI-02-02-cart-with-2-items.png](evidence/ui/UI-02-02-cart-with-2-items.png)<br>problem_user ve el mismo carrito: [UI-02-05-cart-persists-problem-user.png](evidence/ui/UI-02-05-cart-persists-problem-user.png)<br>Carrito en localStorage: [UI-02-06-localstorage-cart.png](evidence/ui/UI-02-06-localstorage-cart.png)<br>Secuencia completa: UI-02-01 a UI-02-06 en [evidence/ui/](evidence/ui/) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com · 15, 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-02: el carrito queda vacío al cerrar sesión y entrar con otro usuario en el mismo navegador" (TC-UI-10) |

### UI-03: Reset App State no actualiza los botones

| Campo | Detalle |
|---|---|
| ID | UI-03 |
| Título | Reset App State vacía el carrito, pero los botones siguen en "Remove" hasta recargar |
| Descripción | Después de Reset App State el carrito queda vacío, pero los botones de los productos siguen diciendo "Remove" hasta que se recarga la página. La UI no refleja el estado real. |
| Precondiciones | Sesión iniciada con `standard_user`. |
| Datos de prueba | `standard_user` / `secret_sauce`. Productos usados en el test: Sauce Labs Backpack y Sauce Labs Onesie. En la reproducción manual del 17 dic se usaron Sauce Labs Backpack y Sauce Labs Bike Light.|
| Pasos para reproducir | 1. Agregar Sauce Labs Backpack y Sauce Labs Onesie desde el inventario.<br>2. Abrir el menú lateral y hacer clic en Reset App State.<br>3. Sin recargar, revisar el contador del carrito y los botones de los productos. |
| Resultado esperado | Carrito vacío (contador oculto) y todos los botones en "Add to cart". |
| Resultado actual | Carrito vacío, pero los botones siguen en "Remove" hasta recargar. |
| Severidad | Media |
| Prioridad | Media |
| Frecuencia | Siempre (3 de 3: exploración manual, test automatizado y reproducción del 17 dic 2026) |
| Tipo | Funcional / sincronización entre estado y UI |
| Área | Inventario, menú lateral (Reset App State) |
| Riesgo de producto para un banco | Medio: el usuario ve un estado que no es el real y puede tomar decisiones equivocadas. |
| Logs / consola | Consola sin errores propios de la aplicación (solo los 401 de telemetría de events.backtrace.io). El estado se corrige al recargar, lo que indica que la UI no se vuelve a renderizar tras el reset. |
| Evidencia | Productos agregados: [UI-03-01-two-items-added.png](evidence/ui/UI-03-01-two-items-added.png)<br>Tras el reset, botones en Remove: [UI-03-02-reset-buttons-still-remove.png](evidence/ui/UI-03-02-reset-buttons-still-remove.png)<br>Tras recargar: [UI-03-03-after-reload.png](evidence/ui/UI-03-03-after-reload.png) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com/inventory.html · 15, 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-03: tras Reset App State los botones vuelven a \"Add to cart\" sin recargar" (TC-UI-11) |

### UI-04: el checkout acepta campos con solo espacios

| Campo | Detalle |
|---|---|
| ID | UI-04 |
| Título | El checkout acepta campos que solo tienen espacios |
| Descripción | En Checkout: Your Information se puede continuar aunque los campos obligatorios solo tengan espacios. |
| Precondiciones | Sesión iniciada con `standard_user` y al menos un producto en el carrito (en el test, Sauce Labs Backpack). |
| Datos de prueba | `standard_user` / `secret_sauce`; un espacio en First Name, Last Name y Zip/Postal Code. |
| Pasos para reproducir | 1. Con al menos un producto en el carrito, ir a Checkout.<br>2. Escribir solo un espacio en First Name, Last Name y Zip/Postal Code.<br>3. Clic en Continue. |
| Resultado esperado | Mensaje de error de campo obligatorio; la página sigue en `checkout-step-one`. |
| Resultado actual | La orden se completa y el recibo PDF ("Generate PDF order") muestra la sección SHIP TO vacía. |
| Severidad | Media |
| Prioridad | Media |
| Frecuencia | Siempre (3 de 3: exploración manual, test automatizado y reproducción del 17 dic 2026) |
| Tipo | Funcional / validación de entradas |
| Área | Checkout: Your Information |
| Riesgo de producto para un banco | Medio: órdenes con datos de cliente vacíos, que afectan la entrega y la trazabilidad. |
| Logs / consola | Consola sin errores propios de la aplicación; no hay validación del lado del cliente para valores que solo tienen espacios. |
| Evidencia | Campos con solo espacios: [UI-04-03-spaces-entered.png](evidence/ui/UI-04-03-spaces-entered.png)<br>Avanza al Overview: [UI-04-04-overview-accepted.png](evidence/ui/UI-04-04-overview-accepted.png)<br>Orden completada: [UI-04-05-order-complete.png](evidence/ui/UI-04-05-order-complete.png)<br>Recibo PDF con SHIP TO vacío: [UI-04-06-receipt-empty-ship-to.png](evidence/ui/UI-04-06-receipt-empty-ship-to.png) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com/checkout-step-one.html · 15, 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-04: el checkout rechaza First Name, Last Name y Zip con solo espacios" (TC-UI-12) |

## 4. Hallazgos de API (Restful Booker)

**Sobre la evidencia de API:** la [colección de Postman](evidence/api/restful-booker.postman_collection.json) y su [environment](evidence/api/restful-booker.postman_environment.json) contienen las peticiones base, sin respuestas guardadas. Cada defecto se reproduce a partir de la petición indicada cambiando una sola variable (por ejemplo, quitar `firstname` o poner `totalprice: -111`). Las capturas de cada respuesta se tomaron el 17 de diciembre de 2026.

### API-01: `/auth` con credenciales inválidas responde 200

| Campo | Detalle |
|---|---|
| ID | API-01 |
| Título | `POST /auth` con credenciales inválidas responde 200 en lugar de 401 |
| Descripción | Ante credenciales inválidas la API responde 200 OK con el cuerpo `{"reason":"Bad credentials"}`. El código de estado indica éxito aunque la autenticación falló. |
| Precondiciones | Ninguna. |
| Datos de prueba | `{"username":"admin","password":"<cualquier valor incorrecto>"}` (en el test: `wrong-password`). |
| Pasos para reproducir | 1. Enviar `POST /auth` con `Content-Type: application/json` y una contraseña incorrecta.<br>2. Revisar el código de estado y el cuerpo. |
| Resultado esperado | 401 Unauthorized. |
| Resultado actual | 200 OK con `{"reason":"Bad credentials"}`. |
| Severidad | Media |
| Prioridad | Media |
| Frecuencia | Siempre (determinista) |
| Tipo | Seguridad / códigos de estado HTTP |
| Área | Autenticación |
| Riesgo de producto para un banco | Medio. No se entrega un token, así que no hay acceso indebido; pero un cliente que valide solo el código de estado puede interpretar el login como exitoso, y los monitores de intentos fallidos (clave para detectar fuerza bruta) no los distinguen de los exitosos. |
| Logs / respuesta | `200 OK · {"reason":"Bad credentials"}` |
| Evidencia | Respuesta en Postman: [API-01-auth-invalid-200.png](evidence/api/API-01-auth-invalid-200.png)<br>Colección: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json), petición "Auth - CreateToken". |
| Ambiente | Windows 11 · Postman 12.40.4 (exploración) y Playwright (test) · https://restful-booker.herokuapp.com/auth · 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-01: POST /auth con credenciales inválidas responde 401" (TC-API-02) |

### API-02: `POST /booking` sin `firstname` responde 500

| Campo | Detalle |
|---|---|
| ID | API-02 |
| Título | `POST /booking` sin `firstname` responde 500 en lugar de 400; el PUT ante el mismo caso responde 400 |
| Descripción | Si al crear una reserva falta un campo obligatorio (`firstname`), la API responde 500 Internal Server Error. El PUT con un campo obligatorio faltante responde 400, así que la misma validación se comporta distinto según el método. |
| Precondiciones | Ninguna (el POST no requiere token). |
| Datos de prueba | Reserva válida sin la clave `firstname`. |
| Pasos para reproducir | 1. Enviar `POST /booking` con una reserva válida a la que se le quitó `firstname`.<br>2. Revisar el código de estado.<br>3. Comparar con un `PUT /booking/:id` con token al que le falta `lastname`. |
| Resultado esperado | 400 Bad Request con indicación del campo faltante, igual que el PUT. |
| Resultado actual | 500 Internal Server Error. El PUT responde 400. |
| Severidad | Alta |
| Prioridad | Alta |
| Frecuencia | Siempre (determinista) |
| Tipo | Funcional / validación de entradas y manejo de errores |
| Área | Creación de reservas |
| Riesgo de producto para un banco | Alto. Un error de validación del cliente provoca un error del servidor: en un banco, un 500 dispara reintentos automáticos y alertas de incidente, y oculta al consumidor qué dato corregir. La diferencia entre POST y PUT muestra que la validación no está centralizada. |
| Logs / respuesta | `500 · Internal Server Error` |
| Evidencia | Respuesta en Postman: [API-02-post-missing-firstname-500.png](evidence/api/API-02-post-missing-firstname-500.png)<br>Colección: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json), petición "Booking - CreateBooking". |
| Ambiente | Windows 11 · Postman 12.40.4 (exploración) y Playwright (test) · https://restful-booker.herokuapp.com/booking · 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-02: POST /booking sin firstname responde 400" (TC-API-09) |

### API-03: `POST /booking` acepta fechas incoherentes y montos negativos

| Campo | Detalle |
|---|---|
| ID | API-03 |
| Título | POST, PUT y PATCH /booking aceptan checkout anterior a checkin y totalprice negativo |
| Descripción | La API crea reservas con reglas de negocio violadas: fecha de salida anterior a la de entrada y precio total negativo (-111). En ambos casos responde 200 y la reserva queda guardada. |
| Precondiciones | Ninguna. |
| Datos de prueba | Caso 1: reserva válida con `checkout` 5 días antes de `checkin`. Caso 2: reserva válida con `totalprice: -111`. En cada caso cambia una sola variable. |
| Pasos para reproducir | 1. Enviar `POST /booking` con el caso 1.<br>2. Revisar el código y consultar la reserva con `GET /booking/:id`.<br>3. Repetir con el caso 2.<br>4. Crear una reserva válida y enviar `PUT /booking/:id` con token, primero con `totalprice: -111` y luego con checkout anterior a checkin.<br>5. Enviar `PATCH /booking/:id` con token y `{"totalprice": -131}`.<br>6. Consultar con `GET /booking/:id`: los valores inválidos quedaron guardados. |
| Resultado esperado | 400 Bad Request; la reserva no se crea. |
| Resultado actual | 200 OK; la reserva se crea con los datos inválidos. PUT y PATCH sobre una reserva existente también responden 200 y guardan el monto negativo (-111 con PUT, -131 con PATCH) y el checkout anterior a checkin (PUT), confirmado con GET /booking/:id. |
| Severidad | Alta |
| Prioridad | Alta |
| Frecuencia | Siempre (determinista) |
| Tipo | Funcional / reglas de negocio |
| Área | Creación y actualización de reservas (POST, PUT y PATCH) |
| Riesgo de producto para un banco | Alto. Un monto negativo aceptado sin validar puede tratarse como un abono o reembolso indebido y descuadra la conciliación. Las fechas incoherentes rompen cálculos que dependen del período (noches, intereses, cargos). |
| Logs / respuesta | `200 OK` · la reserva se crea con los datos enviados |
| Evidencia | POST, checkout anterior a checkin: [API-03-01-checkout-before-checkin-200.png](evidence/api/API-03-01-checkout-before-checkin-200.png)<br>POST, monto negativo: [API-03-02-negative-totalprice-200.png](evidence/api/API-03-02-negative-totalprice-200.png)<br>PUT, monto negativo: [API-03-03-put-negative-totalprice-200.png](evidence/api/API-03-03-put-negative-totalprice-200.png)<br>PUT, fechas incoherentes: [API-03-04-put-checkout-before-checkin-200.png](evidence/api/API-03-04-put-checkout-before-checkin-200.png)<br>PATCH, monto negativo: [API-03-05-patch-negative-totalprice-200.png](evidence/api/API-03-05-patch-negative-totalprice-200.png)<br>GET tras el PATCH: [API-03-06-get-after-patch.png](evidence/api/API-03-06-get-after-patch.png)<br>Colección: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json), peticiones "Booking - CreateBooking", "Booking - UpdateBooking" y "Booking - PartialUpdateBooking". |
| Ambiente | Windows 11 · Postman 12.40.4 (exploración) y Playwright (test) · https://restful-booker.herokuapp.com/booking · 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-03: POST /booking con checkout anterior a checkin responde 400" (TC-API-10) y "API-03: POST /booking con totalprice negativo responde 400" (TC-API-11) |

### API-04: `totalprice` no numérico se acepta y se guarda como `null`

| Campo | Detalle |
|---|---|
| ID | API-04 |
| Título | `POST /booking` con `totalprice` "Qa" responde 200 y guarda `totalprice: null` |
| Descripción | Con un texto en `totalprice` la API no rechaza la petición: crea la reserva y guarda el precio como `null`. El dato enviado se pierde en silencio. |
| Precondiciones | Ninguna. |
| Datos de prueba | Reserva válida con `totalprice: "Qa"` (única variable cambiada). |
| Pasos para reproducir | 1. Enviar `POST /booking` con `totalprice: "Qa"`.<br>2. Revisar el código y el `totalprice` de la respuesta.<br>3. Consultar la reserva con `GET /booking/:id`. |
| Resultado esperado | 400 Bad Request indicando que `totalprice` debe ser numérico. |
| Resultado actual | 200 OK; `totalprice` se guarda como `null`. |
| Severidad | Alta |
| Prioridad | Alta |
| Frecuencia | Siempre (determinista) |
| Tipo | Funcional / validación de tipos e integridad de datos |
| Área | Creación de reservas |
| Riesgo de producto para un banco | Alto. Una transacción queda registrada sin monto y el cliente recibe una respuesta de éxito: pérdida silenciosa de integridad. El registro no puede conciliarse y el error no se detecta en el momento. |
| Logs / respuesta | `200 OK · "totalprice": null` |
| Evidencia | Respuesta en Postman: [API-04-totalprice-text-null.png](evidence/api/API-04-totalprice-text-null.png)<br>Colección: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json), petición "Booking - CreateBooking". |
| Ambiente | Windows 11 · Postman 12.40.4 (exploración) y Playwright (test) · https://restful-booker.herokuapp.com/booking · 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-04: POST /booking con totalprice no numérico responde 400" (TC-API-12) |

### API-05: PUT y DELETE sobre un id inexistente responden 405

| Campo | Detalle |
|---|---|
| ID | API-05 |
| Título | `PUT` y `DELETE /booking/999999` con token válido responden 405 en lugar de 404 |
| Descripción | Con un token válido, actualizar o eliminar una reserva que no existe responde 405 Method Not Allowed. 405 indica que el método no está permitido en el recurso, no que el recurso no exista. El `GET` del mismo id sí responde 404. |
| Precondiciones | Token válido obtenido con `POST /auth`. |
| Datos de prueba | id `999999`; para el PUT, una reserva válida en el cuerpo. |
| Pasos para reproducir | 1. Obtener un token.<br>2. Enviar `PUT /booking/999999` con token y un cuerpo válido.<br>3. Enviar `DELETE /booking/999999` con token.<br>4. Revisar los códigos de estado. |
| Resultado esperado | 404 Not Found en ambos casos. |
| Resultado actual | 405 Method Not Allowed en ambos casos. |
| Severidad | Baja-Media |
| Prioridad | Baja |
| Frecuencia | Siempre (determinista) |
| Tipo | Funcional / códigos de estado HTTP |
| Área | Actualización y eliminación de reservas |
| Riesgo de producto para un banco | Bajo-Medio. No hay pérdida ni alteración de datos, pero un código incorrecto lleva a los consumidores a manejar mal el error: pueden reintentar, reportarlo como un problema de configuración o no detectar que la reserva ya no existe (por ejemplo, tras un borrado concurrente). |
| Logs / respuesta | `405 · Method Not Allowed` |
| Evidencia | PUT: [API-05-put-nonexistent-405.png](evidence/api/API-05-put-nonexistent-405.png)<br>DELETE: [API-05-delete-nonexistent-405.png](evidence/api/API-05-delete-nonexistent-405.png)<br>Colección: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json), petición "Booking - UpdateBooking" y "Booking - DeleteBooking". |
| Ambiente | Windows 11 · Postman 12.40.4 (exploración) y Playwright (test) · https://restful-booker.herokuapp.com/booking/999999 · 16 y 17 de diciembre de 2026 |
| Test que lo reproduce | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-05: PUT con token sobre un id inexistente responde 404" y "API-05: DELETE con token sobre un id inexistente responde 404" (TC-API-07) |

## 5. Observaciones que no son defectos

Se registran para que no se reporten como defectos. El detalle completo está en la [exploración de UI](manual-exploration-ui.md) (sección 2) y la [exploración de API](manual-exploration-api.md) (sección 4).

| ID | Observación | Clasificación | Por qué es relevante |
|---|---|---|---|
| OBS-05 | La sesión de SauceDemo expira a los 10 minutos | Diseño | Control de seguridad. Se automatiza como regresión (TC-UI-08). Pregunta abierta: ¿es el valor de la política? |
| OBS-11 | No hay criterio de desempate al ordenar por precio (Bolt T-Shirt y Red T-Shirt, $15.99) | Vacío de requisito | Pendiente de negocio (TC-UI-14); el test de ordenamiento no asume orden entre empatados. |
| OBS-12 a OBS-16 | Comportamientos de `locked_out_user`, `problem_user`, `performance_glitch_user`, `error_user` y `visual_user` | Bugs sembrados en los usuarios de prueba | Fuera de alcance. OBS-16 (`visual_user` muestra precios aleatorios en el inventario) muestra por qué validar montos en cada pantalla. |
| OBS-API-01 | `DELETE /booking/:id` exitoso responde 201 Created | Comportamiento documentado | Se automatiza con 201. |
| OBS-API-02 | `GET /ping` responde 201 Created | Comportamiento documentado | Se usa como verificación de disponibilidad. |
| OBS-API-03 | `POST /booking` no requiere autenticación | Diseño de la demo | En un banco sería inaceptable crear transacciones sin autenticación. Pendiente de negocio (TC-API-13). |
| OBS-API-04 | La instancia pública se reinicia cada 10 minutos | Restricción del entorno | Cada test crea y limpia sus propios datos (R-08). |
