# Estrategia de pruebas

## 1. Objetivo

Comprobar que las aplicaciones bajo prueba cumplan lo que más importa a un banco: montos exactos (subtotal, impuesto y total), transacciones íntegras de principio a fin y sesiones aisladas entre usuarios. El esfuerzo se prioriza por riesgo y se combinan exploración manual, automatización de UI y API, pruebas de carga y regresión continua en CI. El insumo principal es la [exploración manual de UI](manual-exploration-ui.md).

## 2. Alcance

| Dentro | Fuera |
|---|---|
| SauceDemo con `standard_user`: login, inventario, ordenamiento, carrito, checkout y sesión | Mobile (solo hubo una revisión exploratoria con emulación en DevTools) |
| Restful Booker: autenticación y POST, GET, PUT y DELETE de reservas | Navegadores distintos de Chromium |
| Rendimiento de `GET /booking` | Accesibilidad |
| | Seguridad en profundidad |
| | Usuarios con bugs sembrados (`problem_user`, `error_user`, `visual_user`, `performance_glitch_user`): solo como referencia o control negativo (OBS-13 a OBS-16) |

## 3. Tipos de prueba

| Tipo | Propósito |
|---|---|
| Exploratoria | Conocer el comportamiento real, encontrar defectos y decidir qué automatizar (ya hecha para la UI). |
| Funcional E2E de UI | Validar los flujos de negocio de SauceDemo de punta a punta, en especial los montos del checkout. |
| API | Verificar que el CRUD de reservas persista y devuelva lo enviado, y que los errores sean correctos. |
| Rendimiento (carga) | Medir el tiempo de respuesta y la tasa de error de `GET /booking` bajo usuarios concurrentes. |
| Regresión automatizada en CI | Ejecutar las suites en cada cambio para detectar regresiones a tiempo. |

## 4. Riesgos y matriz de riesgos

| ID | Riesgo | Probabilidad (1-3) | Impacto (1-3) | Nivel (P×I) | Mitigación / prueba asociada |
|---|---|---|---|---|---|
| R-01 | Cálculo o presentación incorrecta de subtotal, impuesto o total (UI-01, confirmado y determinista) | 3 | 3 | 9 | Test E2E que compara Item total, Tax y Total con un valor calculado en el código y exige 2 decimales. Automatizado el caso mínimo 1 (Bike Light + Fleece Jacket) con test.fail(); el caso mínimo 2 y los casos A y B de orden quedan como candidatos a parametrizar (TC-UI-13), con evidencia manual en la exploración de UI. |
| R-02 | Mezcla de datos entre usuarios en el mismo navegador (UI-02, confirmado; requiere un dispositivo compartido) | 2 | 3 | 6 | Test E2E: agregar productos, hacer logout, entrar con otro usuario en el mismo contexto y verificar que el carrito esté vacío. |
| R-03 | Validación débil de entradas en el checkout (UI-04, confirmado) | 2 | 2 | 4 | Test negativo con campos que solo tienen espacios; se espera el error de campo obligatorio. |
| R-04 | Estado de la UI desincronizado tras Reset App State (UI-03, confirmado) | 2 | 2 | 4 | Test que revisa los botones justo después del reset, sin recargar. |
| R-05 | Selección incorrecta del producto más barato o más caro al ordenar por precio, incluido el vacío de desempate (OBS-11) | 2 | 2 | 4 | Test de ordenamiento que compara el orden con los precios leídos y no depende del orden entre empatados hasta que negocio responda. |
| R-06 | CRUD de la API que no persiste o no devuelve lo enviado (hipótesis) | 2 | 3 | 6 | Tests de API: crear la reserva, leerla con GET, actualizarla con PUT y eliminarla con DELETE, comparando campo por campo con el payload enviado. |
| R-07 | Respuestas de error de la API incorrectas o sin validar (hipótesis) | 2 | 2 | 4 | Tests negativos: sin token, token inválido, id inexistente y payload incompleto; se validan el código de estado y el cuerpo. |
| R-08 | Datos compartidos en una API pública: otros usuarios modifican o borran reservas (hipótesis) | 3 | 2 | 6 | Cada test crea su propia reserva con datos únicos, usa el `bookingid` devuelto y la elimina al final; nunca se usan ids fijos. |
| R-09 | Degradación del tiempo de respuesta bajo carga (hipótesis) | 2 | 3 | 6 | Script de k6 sobre `GET /booking` con umbrales de p95 y tasa de error definidos antes de ejecutar. |
| R-10 | Flakiness por depender de sitios públicos (hipótesis) | 2 | 2 | 4 | Esperas explícitas, tests independientes, retries solo en CI y trazas y reportes para separar fallas del entorno de defectos reales. |
| R-11 | Flujo de compra que no llega a Complete o pierde productos del carrito (hipótesis; `error_user` como control negativo, OBS-15) | 1 | 3 | 3 | Test E2E del flujo completo: inventario → carrito → checkout → Complete, verificando los productos en cada paso. |

Leyenda: 1 = bajo, 2 = medio, 3 = alto; nivel ≥ 6 = prioridad alta.

## 5. Priorización

1. **R-01, montos (nivel 9):** el riesgo más alto para un banco, confirmado y determinista. Es lo primero que se automatiza.
2. **R-06 y R-08, integridad de transacciones en la API (nivel 6):** una reserva que no persiste equivale a una transacción perdida. R-08 se ataca al mismo tiempo, porque sin datos propios los tests de R-06 no son confiables. R-11 cubre la integridad del lado de la UI con un solo flujo E2E.
3. **R-02, aislamiento de sesión (nivel 6):** confirmado y con impacto alto, aunque depende de un dispositivo compartido.
4. **R-09, rendimiento (nivel 6):** se mide después de tener cubierta la funcionalidad.
5. **Nivel medio (4):** R-03, R-04, R-05, R-07 y R-10. Son baratos de automatizar y entran como regresión.

Los empates de nivel se resuelven con el criterio de negocio: montos > integridad > sesión.

## 6. Herramientas

| Herramienta | Uso | Justificación |
|---|---|---|
| Playwright + TypeScript | Pruebas E2E de UI y de API en un solo proyecto (projects `ui` y `api`), con Page Object Model | Un solo stack y un solo runner para UI y API, esperas automáticas, trazas y reporte HTML integrados; el tipado reduce errores en los datos de prueba. |
| k6 | Pruebas de carga de `GET /booking` | Scripts en JavaScript versionables, umbrales que hacen fallar la ejecución y fácil integración en CI. |
| GitHub Actions | Pipeline de CI: instalación, ejecución de las suites y publicación de reportes | Vive en el mismo repositorio, sin infraestructura adicional. |
| Chrome DevTools | Exploración manual: localStorage, Network, consola y emulación móvil | Permitió confirmar la causa de UI-01 (cálculo en el cliente) y de UI-02 (carrito en localStorage). |

## 7. Estrategia de automatización

**Qué se automatiza y qué no** (resumen de la sección 5 de la exploración):

| Se automatiza | No se automatiza |
|---|---|
| UI-01 y UI-02 (prioridad 1), UI-03, UI-04 | OBS-06, OBS-07, OBS-08: diseño y UX, sin riesgo funcional |
| OBS-09, OBS-10, OBS-12: regresión de autenticación y control de acceso | OBS-11: pendiente de la respuesta de negocio sobre el desempate |
| OBS-05: expiración simulada borrando la cookie de sesión | OBS-13 a OBS-16: bugs sembrados; el desempeño se evalúa con k6 |

**Principios:**

- **Independencia:** cada test usa un contexto de navegador nuevo y hace su propio login. No se reutiliza `storageState`, para no depender de la expiración de 10 minutos (OBS-05).
- **Datos en la API:** cada test crea su reserva, usa el `bookingid` dinámico y la elimina al final.
- **Esperas:** solo esperas explícitas (por estado de elementos o respuestas), sin sleeps ni `waitForTimeout`.
- **Oráculo de montos:** el total esperado se calcula de forma independiente en el código (precios en centavos y redondeo a 2 decimales); no se copia de la pantalla.
- **Defectos conocidos:** los tests que reproducen UI-01 a UI-04 se marcan con `test.fail()` y una anotación con el ID del defecto. CI queda en verde y avisa cuando el defecto se corrige.
- **Selectores y diseño:** selectores `data-test` y Page Object Model.
- **CI:** retries solo en CI; los reportes HTML se publican como artefactos.
- **Portabilidad:** sin rutas de Windows; todos los comandos se ejecutan como scripts de npm.

## 8. Criterios de entrada y de salida

**Entrada:**

- SauceDemo y Restful Booker disponibles.
- Exploración manual de UI terminada, con sus defectos y preguntas abiertas registrados.
- Entorno preparado: Node.js LTS, dependencias instaladas y navegadores de Playwright descargados.
- Matriz de riesgos revisada y priorización acordada.

**Salida:**

- Cada riesgo de nivel ≥ 6 tiene al menos una prueba asociada en ejecución.
- Las suites `ui` y `api` pasan en CI; los defectos conocidos figuran como `test.fail()` con su ID.
- El script de k6 tiene umbrales definidos y su resultado queda documentado.
- Reportes HTML disponibles como artefactos del pipeline.
- Defectos reportados con evidencia y preguntas abiertas enviadas a negocio.
