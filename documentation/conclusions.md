# Conclusiones y respuestas al feedback

Este documento responde las cinco preguntas de feedback de la prueba. Cada respuesta se basa solo en lo que ya está en el repositorio: la [estrategia](strategy.md), los [casos de prueba](test-cases.md), los [hallazgos](findings.md), el [informe de rendimiento](performance-report.md), el [reporte del pipeline](pipeline-report.md) y los tests automatizados.

## 1. ¿Cuál fue el principal riesgo identificado?

**El principal riesgo es que los montos se calculen o se muestren mal (R-01, nivel 9, el más alto de la matriz).** En un banco, un monto que no cuadra con lo cobrado ni con el comprobante afecta directamente la conciliación y la confianza del cliente.

En mi experiencia validando transacciones, en mi último empleo en Muta y en la competencia World Best Tester de noviembre de 2026, he visto que un solo centavo de diferencia afecta los totales y hace que la información no cuadre. Mientras más transacciones se procesan, más se acumulan las diferencias, y eso termina en reclamos de los clientes.

- **UI-01 (UI):** en Checkout Overview, el Item total de Bike Light + Fleece Jacket aparece como `$59.980000000000004`, mientras que el recibo PDF de la misma orden muestra $59.98. El error es determinista y depende de la combinación de productos y del orden en que se agregan. Con los mismos 5 productos, el caso A da $121.94999999999999 y el caso B da $121.95. → [UI-01](findings.md#ui-01-item-total-con-error-de-coma-flotante-distinto-del-recibo-pdf) · [pantalla](evidence/ui/UI-01-07-overview-minimal-bike-light-fleece.png) · [recibo](evidence/ui/UI-01-09-receipt-pdf-correct-amount.png)
- **Causa probable:** el cálculo se hace en el cliente (Network no muestra peticiones durante el checkout). Los precios se suman en coma flotante y el resultado se muestra sin redondear.
- **El riesgo también existe en el backend:**
  - [API-03](findings.md#api-03-post-booking-acepta-fechas-incoherentes-y-montos-negativos): POST, PUT y PATCH `/booking` aceptan `totalprice` negativo y checkout anterior a checkin.
  - [API-04](findings.md#api-04-totalprice-no-numérico-se-acepta-y-se-guarda-como-null): un `totalprice` de texto (`"Qa"`) responde 200 y se guarda como `null`.
  - En ambos casos queda registrada una transacción con un monto inválido o sin monto, y el cliente recibe una respuesta de éxito.
- **Priorización:** la [matriz de riesgos](strategy.md#4-riesgos-y-matriz-de-riesgos) pone R-01 en primer lugar. El desempate entre riesgos sigue el criterio montos > integridad > sesión ([priorización](strategy.md#5-priorización)).

## 2. ¿Qué pruebas considera prioritarias para una regresión?

**Con las suites automatizadas corriendo en CI en cada cambio, un oráculo de montos independiente de la UI y datos propios en cada test, de modo que el pipeline solo se ponga en rojo por regresiones reales.**

- **CI en cada push y PR:** el pipeline corre con cada push a `main` y a `feature/**` y con cada PR hacia `main`. Los jobs de UI y API corren en paralelo, y k6 corre al integrar a `main` o a demanda. → [pipeline-report.md](pipeline-report.md) · [ci.yml](../.github/workflows/ci.yml)
- **Defectos conocidos con `test.fail()`:**
  - Los 11 tests que reproducen UI-01 a UI-04 y API-01 a API-05 describen el comportamiento correcto y hoy fallan, así que CI sigue en verde.
  - Si un defecto se corrige, Playwright lo reporta como "passed unexpectedly" y el pipeline avisa. → [ui/tests/known-defects.spec.ts](../ui/tests/known-defects.spec.ts) · [api/tests/known-defects.spec.ts](../api/tests/known-defects.spec.ts)
- **Oráculo de montos independiente:** el total esperado se calcula en centavos en el propio código (`sumCents` y `taxCents` en [ui/utils/money.ts](../ui/utils/money.ts)), no se copia de la pantalla. Así, un error de cálculo no puede quedar escondido en el valor esperado.
- **Datos propios por test:**
  - Cada test de API crea su reserva con datos únicos, usa el `bookingid` devuelto y la elimina al final (R-08). → [api/fixtures/api.fixture.ts](../api/fixtures/api.fixture.ts)
  - En UI, cada test usa un contexto de navegador nuevo y hace su propio login.
- **Estabilidad:**
  - Esperas explícitas y selectores `data-test`.
  - Retries solo en CI; un test que pasa en un reintento queda marcado como *flaky*.
  - Reportes HTML y trazas como artefactos durante 14 días.
- **Comprobado en la práctica:** un fallo provocado a propósito puso en rojo [CI #3 y CI #4](pipeline-report.md#ejecución-fallida) con una anotación en la línea exacta del error, y el revert devolvió el pipeline a verde.

## 3. ¿Qué otras pruebas automatizaría si tuviera más tiempo?

**Primero, más cobertura de montos (TC-UI-13 y las validaciones de API-03 en PUT y PATCH). Después, contratos, navegadores, regresión visual y rendimiento comparado contra una línea base.**

1. **TC-UI-13 parametrizado:** caso mínimo 2 (Fleece Jacket + Onesie) y casos A y B de orden. Hoy solo está automatizado el caso mínimo 1 (TC-UI-09). → [test-cases.md](test-cases.md#6-qué-quedó-manual-y-por-qué)
2. **PUT y PATCH con los datos inválidos de API-03:** ya está confirmado manualmente que también aceptan montos negativos y fechas incoherentes (capturas API-03-03 a API-03-06). Falta automatizarlos con `test.fail()`, como el POST. → [API-03](findings.md#api-03-post-booking-acepta-fechas-incoherentes-y-montos-negativos)
3. **Contract testing:** llevar la validación de esquema de [api/utils/schema.ts](../api/utils/schema.ts) a un contrato acordado entre consumidor y proveedor, para detectar a tiempo los cambios de tipos, como el `totalprice: null` de API-04.
4. **Más navegadores:** hoy solo se prueba en Chromium ([alcance](strategy.md#2-alcance)). Agregaría Firefox y WebKit como nuevos projects de Playwright.
5. **Regresión visual:** para defectos como OBS-16 (`visual_user` muestra precios aleatorios), que los tests funcionales no detectan.
6. **k6 en CI contra una línea base:** correrlo de forma periódica y comparar cada resultado con una línea base, no solo con umbrales fijos. → [recomendaciones](performance-report.md#7-recomendaciones-para-un-contexto-bancario)

## 4. ¿Qué oportunidades de mejora identifica en la solución desarrollada?

**Mejoras a la solución de pruebas:**

- **Parametrizar TC-UI-13:** cubrir con datos los demás casos de coma flotante (caso mínimo 2 y casos A y B de orden), no solo el caso mínimo 1.
- **Automatizar API-03 en PUT y PATCH con `test.fail()`:** hoy el test automatizado cubre solo POST.
- **Ejecutar UI en Firefox y WebKit:** hoy solo se prueba en Chromium.
- **k6 comparado contra una línea base:** comparar cada corrida con una línea base y ejecutarlo en un ambiente controlado, no en la instancia pública compartida.
- **Publicar el reporte HTML de Playwright en GitHub Pages:** para consultarlo sin descargar los artefactos de CI.

### Además, mejoras propuestas al producto

**Corregir primero todo lo que afecta los montos, en la UI y en la API, y después el aislamiento de sesión y la validación de entradas.** El orden sigue el criterio montos > integridad > sesión y, después, la severidad.

| Prioridad | Hallazgo | Mejora propuesta |
|---|---|---|
| 1 | [UI-01](findings.md#ui-01-item-total-con-error-de-coma-flotante-distinto-del-recibo-pdf) (Media-Alta) | Calcular los montos en centavos (enteros) o con un tipo decimal y redondear a 2 decimales. Usar un único cálculo para la pantalla y el recibo PDF, de modo que siempre muestren el mismo valor. |
| 2 | [API-04](findings.md#api-04-totalprice-no-numérico-se-acepta-y-se-guarda-como-null) (Alta) | Validar que `totalprice` sea numérico y responder 400 en lugar de guardar `null`. |
| 3 | [API-03](findings.md#api-03-post-booking-acepta-fechas-incoherentes-y-montos-negativos) (Alta) | Validar las reglas de negocio: monto mayor o igual a 0 y checkout posterior al checkin, en POST, PUT y PATCH. |
| 4 | [UI-02](findings.md#ui-02-el-carrito-persiste-al-cambiar-de-usuario) (Alta) | Limpiar el carrito y el localStorage al hacer logout, o guardar el carrito asociado a cada usuario. |
| 5 | [API-02](findings.md#api-02-post-booking-sin-firstname-responde-500) (Alta) | Centralizar la validación de campos obligatorios y responder 400 indicando el campo faltante, igual que el PUT. |
| 6 | [UI-04](findings.md#ui-04-el-checkout-acepta-campos-con-solo-espacios) (Media) | Hoy la orden se completa y el recibo PDF sale con la sección SHIP TO vacía. Hacer trim de los campos y validar los datos obligatorios también en el servidor, no solo en el cliente. |
| 7 | [UI-03](findings.md#ui-03-reset-app-state-no-actualiza-los-botones) (Media) | Volver a renderizar los botones del inventario después de Reset App State. |
| 8 | [API-01](findings.md#api-01-auth-con-credenciales-inválidas-responde-200) (Media) | Responder 401 ante credenciales inválidas, para que los clientes y los monitores de intentos fallidos lo distingan de un login exitoso. |
| 9 | [API-05](findings.md#api-05-put-y-delete-sobre-un-id-inexistente-responden-405) (Baja-Media) | Responder 404 en PUT y DELETE sobre ids inexistentes. |

Quedan dos decisiones pendientes con negocio que no son defectos: el criterio de desempate al ordenar por precio (OBS-11) y si `POST /booking` debe exigir autenticación (OBS-API-03).

## 5. Si estas pruebas fueran llevadas a un proyecto real, ¿qué mejoraría de la estrategia propuesta?

**Trabajaría con criterios acordados y un entorno controlado, en lugar de umbrales de referencia y APIs públicas compartidas, y ampliaría el alcance a seguridad y accesibilidad.**

- **SLA acordado:** definir con negocio el P95/P99, la tasa de error y el throughput de cada operación, y usarlos como thresholds. Hoy los umbrales son solo una referencia. → [limitaciones](performance-report.md#6-limitaciones)
- **Ambiente dedicado:** un ambiente parecido a producción y aislado. Las APIs públicas actuales son compartidas y se reinician cada 10 minutos (OBS-API-04).
- **Datos controlados:** datos de prueba propios y repetibles, para que los resultados se puedan comparar entre corridas.
- **Branch protection:** exigir que los checks de CI pasen antes de hacer merge a `main`.
- **Monitoreo:** seguir CPU, memoria, base de datos y logs durante las pruebas de carga, y sumar pruebas de estrés y de resistencia (soak) y operaciones de escritura. → [recomendaciones](performance-report.md#7-recomendaciones-para-un-contexto-bancario)
- **Seguridad y accesibilidad:** hoy están fuera del alcance ([alcance](strategy.md#2-alcance)). En un banco serían obligatorias, y los hallazgos API-01 y UI-02 y la observación OBS-API-03 ya muestran por qué.

## Resumen de la entrega

| Concepto | Resultado |
|---|---|
| Casos de prueba | 28 (14 UI, 13 API y 1 de rendimiento). 25 están automatizados. Los 3 restantes son TC-UI-13, que es candidato, y TC-UI-14 y TC-API-13, que esperan una decisión de negocio. → [test-cases.md](test-cases.md) |
| Tests automatizados | 26 en Playwright: 10 de UI y 16 de API. De ellos, 15 son de regresión y 11 reproducen defectos conocidos con `test.fail()`. Además, 1 script de k6. → [ui/tests/](../ui/tests/) · [api/tests/](../api/tests/) · [performance/booking-load.js](../performance/booking-load.js) |
| Hallazgos | 9 defectos (4 UI y 5 API): 4 Alta, 1 Media-Alta, 3 Media y 1 Baja-Media. → [findings.md](findings.md) |
| Pipeline | UI y API en cada push y PR; k6 en `main` o a demanda. Hay evidencia de ejecuciones exitosas, de una fallida y de su revert. → [pipeline-report.md](pipeline-report.md) |

**Prueba de carga de GET /booking con 10 VUs.** La tabla compara el resultado local con el de CI.

| Métrica | Local (corrida oficial) | CI (#9, runner de GitHub) |
|---|---|---|
| Peticiones | 906 | 1276 |
| Throughput | 5.60 req/s | 7.92 req/s |
| P95 | 1619.92 ms | 95 ms |
| Máximo | 2661.99 ms | 6033 ms |
| % de errores | 0.00 % | 0.00 % |
| Umbrales (errores < 1 %, P95 < 2000 ms, checks > 99 %) | Cumple | Cumple |

Las dos corridas cumplen los umbrales. La diferencia de P95 se debe casi toda a la latencia de red entre Colombia y Heroku, no al tiempo de servidor. → [performance-report.md](performance-report.md)
