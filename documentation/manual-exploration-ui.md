# Exploración manual de UI: SauceDemo

> Documento de exploración inicial (15 y 16 de diciembre de 2026). La versión final de cada hallazgo, con evidencia completa, está en [findings.md](findings.md).

## 1. Objetivo y alcance

**Objetivo:** conocer el comportamiento de la aplicación antes de automatizar, encontrar defectos y separarlos de lo que es diseño, de los bugs sembrados en los usuarios de prueba y de los vacíos de requisito. Con eso se decide qué se automatiza.

**Alcance:**

| Campo | Valor |
|---|---|
| Aplicación | SauceDemo (Swag Labs): https://www.saucedemo.com |
| Fecha | 15 y 16 de diciembre de 2026 |
| Sistema operativo | Windows 11 |
| Navegador | Google Chrome 159.0.8154.108 (64 bits), ventana de incógnito, zoom 100 % |
| Tipo de prueba | Exploratoria manual |
| Áreas | Login, inventario, ordenamiento, carrito, checkout (Your Information, Overview, Complete), menú lateral (Logout, Reset App State, About), sesión |
| Usuarios | standard_user: exploración en profundidad (es el usuario indicado en el enunciado). locked_out_user, problem_user, performance_glitch_user, error_user y visual_user: exploración comparativa de los flujos principales para identificar diferencias de comportamiento; no se exploraron a fondo. |

## 2. Tabla de observaciones

| ID | Defecto | Observación | Usuario | Clasificación | Severidad | Justificación |
|---|---|---|---|---|---|---|
| OBS-01 | UI-01 | En Checkout Overview, "Item total" sale con error de coma flotante (p. ej. `$59.980000000000004`) y no coincide con el recibo PDF ($59.98) | standard_user | Defecto | Media-Alta | El monto mostrado no cuadra con el comprobante; afecta la conciliación. Ver detalle en UI-01 |
| OBS-02 | UI-02 | El carrito se mantiene al cambiar de usuario: queda en localStorage y el logout no lo limpia | standard_user → problem_user | Defecto | Alta | Falla el aislamiento de sesión: un usuario ve los datos de otro |
| OBS-03 | UI-03 | Reset App State vacía el carrito, pero los botones siguen en "Remove" hasta recargar | standard_user | Defecto | Media | La UI no refleja el estado real |
| OBS-04 | UI-04 | El checkout acepta campos que solo tienen espacios | standard_user | Defecto | Media | Falta validación de datos obligatorios |
| OBS-05 | | La sesión expira a los 10 minutos | Todos | Comportamiento esperado / diseño | N/A | Control de seguridad |
| OBS-06 | | La cantidad por producto está fija en 1 | Todos | Comportamiento esperado / diseño | N/A | Decisión de diseño de la aplicación |
| OBS-07 | | El ordenamiento elegido no se conserva al navegar | Todos | Comportamiento esperado / diseño | N/A | Decisión de UX, no rompe ninguna función |
| OBS-08 | | El nombre de usuario distingue mayúsculas y minúsculas | Todos | Comportamiento esperado / diseño | N/A | Comportamiento habitual de autenticación |
| OBS-09 | | El login con campos vacíos se rechaza | Todos | Comportamiento esperado / diseño | N/A | Validación correcta |
| OBS-10 | | Entrar a `/inventory.html` sin sesión muestra "Epic sadface: You can only access '/inventory.html' when you are logged in" | Sin sesión | Comportamiento esperado / diseño | N/A | Control de acceso correcto |
| OBS-11 | | No hay criterio de desempate al ordenar por precio cuando dos productos cuestan lo mismo (Bolt T-Shirt y Red T-Shirt, $15.99) | Todos | Vacío de requisito | N/A | No hay requisito que defina el orden. Queda como pregunta abierta |
| OBS-12 | | `locked_out_user` no puede iniciar sesión (bloqueado) | locked_out_user | Bug sembrado (usuario de prueba) | N/A | Comportamiento intencional del usuario de prueba |
| OBS-13 | | Todas las imágenes son iguales, About lleva a un 404, Last Name no se puede editar y el carrito cambia | problem_user | Bug sembrado (usuario de prueba) | N/A | Comportamiento intencional del usuario de prueba |
| OBS-14 | | Lentitud en la aplicación | performance_glitch_user | Bug sembrado (usuario de prueba) | N/A | Comportamiento intencional del usuario de prueba |
| OBS-15 | | Solo permite agregar Backpack, Bike Light y Onesie; los otros 3 no se agregan ni desde el inventario ni desde el detalle. Los agregados solo se pueden quitar desde el carrito. Last Name no acepta texto, pero el formulario permite continuar. Finish no completa la orden | error_user | Bug sembrado (usuario de prueba) | N/A | Comportamiento intencional; sirve para comprobar que las pruebas detectan fallas |
| OBS-16 | | Defectos visuales de layout (ícono del carrito sobre el filtro, Checkout fuera de posición, títulos y botones desalineados, imagen de un perro en el Backpack). Los precios del inventario son aleatorios y cambian en cada recarga (ej. Backpack $49.73, $90.61, $20.9); el detalle y el carrito muestran el precio real ($29.99) | visual_user | Bug sembrado (usuario de prueba) | N/A | Diseñado para regresión visual; muestra por qué validar montos en cada pantalla |
| OBS-17 | | El menú lateral tiene la opción "Dynamic Catalog" con un carrusel de productos; revisión superficial, sin defectos | standard_user | Comportamiento esperado / diseño | N/A | Funcionalidad no incluida en el enunciado |

**Nota:** prueba exploratoria adicional en viewport móvil (emulación Samsung Galaxy A51 con DevTools) con standard_user: el layout se adapta correctamente. Mobile queda fuera del alcance formal.

## 3. Detalle de defectos

### UI-01: "Item total" con error de coma flotante, distinto del recibo PDF

| Campo | Detalle |
|---|---|
| ID | UI-01 |
| Título | El subtotal "Item total" se muestra con error de coma flotante y no coincide con el recibo PDF (standard_user) |
| Descripción | En Checkout Overview, "Item total" se muestra con decimales de coma flotante sin redondear. El recibo de "Generate PDF order" de la misma orden muestra el monto correcto, así que la aplicación da dos montos distintos para la misma transacción. Tax y Total sí son correctos. |
| Precondiciones | Sesión iniciada con `standard_user`. Carrito vacío. |
| Datos de prueba | Caso 1: Sauce Labs Bike Light ($9.99) + Sauce Labs Fleece Jacket ($49.99). Caso 2: Sauce Labs Fleece Jacket ($49.99) + Sauce Labs Onesie ($7.99). Datos de checkout: cualquier First Name, Last Name y Zip válidos. |
| Pasos | 1. Con el carrito vacío, agregar Sauce Labs Bike Light y Sauce Labs Fleece Jacket.<br>2. Abrir el carrito.<br>3. Clic en Checkout.<br>4. Llenar First Name, Last Name y Zip/Postal Code.<br>5. Clic en Continue.<br>6. Revisar "Item total" en Checkout Overview. |
| Resultado esperado | Item total: $59.98. Tax: $4.80. Total: $64.78. |
| Resultado actual | Item total: **$59.980000000000004**. Tax: $4.80 (correcto). Total: $64.78 (correcto).<br>Caso 2: Item total **$57.980000000000004** (esperado $57.98). Tax $4.64 y Total $62.62 correctos.<br>El recibo de "Generate PDF order" de la misma orden (9:36 AM) muestra Item total $59.98. |
| Severidad | Media-Alta |
| Justificación de severidad | En un contexto bancario, todo monto presentado al cliente debe ser exacto y cuadrar con lo cobrado y con el comprobante. Aquí el subtotal en pantalla ($59.980000000000004) no coincide con el del recibo ($59.98) para la misma transacción, lo que rompe la consistencia de la información financiera. Al acumularse en múltiples transacciones, estas diferencias dificultan la conciliación contable y generan observaciones en auditorías y ante los entes de control que vigilan a las entidades financieras. No se clasifica como Crítica porque el Total cobrado sí es correcto: el error está en la presentación y no en el cobro. |
| Prioridad | Alta |
| Frecuencia / reproducibilidad | Siempre (determinista) |
| Tipo | Funcional: cálculo y presentación de montos |
| Área de impacto | Checkout Overview |
| Riesgo de producto | Alto para un banco: el monto que se muestra debe cuadrar con el cobrado y con el comprobante. Afecta la confianza del cliente y la conciliación. |
| Evidencia | Mínimo (caso 1): [UI-01-07-overview-minimal-bike-light-fleece.png](evidence/ui/UI-01-07-overview-minimal-bike-light-fleece.png)<br>Mínimo (caso 2): [UI-01-08-overview-minimal-fleece-onesie.png](evidence/ui/UI-01-08-overview-minimal-fleece-onesie.png)<br>Recibo: [UI-01-09-receipt-pdf-correct-amount.png](evidence/ui/UI-01-09-receipt-pdf-correct-amount.png), [UI-01-10-receipt.pdf](evidence/ui/UI-01-10-receipt.pdf)<br>Combinaciones: [UI-01-01](evidence/ui/UI-01-01-overview-6-items-ok.png), [UI-01-02](evidence/ui/UI-01-02-overview-without-backpack.png), [UI-01-03](evidence/ui/UI-01-03-overview-without-bike-light.png), [UI-01-04](evidence/ui/UI-01-04-overview-without-bolt-tshirt.png), [UI-01-05 caso A](evidence/ui/UI-01-05-case-a-fail.png), [UI-01-06 caso B](evidence/ui/UI-01-06-case-b-ok.png)<br>Videos: [UI-01-video-exploration.mp4](evidence/ui/UI-01-video-exploration.mp4), [UI-01-video-minimal-console-receipt.mp4](evidence/ui/UI-01-video-minimal-console-receipt.mp4)<br>Índice: [evidence/ui/README.md](evidence/ui/README.md) |
| Logs / consola | Sin errores en consola (incógnito). En Network no hay peticiones durante el checkout, así que el cálculo ocurre en el cliente. |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com/checkout-step-two.html |
| Análisis de causa probable | Los precios se suman como `number` de JavaScript (coma flotante binaria) y el resultado se muestra sin redondear. El impuesto se calcula como el 8 % redondeado a 2 decimales (verificado), por eso Tax y Total salen bien. |

**Dependencia de la combinación y del orden:**

- Con 2 productos, el orden en que se agregan no cambia el resultado.
- Con 3 o más, el resultado depende de los productos **y** del orden en que se agregan. Ejemplo con los mismos 5 productos (los 6 menos la Onesie):
  - Caso A (Red T-Shirt agregada primero): Item total **$121.94999999999999**.
  - Caso B (agregados en el orden del inventario): Item total **$121.95**.
  - En los dos casos Tax es $9.76 y Total $131.71.
- La tabla completa de combinaciones está en [evidence/ui/README.md](evidence/ui/README.md).

Este comportamiento coincide con la suma secuencial en coma flotante: cada suma parcial acumula un error de redondeo distinto según el orden.

### UI-02: el carrito persiste al cambiar de usuario

| Campo | Detalle |
|---|---|
| ID | UI-02 |
| Título | El carrito persiste al cambiar de usuario (aislamiento de sesión) |
| Descripción | El carrito queda guardado en localStorage y el logout no lo limpia. El siguiente usuario que inicia sesión en el mismo navegador ve el carrito del anterior. |
| Precondiciones | Navegador sin sesión activa. |
| Datos de prueba | standard_user y problem_user / secret_sauce |
| Pasos | Resumen inicial; los pasos completos están en [findings.md](findings.md).<br>1. Iniciar sesión con un usuario y agregar productos al carrito.<br>2. Hacer Logout.<br>3. Iniciar sesión con otro usuario en el mismo navegador.<br>4. Revisar el carrito. |
| Resultado esperado | El carrito del segundo usuario está vacío (o muestra solo sus propios productos). |
| Resultado actual | El segundo usuario ve el carrito del primero. |
| Severidad | Alta |
| Prioridad | Alta |
| Frecuencia / reproducibilidad | Ver [findings.md](findings.md) |
| Tipo | Seguridad / aislamiento de sesión |
| Área de impacto | Carrito, Logout, Login |
| Riesgo de producto | Alto para un banco: exponer o mezclar datos entre usuarios que comparten un dispositivo. |
| Evidencia | Ver [findings.md](findings.md) |
| Logs / consola | Ver [findings.md](findings.md) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com |
| Análisis de causa probable | El estado del carrito se guarda en localStorage sin asociarlo al usuario, y el logout no lo borra. |

### UI-03: Reset App State no actualiza los botones

| Campo | Detalle |
|---|---|
| ID | UI-03 |
| Título | Reset App State vacía el carrito, pero los botones siguen en "Remove" hasta recargar |
| Descripción | Después de Reset App State el carrito queda vacío, pero los botones de los productos siguen diciendo "Remove" hasta que se recarga la página. La UI no refleja el estado. |
| Precondiciones | Sesión iniciada con `standard_user`. |
| Datos de prueba | standard_user / secret_sauce; cualquier producto |
| Pasos | Resumen inicial; los pasos completos están en [findings.md](findings.md).<br>1. Agregar productos al carrito desde el inventario.<br>2. Abrir el menú lateral y hacer clic en Reset App State.<br>3. Revisar el contador del carrito y los botones de los productos sin recargar. |
| Resultado esperado | Carrito vacío y todos los botones en "Add to cart". |
| Resultado actual | Carrito vacío, pero los botones siguen en "Remove" hasta recargar. |
| Severidad | Media |
| Prioridad | Media |
| Frecuencia / reproducibilidad | Ver [findings.md](findings.md) |
| Tipo | Funcional / sincronización entre estado y UI |
| Área de impacto | Inventario, menú lateral (Reset App State) |
| Riesgo de producto | Medio: el usuario ve un estado que no es el real y puede tomar decisiones equivocadas. |
| Evidencia | Ver [findings.md](findings.md) |
| Logs / consola | Ver [findings.md](findings.md) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com/inventory.html |
| Análisis de causa probable | Hipótesis por confirmar: el reset limpia el estado guardado, pero no vuelve a renderizar los componentes que ya están en pantalla. |

### UI-04: el checkout acepta campos con solo espacios

| Campo | Detalle |
|---|---|
| ID | UI-04 |
| Título | El checkout acepta campos que solo tienen espacios |
| Descripción | En Checkout: Your Information se puede continuar aunque los campos obligatorios solo tengan espacios. |
| Precondiciones | Sesión iniciada con `standard_user`. |
| Datos de prueba | standard_user / secret_sauce; un espacio en First Name, Last Name y Zip |
| Pasos | Resumen inicial; los pasos completos están en [findings.md](findings.md).<br>1. Con al menos un producto en el carrito, ir a Checkout.<br>2. Escribir solo espacios en First Name, Last Name y Zip/Postal Code.<br>3. Clic en Continue. |
| Resultado esperado | Mensaje de error de campo obligatorio; no se avanza a Overview. |
| Resultado actual | Se avanza a Checkout Overview. |
| Severidad | Media |
| Prioridad | Media |
| Frecuencia / reproducibilidad | Ver [findings.md](findings.md) |
| Tipo | Funcional / validación de entradas |
| Área de impacto | Checkout: Your Information |
| Riesgo de producto | Medio: órdenes con datos de cliente vacíos, que afectan la entrega y la trazabilidad. |
| Evidencia | Ver [findings.md](findings.md) |
| Logs / consola | Ver [findings.md](findings.md) |
| Ambiente | Windows 11 · Google Chrome 159.0.8154.108 (64 bits), incógnito, zoom 100 % · https://www.saucedemo.com/checkout-step-one.html |
| Análisis de causa probable | Hipótesis por confirmar: la validación revisa que el campo no esté vacío, pero no quita los espacios antes de revisar. |

## 4. Preguntas abiertas para negocio

1. **Ordenar por precio con precios iguales (OBS-11):** ¿qué criterio de desempate se espera cuando dos productos cuestan lo mismo (p. ej. Bolt T-Shirt y Red T-Shirt, $15.99)? ¿Por nombre, por orden de inventario o ninguno?
2. **Montos (UI-01):** ¿cuál es la política de redondeo y presentación de montos? ¿Qué monto es el oficial: el de la pantalla o el del comprobante?
3. **Carrito por usuario (UI-02):** ¿el carrito debe pertenecer a cada usuario? ¿Debe borrarse al hacer logout o conservarse para el mismo usuario?
4. **Expiración de sesión (OBS-05):** ¿10 minutos es el valor definido por la política de seguridad?

## 5. Próximos pasos

Qué se convertirá en prueba automatizada (Playwright, proyecto `ui`) y por qué:

| Observación / defecto | Se automatiza | Motivo |
|---|---|---|
| UI-01 (OBS-01) | Sí, prioridad 1 | Es determinista, es el riesgo más alto para un banco y es fácil de parametrizar con datos (casos mínimos, combinaciones y casos A y B de orden). Verifica que Item total, Tax y Total tengan 2 decimales y cuadren con la suma esperada. |
| UI-02 (OBS-02) | Sí, prioridad 1 | Aislamiento de sesión: riesgo de seguridad alto. Se valida el carrito después de logout y login con otro usuario. |
| UI-03 (OBS-03) | Sí | Regresión barata: verificar los botones justo después de Reset App State. |
| UI-04 (OBS-04) | Sí | Validación de entradas con datos negativos (espacios). |
| OBS-09, OBS-10, OBS-12 | Sí, como regresión | Controles de acceso y autenticación que funcionan bien hoy y deben seguir así. |
| OBS-05 | Sí | La expiración se simula borrando la cookie de sesión (sin esperar 10 min) y se valida la redirección al login. |
| OBS-06, OBS-07, OBS-08 | No | Diseño y UX, sin riesgo funcional que justifique el costo de mantenerlas. |
| OBS-11 | No | Depende de la respuesta de negocio (pregunta 1). |
| OBS-13 a OBS-16 | No | Bugs sembrados a propósito en los usuarios de prueba. El desempeño se evaluará con k6, no con pruebas funcionales de UI. |

Los campos pendientes y la evidencia de UI-02, UI-03 y UI-04 se completaron en [findings.md](findings.md).
