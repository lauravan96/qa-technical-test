# Exploración manual de API: Restful Booker

## 1. Objetivo y alcance

**Objetivo:** conocer el comportamiento real de la API antes de automatizar, verificar que el CRUD de reservas persista y devuelva lo enviado, encontrar defectos en la validación y en los códigos de estado, y separarlos de lo que es diseño o comportamiento documentado. Con eso se decide qué se automatiza.

**Alcance:**

| Campo | Valor |
|---|---|
| Aplicación | Restful Booker: https://restful-booker.herokuapp.com |
| Fecha | 16 de diciembre de 2026 |
| Sistema operativo | Windows 11 |
| Herramienta | Postman 12.40.4 |
| Tipo de prueba | Exploratoria manual |
| Endpoints | `POST /auth`, `POST /booking`, `GET /booking`, `GET /booking/:id`, `PUT /booking/:id`, `PATCH /booking/:id`, `DELETE /booking/:id`, `GET /ping` |
| Autenticación | `POST /auth` con `{"username":"admin","password":"password123"}` (credenciales públicas de la demo) devuelve `{"token"}`; PUT, PATCH y DELETE usan el header `Cookie: token=<token>`. En Postman, un script de pre-request de la colección obtiene el token y lo guarda en el environment. |
| Datos | Reservas ficticias (`firstname` "QA", `lastname` "Tester…"); `999999` como id inexistente. La instancia pública se reinicia cada 10 minutos (ver OBS-API-04). |

## 2. Tabla de resultados

| Caso | Esperado | Obtenido | Clasificación |
|---|---|---|---|
| `POST /auth` con credenciales válidas | 200 con `token` | 200 con `token` | Correcto |
| `POST /auth` con credenciales inválidas | 401 | 200 con `{"reason":"Bad credentials"}` | Defecto: **API-01** |
| `POST /booking` con payload válido | 200 con `bookingid` y lo enviado | 200 con `bookingid` y lo enviado | Correcto |
| `GET /booking/:id` de una reserva creada | 200 con los mismos datos | 200 con los mismos datos | Correcto |
| `PUT /booking/:id` con token y payload válido | 200 con los datos nuevos | 200 con los datos nuevos | Correcto |
| `PATCH /booking/:id` con token (solo firstname y lastname) | 200; cambian solo esos campos | 200; cambian solo esos campos | Correcto |
| `DELETE /booking/:id` con token | 2xx | 201 Created | Observación: OBS-API-01 (documentado) |
| `GET /booking/:id` tras eliminar | 404 | 404 | Correcto |
| `GET /booking/999999` (id inexistente) | 404 | 404 | Correcto |
| `PUT /booking/:id` sin token | 403 | 403 | Correcto |
| `PUT /booking/:id` con token inválido (`token=abc`) | 403 | 403 | Correcto |
| `DELETE /booking/:id` sin token | 403 | 403 | Correcto |
| `POST /booking` con JSON mal formado | 400 | 400 | Correcto |
| `PUT /booking/:id` con token y sin `lastname` | 400 | 400 | Correcto |
| `POST /booking` sin `firstname` | 400 | 500 | Defecto: **API-02** |
| `POST /booking` con checkout anterior a checkin | 400 | 200 (la reserva se crea) | Defecto: **API-03** |
| `POST /booking` con `totalprice` negativo (-111) | 400 | 200 (la reserva se crea) | Defecto: **API-03** |
| `PUT /booking/:id` con token y `totalprice` -111 o checkout anterior a checkin | 400 | 200 (se guardan los datos inválidos) | Defecto: **API-03** |
| `PATCH /booking/:id` con token y `totalprice` -131 | 400 | 200 (se guarda el monto negativo) | Defecto: **API-03** |
| `POST /booking` con `totalprice` "Qa" | 400 | 200; `totalprice` se guarda como `null` | Defecto: **API-04** |
| `PUT /booking/999999` con token | 404 | 405 | Defecto: **API-05** |
| `DELETE /booking/999999` con token | 404 | 405 | Defecto: **API-05** |
| `POST /booking` sin token | Según requisito | 200 (no requiere autenticación) | Observación: OBS-API-03 (diseño) |
| `GET /ping` | 200 | 201 | Observación: OBS-API-02 (documentado) |

## 3. Detalle de defectos

### API-01: `/auth` con credenciales inválidas responde 200

| Campo | Detalle |
|---|---|
| ID | API-01 |
| Título | `POST /auth` con credenciales inválidas responde 200 en lugar de 401 |
| Descripción | Ante credenciales inválidas la API responde 200 OK con el cuerpo `{"reason":"Bad credentials"}`. El código de estado indica éxito aunque la autenticación falló. |
| Precondiciones | Ninguna. |
| Datos de prueba | `{"username":"admin","password":"<cualquier valor incorrecto>"}` |
| Pasos | 1. Enviar `POST /auth` con `Content-Type: application/json` y una contraseña incorrecta.<br>2. Revisar el código de estado y el cuerpo. |
| Resultado esperado | 401 Unauthorized. |
| Resultado actual | 200 OK con `{"reason":"Bad credentials"}`. |
| Severidad | Media |
| Justificación de severidad | No se entrega un token, así que no hay acceso indebido. Pero un cliente que valide solo el código de estado puede interpretar el login como exitoso, y los monitores y alertas de intentos fallidos (clave en un banco para detectar fuerza bruta) no los distinguen de los exitosos. |
| Prioridad | Media |
| Frecuencia / reproducibilidad | Siempre (determinista) |
| Tipo | Seguridad / códigos de estado HTTP |
| Área de impacto | Autenticación |
| Riesgo de producto | Medio: integraciones que fallan en silencio y menor trazabilidad de intentos de acceso fallidos. |
| Evidencia | Colección Postman: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json) (petición "Auth - CreateToken"). Test automatizado: `api/tests/known-defects.spec.ts` (API-01). |
| Logs / respuesta | 200 OK · {"reason":"Bad credentials"} |
| Ambiente | Windows 11 · Postman 12.40.4 · https://restful-booker.herokuapp.com/auth |
| Análisis de causa probable | Hipótesis por confirmar: el manejador de `/auth` devuelve el motivo del error en el cuerpo sin cambiar el código de estado por defecto. |

### API-02: `POST /booking` sin `firstname` responde 500

| Campo | Detalle |
|---|---|
| ID | API-02 |
| Título | `POST /booking` sin `firstname` responde 500 en lugar de 400; el PUT ante el mismo caso responde 400 |
| Descripción | Si al crear una reserva falta un campo obligatorio (`firstname`), la API responde 500 Internal Server Error. El PUT con un campo obligatorio faltante responde 400, así que la misma validación se comporta distinto según el método. |
| Precondiciones | Ninguna (el POST no requiere token). |
| Datos de prueba | Reserva válida sin la clave `firstname`. |
| Pasos | 1. Enviar `POST /booking` con una reserva válida a la que se le quitó `firstname`.<br>2. Revisar el código de estado.<br>3. Comparar con un `PUT /booking/:id` con token al que le falta `lastname`. |
| Resultado esperado | 400 Bad Request con indicación del campo faltante, igual que el PUT. |
| Resultado actual | 500 Internal Server Error. El PUT responde 400. |
| Severidad | Alta |
| Justificación de severidad | Un error de validación del cliente provoca un error del servidor: la entrada no se valida antes de procesarla. En un banco, un 500 dispara reintentos automáticos y alertas de incidente, y oculta al consumidor qué dato corregir. La inconsistencia entre POST y PUT muestra que la validación no está centralizada. |
| Prioridad | Alta |
| Frecuencia / reproducibilidad | Siempre (determinista) |
| Tipo | Funcional / validación de entradas y manejo de errores |
| Área de impacto | Creación de reservas |
| Riesgo de producto | Alto: errores 500 ante datos incompletos, reintentos innecesarios y mensajes de error inútiles para el consumidor. |
| Evidencia | Colección Postman: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json) ("Booking - CreateBooking", sin `firstname`). Test: `api/tests/known-defects.spec.ts` (API-02). |
| Logs / respuesta | 500 · Internal Server Error |
| Ambiente | Windows 11 · Postman 12.40.4 · https://restful-booker.herokuapp.com/booking |
| Análisis de causa probable | Hipótesis por confirmar: el POST no valida el esquema y el error ocurre al persistir; el PUT sí valida antes. |

### API-03: `POST /booking` acepta fechas incoherentes y montos negativos

| Campo | Detalle |
|---|---|
| ID | API-03 |
| Título | `POST /booking` acepta checkout anterior a checkin y `totalprice` negativo |
| Descripción | La API crea reservas con reglas de negocio violadas: fecha de salida anterior a la de entrada y precio total negativo (-111). En ambos casos responde 200 y la reserva queda guardada. |
| Precondiciones | Ninguna. |
| Datos de prueba | Caso 1: reserva válida con `checkout` 5 días antes de `checkin`. Caso 2: reserva válida con `totalprice: -111`. En cada caso cambia una sola variable. |
| Pasos | 1. Enviar `POST /booking` con el caso 1.<br>2. Revisar el código y consultar la reserva con `GET /booking/:id`.<br>3. Repetir con el caso 2. |
| Resultado esperado | 400 Bad Request; la reserva no se crea. |
| Resultado actual | 200 OK; la reserva se crea con los datos inválidos. |
| Severidad | Alta |
| Justificación de severidad | Un monto negativo aceptado sin validar es, en un banco, un riesgo directo: puede tratarse como un abono o reembolso indebido y descuadra la conciliación. Las fechas incoherentes rompen cálculos que dependen del período (noches, intereses, cargos). |
| Prioridad | Alta |
| Frecuencia / reproducibilidad | Siempre (determinista) |
| Tipo | Funcional / reglas de negocio |
| Área de impacto | Creación de reservas (POST, PUT y PATCH; PUT y PATCH se confirmaron después, ver findings.md API-03) |
| Riesgo de producto | Alto: datos financieros y de período inválidos persistidos. |
| Evidencia | Colección Postman: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json) ("Booking - CreateBooking"). Tests: `api/tests/known-defects.spec.ts` (dos tests API-03). |
| Logs / respuesta | 200 OK · la reserva se crea con los datos enviados |
| Ambiente | Windows 11 · Postman 12.40.4 · https://restful-booker.herokuapp.com/booking |
| Análisis de causa probable | Hipótesis por confirmar: solo se valida la presencia de los campos, no reglas de dominio (rango de montos ni orden de fechas). |

### API-04: `totalprice` no numérico se acepta y se guarda como `null`

| Campo | Detalle |
|---|---|
| ID | API-04 |
| Título | `POST /booking` con `totalprice` "Qa" responde 200 y guarda `totalprice: null` |
| Descripción | Con un texto en `totalprice` la API no rechaza la petición: crea la reserva y guarda el precio como `null`. El dato enviado se pierde en silencio. |
| Precondiciones | Ninguna. |
| Datos de prueba | Reserva válida con `totalprice: "Qa"` (única variable cambiada). |
| Pasos | 1. Enviar `POST /booking` con `totalprice: "Qa"`.<br>2. Revisar el código y el `totalprice` de la respuesta.<br>3. Consultar la reserva con `GET /booking/:id`. |
| Resultado esperado | 400 Bad Request indicando que `totalprice` debe ser numérico. |
| Resultado actual | 200 OK; `totalprice` se guarda como `null`. |
| Severidad | Alta |
| Justificación de severidad | Una transacción queda registrada sin monto y el cliente recibe una respuesta de éxito. En un banco eso es pérdida silenciosa de integridad: el registro no puede conciliarse y el error no se detecta en el momento. |
| Prioridad | Alta |
| Frecuencia / reproducibilidad | Siempre (determinista) |
| Tipo | Funcional / validación de tipos e integridad de datos |
| Área de impacto | Creación de reservas |
| Riesgo de producto | Alto: registros persistidos sin monto. |
| Evidencia | Colección Postman: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json) ("Booking - CreateBooking"). Test: `api/tests/known-defects.spec.ts` (API-04). |
| Logs / respuesta | 200 OK · "totalprice": null |
| Ambiente | Windows 11 · Postman 12.40.4 · https://restful-booker.herokuapp.com/booking |
| Análisis de causa probable | Hipótesis por confirmar: el valor se convierte a número sin validar el tipo (`Number("Qa")` → `NaN`, que se serializa como `null` en JSON). |

### API-05: PUT y DELETE sobre un id inexistente responden 405

| Campo | Detalle |
|---|---|
| ID | API-05 |
| Título | `PUT` y `DELETE /booking/999999` con token válido responden 405 en lugar de 404 |
| Descripción | Con un token válido, actualizar o eliminar una reserva que no existe responde 405 Method Not Allowed. 405 indica que el método no está permitido en el recurso, no que el recurso no exista. El `GET` del mismo id sí responde 404. |
| Precondiciones | Token válido obtenido con `POST /auth`. |
| Datos de prueba | id `999999`; para el PUT, una reserva válida en el cuerpo. |
| Pasos | 1. Obtener un token.<br>2. Enviar `PUT /booking/999999` con token y un cuerpo válido.<br>3. Enviar `DELETE /booking/999999` con token.<br>4. Revisar los códigos de estado. |
| Resultado esperado | 404 Not Found en ambos casos. |
| Resultado actual | 405 Method Not Allowed en ambos casos. |
| Severidad | Baja-Media |
| Justificación de severidad | No hay pérdida ni alteración de datos. Pero un código incorrecto lleva a los consumidores a manejar mal el error: pueden reintentar, reportarlo como un problema de configuración o no detectar que la reserva ya no existe (por ejemplo, tras un borrado concurrente). |
| Prioridad | Baja |
| Frecuencia / reproducibilidad | Siempre (determinista) |
| Tipo | Funcional / códigos de estado HTTP |
| Área de impacto | Actualización y eliminación de reservas |
| Riesgo de producto | Bajo-Medio: manejo de errores incorrecto en los consumidores. |
| Evidencia | Colección Postman: [restful-booker.postman_collection.json](evidence/api/restful-booker.postman_collection.json) ("Booking - UpdateBooking" y "Booking - DeleteBooking" sobre `999999`). Tests: `api/tests/known-defects.spec.ts` (dos tests API-05). |
| Logs / respuesta | 405 · Method Not Allowed |
| Ambiente | Windows 11 · Postman 12.40.4 · https://restful-booker.herokuapp.com/booking/999999 |
| Análisis de causa probable | Hipótesis por confirmar: la búsqueda del recurso falla y se devuelve un código genérico en lugar de 404. |

## 4. Observaciones

| ID | Observación | Clasificación | Comentario |
|---|---|---|---|
| OBS-API-01 | `DELETE /booking/:id` exitoso responde 201 Created | Comportamiento documentado | Lo habitual sería 200 o 204, pero es el código que documenta la API. Se automatiza con 201 y no se reporta como defecto. |
| OBS-API-02 | `GET /ping` responde 201 Created | Comportamiento documentado | Health check con un código poco habitual (se esperaría 200). Documentado; se usa como verificación de disponibilidad. |
| OBS-API-03 | `POST /booking` no requiere autenticación | Diseño (riesgo para un banco) | Es el diseño de la demo, pero en un contexto bancario crear transacciones sin autenticación sería inaceptable: cualquiera podría crear registros. Queda como pregunta abierta. |
| OBS-API-04 | La instancia pública se reinicia cada 10 minutos y borra reservas y tokens | Restricción del entorno | Los tests no usan ids fijos (salvo `999999` como inexistente): cada test pide su token, crea sus datos y los limpia. Ver R-08 en [strategy.md](strategy.md). |

## 5. Preguntas abiertas para negocio

1. **Autenticación del POST (OBS-API-03):** ¿la creación de reservas debe requerir autenticación?
2. **Reglas de negocio (API-03, API-04):** ¿cuáles son los rangos válidos de `totalprice` (mínimo, máximo, decimales) y las reglas de fechas (checkout posterior a checkin, fechas pasadas)?
3. **Contrato de errores (API-01, API-02, API-05):** ¿hay un contrato definido de códigos de estado y formato del cuerpo de error?

## 6. Próximos pasos

Qué quedó automatizado (Playwright, proyecto `api`) y dónde:

| Caso / defecto | Spec | Cómo |
|---|---|---|
| CRUD completo (POST → GET → PUT → GET → DELETE → GET 404) | `api/tests/booking-crud.spec.ts` | Un `test.step` por llamada; estructura, igualdad campo por campo y tiempo de respuesta contra un umbral de referencia (2000 ms, no es un SLA). |
| PATCH parcial | `api/tests/booking-crud.spec.ts` | Cambia firstname y lastname y verifica que el resto no cambie. |
| Controles negativos (403, 400, 404) y `GET /ping` (OBS-API-02) | `api/tests/booking-negative.spec.ts` | Deben pasar siempre (regresión). |
| API-01 a API-05 | `api/tests/known-defects.spec.ts` | `test.fail()` con anotación del ID. Si un defecto se corrige, el test pasa de forma inesperada y el run lo reporta. |

Capturas de Postman por defecto: ver [evidence/api/](evidence/api/) y la sección Evidencia de cada hallazgo en [findings.md](findings.md).
