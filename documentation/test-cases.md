# Escenarios y casos de prueba

## 1. Introducción

**Objetivo:** reunir en un solo lugar los casos de prueba diseñados para SauceDemo (UI), Restful Booker (API) y la prueba de carga, indicar qué riesgo de la [estrategia](strategy.md) cubre cada uno y explicar qué se automatizó y por qué. Los casos salen de la [exploración manual de UI](manual-exploration-ui.md), la [exploración manual de API](manual-exploration-api.md) y el [informe de rendimiento](performance-report.md). No describen funcionalidades ni defectos nuevos.

**Técnicas de diseño:**

| Técnica | Dónde se aplica |
|---|---|
| Partición de equivalencia | `totalprice` en tres clases: número positivo (válido), número negativo y texto no numérico (inválidos). Credenciales válidas e inválidas en `/auth`. Campos del checkout: con texto, vacíos o solo con espacios. |
| Valores límite | Fechas de la reserva: checkout posterior a checkin (válido) frente a checkout anterior (checkin − 5 días). Precio máximo y mínimo del inventario al ordenar. Contador del carrito al pasar de 3 a 2 productos. |
| Tablas de decisión | Escritura en la API: token ausente, inválido o válido × id existente o inexistente, con el código esperado en cada combinación (403, 200/201, 404). |
| Pruebas basadas en riesgo | La prioridad de cada caso viene del nivel del riesgo en la matriz de la estrategia (nivel ≥ 6 = alta, 4 = media, < 4 = baja) y de la prioridad asignada al defecto. |

**Convención de IDs:** `TC-UI-nn` (SauceDemo), `TC-API-nn` (Restful Booker) y `TC-PERF-nn` (carga). Los hallazgos se citan con sus IDs originales: `UI-xx` y `API-xx` (defectos), `OBS-xx` y `OBS-API-xx` (observaciones).

**Estados de automatización:**

- **Automatizado:** hay un test que pasa en CI y protege el comportamiento correcto actual.
- **Automatizado (`test.fail()`):** defecto conocido. El test describe el comportamiento correcto y hoy falla; si el defecto se corrige, Playwright lo reporta como "passed unexpectedly".
- **Candidato:** conviene automatizarlo, pero todavía no existe el test.
- **Manual:** se ejecuta a mano o depende de una decisión pendiente.

## 2. Casos de UI (SauceDemo)

Precondición común, salvo que se indique otra: sesión iniciada con `standard_user` / `secret_sauce` mediante la fixture de [ui/fixtures/app.fixture.ts](../ui/fixtures/app.fixture.ts), carrito vacío y contexto de navegador nuevo. Datos de checkout: `VALID_CUSTOMER` de [ui/data/users.ts](../ui/data/users.ts).

### 2.1 Flujos de negocio

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-UI-01 | Flujo 1: ordenar por precio (menor a mayor) y elegir el más barato y el más caro | Positivo | R-05 | Media | Inventario completo (6 productos). Los productos se eligen leyendo los precios, no por nombre. | 1. Elegir "Price (low to high)".<br>2. Leer nombres y precios.<br>3. Tomar el de precio mínimo y el de precio máximo. | El filtro queda en `lohi`. Los precios están en orden no decreciente (sin asumir orden entre empatados, OBS-11). Se identifican un producto de precio mínimo y uno de precio máximo. | Automatizado | [checkout-price-range.spec.ts](../ui/tests/checkout-price-range.spec.ts) › "ordena por precio, compra el más barato y el más caro y los montos del checkout cuadran" |
| TC-UI-02 | Flujo 1: Subtotal + Impuesto = Total, calculado de forma independiente, y confirmación de la compra | Negocio | R-01, R-11 | Alta | Los 2 productos de TC-UI-01 en el carrito. Oráculo en centavos de [ui/utils/money.ts](../ui/utils/money.ts) (`sumCents`, `taxCents` con 8 % redondeado). | 1. Agregar ambos productos; el contador muestra 2.<br>2. Carrito → Checkout → llenar datos → Continue.<br>3. Leer Item total, Tax y Total.<br>4. Finish. | Overview muestra los mismos 2 productos. Item total = suma calculada en el código; Tax = 8 % redondeado a centavos; Total = Item total + Tax = valor esperado. Se llega a Complete con "Thank you for your order!". | Automatizado | Mismo test que TC-UI-01 |
| TC-UI-03 | Flujo 2: agregar 3 productos y quitar el más caro desde el carrito | Negocio | R-11 | Baja | Sauce Labs Backpack, Bike Light y Bolt T-Shirt (precios distintos, máximo único). | 1. Agregar los 3 productos.<br>2. Abrir el carrito.<br>3. Identificar el de mayor precio y quitarlo. | El contador pasa de 3 a 2. El carrito muestra solo los 2 restantes, sin el más caro y con los mismos datos que antes. | Automatizado | [cart-remove-most-expensive.spec.ts](../ui/tests/cart-remove-most-expensive.spec.ts) › "quita el producto más caro del carrito y exige First Name al continuar sin datos" |
| TC-UI-04 | Flujo 2: continuar el checkout sin datos | Negativo | R-03 | Media | Carrito de TC-UI-03 con 2 productos. Formulario vacío. | 1. Checkout.<br>2. Continue sin llenar ningún campo. | Mensaje "Error: First Name is required"; la página sigue en `checkout-step-one`. | Automatizado | Mismo test que TC-UI-03 |

### 2.2 Login y control de acceso

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-UI-05 | Login con campos vacíos | Negativo | Sin riesgo propio (control de acceso) | Media | Sin sesión. Usuario y contraseña vacíos. | 1. Abrir el login.<br>2. Clic en Login. | "Epic sadface: Username is required"; se queda en el login. | Automatizado | [access-control.spec.ts](../ui/tests/access-control.spec.ts) › "el login con campos vacíos muestra el error de usuario obligatorio" (OBS-09) |
| TC-UI-06 | Usuario bloqueado no puede iniciar sesión | Negativo | Sin riesgo propio (control de acceso) | Media | Sin sesión. `locked_out_user` / `secret_sauce`. | 1. Iniciar sesión con el usuario bloqueado. | "Epic sadface: Sorry, this user has been locked out."; se queda en el login. | Automatizado | [access-control.spec.ts](../ui/tests/access-control.spec.ts) › "locked_out_user no puede iniciar sesión y ve el mensaje de usuario bloqueado" (OBS-12) |
| TC-UI-07 | Acceso directo al inventario sin sesión | Negativo | Sin riesgo propio (control de acceso) | Media | Sin sesión. | 1. Navegar a `/inventory.html`. | Redirección al login con "You can only access '/inventory.html' when you are logged in." | Automatizado | [access-control.spec.ts](../ui/tests/access-control.spec.ts) › "entrar a /inventory.html sin sesión redirige al login con mensaje de acceso" (OBS-10) |
| TC-UI-08 | Expiración de la sesión | Negativo | Sin riesgo propio (control de acceso) | Media | Sesión iniciada con `standard_user`. La expiración de 10 minutos se simula borrando las cookies. | 1. Iniciar sesión.<br>2. Borrar las cookies.<br>3. Recargar. | Se vuelve al login con el mensaje de acceso restringido. | Automatizado | [access-control.spec.ts](../ui/tests/access-control.spec.ts) › "al expirar la sesión (cookie borrada) la recarga lleva al login" (OBS-05) |

**Nota sobre el riesgo de TC-UI-05 a TC-UI-08:** la matriz de la estrategia no tiene un riesgo dedicado al login ni al control de acceso. R-02 trata la mezcla de datos entre usuarios, que se cubre en TC-UI-10. Estos cuatro casos son regresión de controles que hoy funcionan bien (OBS-05, OBS-09, OBS-10 y OBS-12) y se automatizaron según la sección 7 de la [estrategia](strategy.md). Su prioridad es media porque son baratos y protegen la puerta de entrada.

### 2.3 Defectos conocidos

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-UI-09 | Item total exacto con un caso mínimo | Datos | R-01 | Alta | Sauce Labs Bike Light ($9.99) + Sauce Labs Fleece Jacket ($49.99). | 1. Agregar ambos productos.<br>2. Checkout → datos → Continue.<br>3. Leer Item total. | "Item total: $59.98" exactamente, con 2 decimales. Hoy se muestra `$59.980000000000004`. | Automatizado (`test.fail()`) | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-01: Item total de Bike Light + Fleece Jacket se muestra exactamente como $59.98" · hallazgo UI-01 |
| TC-UI-10 | Aislamiento del carrito entre usuarios | Negocio | R-02 | Alta | `standard_user` con Backpack y Bike Light en el carrito; luego `problem_user` en el mismo navegador. | 1. Agregar 2 productos.<br>2. Logout.<br>3. Login con `problem_user`.<br>4. Abrir el carrito. | El carrito del segundo usuario está vacío. Hoy muestra los productos del primero. | Automatizado (`test.fail()`) | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-02: el carrito queda vacío al cerrar sesión y entrar con otro usuario en el mismo navegador" · hallazgo UI-02 |
| TC-UI-11 | Botones sincronizados tras Reset App State | Negativo | R-04 | Media | Backpack y Onesie en el carrito. | 1. Agregar 2 productos.<br>2. Menú → Reset App State.<br>3. Revisar el contador y los botones sin recargar. | Contador oculto y todos los botones en "Add to cart". Hoy siguen en "Remove". | Automatizado (`test.fail()`) | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-03: tras Reset App State los botones vuelven a \"Add to cart\" sin recargar" · hallazgo UI-03 |
| TC-UI-12 | Checkout con campos que solo tienen espacios | Datos | R-03 | Media | Backpack en el carrito. Un espacio en First Name, Last Name y Zip. | 1. Checkout.<br>2. Escribir solo espacios.<br>3. Continue. | Mensaje de error de campo obligatorio y se queda en `checkout-step-one`. Hoy avanza a Overview. | Automatizado (`test.fail()`) | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) › "UI-04: el checkout rechaza First Name, Last Name y Zip con solo espacios" · hallazgo UI-04 |

### 2.4 Casos manuales y candidatos

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-UI-13 | Item total según la combinación y el orden en que se agregan los productos | Datos | R-01 | Alta | Caso mínimo 2: Fleece Jacket + Onesie. Caso A: los 6 productos menos la Onesie, con la Red T-Shirt primero. Caso B: los mismos 5 en el orden del inventario. | 1. Agregar los productos en el orden indicado.<br>2. Checkout → datos → Continue.<br>3. Leer Item total, Tax y Total. | Item total con 2 decimales e igual a la suma esperada en todos los casos ($57.98 y $121.95), sin importar el orden. Hoy el caso mínimo 2 y el caso A muestran error de coma flotante. | Candidato | Hallazgo UI-01 y tabla de combinaciones en [manual-exploration-ui.md](manual-exploration-ui.md). La estrategia (R-01) lo prevé como test parametrizado; hoy solo está automatizado el caso mínimo 1 (TC-UI-09). |
| TC-UI-14 | Desempate al ordenar por precio | Negocio | R-05 | Baja | Sauce Labs Bolt T-Shirt y Sauce Labs Red T-Shirt ($15.99 ambos). | 1. Ordenar por "Price (low to high)".<br>2. Revisar el orden de los productos empatados. | Por definir: no hay requisito de desempate (pregunta abierta 1 de la exploración de UI). | Manual (bloqueado por negocio) | Observación OBS-11 en [manual-exploration-ui.md](manual-exploration-ui.md) |

## 3. Casos de API (Restful Booker)

Precondición común: cada test pide su propio token y crea su propia reserva con datos únicos (`buildBooking()` en [api/data/bookingFactory.ts](../api/data/bookingFactory.ts)), y la elimina al final. Nunca se usan ids fijos, salvo `999999` como id inexistente (R-08, OBS-API-04).

### 3.1 Autenticación y token

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-API-01 | Obtener token con credenciales válidas | Positivo | R-07 | Media | Credenciales públicas de la demo (`admin` / `password123`). | 1. `POST /auth`.<br>2. Leer `token`. | 200 con un `token` de texto no vacío, que sirve para PUT, PATCH y DELETE. | Automatizado | Fixture `token` en [api/fixtures/api.fixture.ts](../api/fixtures/api.fixture.ts): se ejecuta como precondición de todos los tests que usan token; no tiene un test con nombre propio. |
| TC-API-02 | Autenticación con credenciales inválidas | Negativo | R-07 | Media | `admin` con contraseña incorrecta. | 1. `POST /auth`.<br>2. Revisar el código. | 401 Unauthorized. Hoy responde 200 con `{"reason":"Bad credentials"}`. | Automatizado (`test.fail()`) | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-01: POST /auth con credenciales inválidas responde 401" · hallazgo API-01 |
| TC-API-03 | Escritura sin token o con token inválido | Negativo | R-07 | Media | Reserva propia creada en la fixture. Sin header de token, o con `token=abc`. | 1. `PUT /booking/:id` sin token.<br>2. `PUT /booking/:id` con token inválido.<br>3. `DELETE /booking/:id` sin token.<br>4. Consultar la reserva con GET. | 403 en los tres casos. La reserva no cambia y sigue existiendo. | Automatizado | [booking-negative.spec.ts](../api/tests/booking-negative.spec.ts) › "PUT sin token responde 403 y no modifica la reserva", "PUT con token inválido responde 403 y no modifica la reserva", "DELETE sin token responde 403 y la reserva sigue existiendo" |

### 3.2 CRUD de reservas

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-API-04 | CRUD completo de una reserva | Positivo | R-06, R-08 | Alta | Token válido. Payload de `buildBooking()` y de `buildUpdatedBooking()` (todos los campos distintos). | 1. `POST /booking`.<br>2. `GET /booking/:id`.<br>3. `PUT` con token.<br>4. `GET`.<br>5. `DELETE` con token.<br>6. `GET`. | POST 200 con `bookingid` numérico y lo enviado. GET devuelve lo mismo, campo por campo. PUT 200 con los datos nuevos y GET los refleja. DELETE 201 (código documentado, OBS-API-01). GET final 404. Estructura válida y cada respuesta ≤ 2000 ms (umbral de referencia). | Automatizado | [booking-crud.spec.ts](../api/tests/booking-crud.spec.ts) › "crea, consulta, actualiza y elimina una reserva" |
| TC-API-05 | Actualización parcial con PATCH | Positivo | R-06 | Alta | Token válido y reserva propia. Cambios solo en `firstname` y `lastname`. | 1. `PATCH /booking/:id` con token.<br>2. `GET /booking/:id`. | 200. Cambian solo `firstname` y `lastname`; el resto de los campos queda igual. | Automatizado | [booking-crud.spec.ts](../api/tests/booking-crud.spec.ts) › "PATCH actualiza solo firstname y lastname sin tocar el resto" |
| TC-API-06 | Consultar una reserva inexistente | Negativo | R-07 | Media | id `999999`. | 1. `GET /booking/999999`. | 404. | Automatizado | [booking-negative.spec.ts](../api/tests/booking-negative.spec.ts) › "GET de un id inexistente responde 404" |
| TC-API-07 | Actualizar o eliminar una reserva inexistente | Negativo | R-07 | Baja | Token válido; id `999999`; cuerpo válido para el PUT. | 1. `PUT /booking/999999` con token.<br>2. `DELETE /booking/999999` con token. | 404 en ambos casos. Hoy responden 405. | Automatizado (`test.fail()`) | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-05: PUT con token sobre un id inexistente responde 404" y "API-05: DELETE con token sobre un id inexistente responde 404" · hallazgo API-05 |

Tabla de decisión de la escritura (PUT y DELETE), cubierta por TC-API-03, TC-API-04 y TC-API-07:

| Token | Reserva | Código esperado | Caso |
|---|---|---|---|
| Ausente | Existe | 403 | TC-API-03 |
| Inválido | Existe | 403 | TC-API-03 (solo PUT) |
| Válido | Existe | 200 (PUT) / 201 (DELETE) | TC-API-04 |
| Válido | No existe | 404 (hoy 405) | TC-API-07 |

### 3.3 Validaciones de datos

Cada caso cambia una sola variable respecto de una reserva válida.

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-API-08 | Estructura inválida: JSON mal formado y campo obligatorio faltante en PUT | Datos | R-07 | Media | Cuerpo `{"firstname": "QA",` (incompleto). PUT con token y sin `lastname`. | 1. `POST /booking` con el JSON mal formado.<br>2. `PUT /booking/:id` sin `lastname`. | 400 en ambos casos. | Automatizado | [booking-negative.spec.ts](../api/tests/booking-negative.spec.ts) › "POST con JSON mal formado responde 400" y "PUT con token y sin lastname responde 400" |
| TC-API-09 | Crear una reserva sin `firstname` | Datos | R-07 | Alta | Reserva válida sin la clave `firstname`. | 1. `POST /booking`. | 400 con indicación del campo faltante, igual que el PUT de TC-API-08. Hoy responde 500. | Automatizado (`test.fail()`) | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-02: POST /booking sin firstname responde 400" · hallazgo API-02 |
| TC-API-10 | Checkout anterior a checkin | Negocio | R-06 | Alta | Reserva válida con `checkout` = `checkin` − 5 días (valor límite fuera de rango). | 1. `POST /booking`. | 400; la reserva no se crea. Hoy responde 200 y la guarda. PUT y PATCH también aceptan estos datos (confirmado manualmente, findings API-03); el test automatizado cubre solo POST. | Automatizado (`test.fail()`) | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-03: POST /booking con checkout anterior a checkin responde 400" · hallazgo API-03 |
| TC-API-11 | `totalprice` negativo | Negocio | R-06 | Alta | Reserva válida con `totalprice: -111` (clase inválida: negativo). | 1. `POST /booking`. | 400; la reserva no se crea. Hoy responde 200 y la guarda. PUT y PATCH también aceptan estos datos (confirmado manualmente, findings API-03); el test automatizado cubre solo POST. | Automatizado (`test.fail()`) | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-03: POST /booking con totalprice negativo responde 400" · hallazgo API-03 |
| TC-API-12 | `totalprice` no numérico | Datos | R-06 | Alta | Reserva válida con `totalprice: "Qa"` (clase inválida: texto). | 1. `POST /booking`. | 400 indicando que `totalprice` debe ser numérico. Hoy responde 200 y guarda `totalprice: null`. | Automatizado (`test.fail()`) | [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) › "API-04: POST /booking con totalprice no numérico responde 400" · hallazgo API-04 |
| TC-API-13 | Crear una reserva sin autenticación | Negocio | R-07 | Media | Reserva válida, sin token. | 1. `POST /booking` sin token. | Por definir con negocio. Hoy responde 200; es el diseño de la demo, pero en un banco crear transacciones sin autenticación sería inaceptable. | Manual (pendiente de negocio) | Observación OBS-API-03 en [manual-exploration-api.md](manual-exploration-api.md) |

## 4. Caso de rendimiento

| ID | Título | Tipo | Riesgo | Prioridad | Precondiciones y datos | Pasos resumidos | Resultado esperado | Automatización | Referencia |
|---|---|---|---|---|---|---|---|---|---|
| TC-PERF-01 | Carga de `GET /booking` con 10 usuarios concurrentes | Negocio (no funcional) | R-09 | Alta | API pública disponible. Warm-up de 3 × (`GET /ping` + `GET /booking`) excluido de las métricas. Think time de 1 s. | 1. Ramp-up de 0 a 10 VUs en 30 s.<br>2. 2 min sostenidos en 10 VUs.<br>3. Ramp-down de 10 s.<br>4. En cada petición validar status 200, arreglo no vacío y `bookingid` numérico. | Errores < 1 %, P95 < 2000 ms y checks > 99 % (umbrales de referencia, no un SLA). **Local** (corrida oficial): P95 1619.92 ms, 0 % de errores; cumple. **CI** (ejecución CI #9 en `main`): P95 95 ms, 0 % de errores; cumple. | Automatizado | [performance/booking-load.js](../performance/booking-load.js) · resultados locales en [performance-report.md](performance-report.md) · ejecución en CI en [pipeline-report.md](pipeline-report.md) |

## 5. Qué se automatizó y por qué

Criterios usados para decidir:

| Criterio | Cómo se aplicó |
|---|---|
| Riesgo de negocio | Lo primero fue R-01 (montos, nivel 9): TC-UI-02 y TC-UI-09. Luego la integridad de las transacciones (R-06, R-08: TC-API-04 y TC-API-05) y el aislamiento de sesión (R-02: TC-UI-10). |
| Repetibilidad | Solo se automatizó lo determinista. UI-01 y API-01 a API-05 se reproducen siempre; por eso sus casos se volvieron tests con `test.fail()`. |
| Estabilidad del dato | En UI, el oráculo de montos se calcula en el código en centavos y los productos se eligen por precio, no por nombre ni posición. En API, cada test crea sus propios datos y no depende del estado de la instancia pública, que se reinicia cada 10 minutos. |
| Costo de mantenimiento | Page Object Model, selectores `data-test` y esperas explícitas. Los controles de acceso (TC-UI-05 a TC-UI-08) y los negativos de API cuestan poco y casi no cambian. |
| Valor en regresión | Los casos que hoy pasan protegen lo que funciona. Los marcados con `test.fail()` documentan el defecto en el código y avisan cuando se corrige, sin poner CI en rojo. |

Resultado: 25 de los 28 casos están automatizados en Playwright (UI y API) o k6 (rendimiento) y corren en el pipeline de CI.

## 6. Qué quedó manual y por qué

| Caso o hallazgo | Motivo |
|---|---|
| TC-UI-13 (combinaciones y orden de UI-01) | Candidato. El caso mínimo 1 ya cubre el defecto; parametrizar los demás casos aumentaría la cobertura de R-01 con poco costo. Es el siguiente paso recomendado. |
| TC-UI-14 (desempate, OBS-11) | No hay un requisito que defina el orden entre productos con el mismo precio, así que automatizarlo hoy sería inventar el resultado esperado. Es una decisión de negocio: aunque el cambio parezca pequeño, el orden en que se muestran los productos afecta la experiencia del cliente. Por eso se consulta a negocio (OBS-11) antes de fijar un criterio, y mientras tanto la prueba automatizada solo valida que el orden sea no decreciente. |
| TC-API-13 (POST sin autenticación, OBS-API-03) | Es una decisión de negocio, no un defecto confirmado. |
| OBS-06, OBS-07 y OBS-08 (cantidad fija, orden no persistente, usuario sensible a mayúsculas) | Diseño y UX, sin riesgo funcional que justifique el costo de mantener un test. |
| OBS-13 a OBS-16 (`problem_user`, `performance_glitch_user`, `error_user`, `visual_user`) | Bugs sembrados a propósito. Los defectos visuales requieren pruebas de regresión visual, fuera del alcance; el desempeño se evalúa con k6. |
| Revisión en viewport móvil | Exploratoria, fuera del alcance formal de la estrategia. |
| Recibo PDF de "Generate PDF order" (UI-01) | Se comparó a mano con la pantalla. Validarlo en automático exige leer el PDF: bajo retorno frente al test de Overview. |

## 7. Matriz de trazabilidad

| Riesgo | Descripción corta | Casos | Tests automatizados |
|---|---|---|---|
| R-01 | Montos incorrectos (subtotal, impuesto, total) | TC-UI-02, TC-UI-09, TC-UI-13 | [checkout-price-range.spec.ts](../ui/tests/checkout-price-range.spec.ts), [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) (UI-01) |
| R-02 | Mezcla de datos entre usuarios | TC-UI-10 | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) (UI-02) |
| R-03 | Validación débil en el checkout | TC-UI-04, TC-UI-12 | [cart-remove-most-expensive.spec.ts](../ui/tests/cart-remove-most-expensive.spec.ts), [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) (UI-04) |
| R-04 | UI desincronizada tras Reset App State | TC-UI-11 | [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) (UI-03) |
| R-05 | Selección incorrecta del más barato o más caro | TC-UI-01, TC-UI-14 | [checkout-price-range.spec.ts](../ui/tests/checkout-price-range.spec.ts) |
| R-06 | CRUD que no persiste o acepta datos inválidos | TC-API-04, TC-API-05, TC-API-10, TC-API-11, TC-API-12 | [booking-crud.spec.ts](../api/tests/booking-crud.spec.ts), [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) (API-03, API-04) |
| R-07 | Respuestas de error incorrectas | TC-API-01, TC-API-02, TC-API-03, TC-API-06, TC-API-07, TC-API-08, TC-API-09, TC-API-13 | [booking-negative.spec.ts](../api/tests/booking-negative.spec.ts), [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts) (API-01, API-02, API-05), fixture `token` |
| R-08 | Datos compartidos en la API pública | TC-API-04 (y precondición de toda la suite de API) | [booking-crud.spec.ts](../api/tests/booking-crud.spec.ts), [api/fixtures/api.fixture.ts](../api/fixtures/api.fixture.ts) |
| R-09 | Degradación bajo carga | TC-PERF-01 | [performance/booking-load.js](../performance/booking-load.js) |
| R-10 | Flakiness por sitios públicos | Transversal, sin caso propio | Esperas explícitas, tests independientes, retries solo en CI y datos propios en todas las suites |
| R-11 | Flujo de compra que no llega a Complete o pierde productos | TC-UI-02, TC-UI-03 | [checkout-price-range.spec.ts](../ui/tests/checkout-price-range.spec.ts), [cart-remove-most-expensive.spec.ts](../ui/tests/cart-remove-most-expensive.spec.ts) |
| Sin riesgo propio | Login y control de acceso | TC-UI-05 a TC-UI-08 | [access-control.spec.ts](../ui/tests/access-control.spec.ts) |
