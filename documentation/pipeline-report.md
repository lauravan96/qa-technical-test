# Pipeline de CI (GitHub Actions)

Workflow: [.github/workflows/ci.yml](../.github/workflows/ci.yml) · [Ejecuciones](https://github.com/lauravan96/qa-technical-test/actions/workflows/ci.yml)

## Objetivo

Ejecutar la regresión automatizada en cada cambio, para que una regresión se detecte antes de integrarla a `main`. El pipeline instala dependencias, corre las suites de UI y API (y la prueba de carga cuando corresponde), publica los reportes como artefactos y deja la ejecución en verde o en rojo según el resultado.

## Triggers

| Evento | Cuándo | Por qué |
|---|---|---|
| `push` | A `main` y a ramas `feature/**` | Feedback temprano en cada rama de trabajo y verificación al integrar. |
| `pull_request` | Hacia `main` | Valida el resultado del merge antes de aprobar el PR; el reporter `github` deja anotaciones en el PR. |
| `workflow_dispatch` | A mano, desde la pestaña Actions | Volver a correr el pipeline sin hacer un commit; con `run_performance = true` también corre k6. |

Además:

- `concurrency` por rama con `cancel-in-progress`: si llega un push nuevo, se cancela la ejecución anterior de esa rama.
- `permissions: contents: read`: el workflow solo lee el repositorio.

## Jobs

```mermaid
flowchart LR
    T[push / pull_request / workflow_dispatch] --> UI[ui-tests]
    T --> API[api-tests]
    T -. "solo push a main o run_performance=true" .-> PERF[performance]
    UI --> A1[(ui-playwright-report)]
    API --> A2[(api-playwright-report)]
    PERF --> A3[(performance-results)]
```

Los tres jobs son independientes, corren en paralelo en `ubuntu-latest` y cualquiera que falle deja la ejecución en rojo.

### ui-tests (timeout de 20 min)

| Paso | Qué hace |
|---|---|
| Checkout | Descarga el código (`actions/checkout@v4`). |
| Setup Node.js | Node 22 LTS con caché de npm (`actions/setup-node@v4`). |
| Install dependencies | `npm ci`: instalación exacta desde `package-lock.json`. |
| Install Chromium | `npx playwright install --with-deps chromium`: solo el navegador del alcance, con sus dependencias del sistema. |
| Run UI tests | `npm run test:ui`. Con `CI=true` se activan `retries: 2`, `forbidOnly` y el reporter `github`. |
| Upload Playwright report | Sube `playwright-report/` y `test-results/` siempre (`if: always()`), también si los tests fallan. |
| Job summary | Escribe en el resumen del job el resultado y el nombre del artefacto. |

### api-tests (timeout de 10 min)

Los mismos pasos, **sin instalar navegador**: los tests de API solo usan el fixture `request` de Playwright, que hace peticiones HTTP sin abrir un navegador. Ejecuta `npm run test:api`.

### performance (timeout de 10 min)

| Paso | Qué hace |
|---|---|
| Checkout | Descarga el código. |
| Setup k6 | Instala k6 v2.4.0 (`grafana/setup-k6-action@v1`), la misma versión con la que se probó en local. No hace falta Node: k6 no es una dependencia npm. |
| Run load test | `npm run test:perf`: 10 VUs, unos 2,5 min. Si falla un threshold, k6 termina con el código 99 y el job queda en rojo. |
| Upload k6 results | Sube `performance/results/` (`summary.md` y `summary.json`) siempre. |
| Job summary | Copia `summary.md` al resumen del job: métricas y estado de cada threshold. |

## ¿Por qué performance no corre en cada push?

Restful Booker es una API pública, gratuita y compartida. Lanzar 10 usuarios concurrentes durante 2,5 min en cada push de cada rama la castigaría sin necesidad y alargaría el feedback. Por eso la carga se mide **al integrar** (push a `main`, que incluye el merge de un PR) o **a demanda**:

1. Actions → CI → **Run workflow**.
2. Elegir la rama y marcar `run_performance`.

## Artefactos

| Artefacto | Contenido | Retención |
|---|---|---|
| `ui-playwright-report` | Reporte HTML de Playwright y `test-results/` (trazas, capturas y videos de los fallos) | 14 días |
| `api-playwright-report` | Reporte HTML de Playwright y `test-results/` | 14 días |
| `performance-results` | `summary.md` y `summary.json` de k6 | 14 días |

Cómo descargarlos:

- **Desde GitHub:** Actions → elegir la ejecución → sección **Artifacts**, al final de la página.
- **Con GitHub CLI:** `gh run download <run-id> -n ui-playwright-report`.

Para abrir el reporte de Playwright, descomprimirlo y ejecutar `npx playwright show-report <carpeta>/playwright-report`. Una traza se abre con `npx playwright show-trace <archivo>.zip`.

## Cómo se ve un fallo

| Situación | ¿Rompe el pipeline? |
|---|---|
| Test de un defecto conocido marcado con `test.fail()` (UI-01 a UI-04, defectos de la API) que sigue fallando | **No.** Es el comportamiento esperado y queda en verde. |
| Test de un defecto conocido con `test.fail()` que de pronto **pasa** (el defecto se corrigió) | **Sí.** Avisa que hay que quitar `test.fail()` y cerrar el defecto. |
| Test de regresión roto (algo que funcionaba dejó de funcionar) | **Sí.** El job queda en rojo y aparece una anotación en el PR. |
| Test inestable que pasa en un reintento | No, pero el reporte lo marca como *flaky*. |
| Threshold de k6 incumplido (p95, tasa de error o checks) | **Sí.** k6 termina con el código 99. |

Al fallar se ve:

- ❌ en el commit, en el PR y en el badge del README.
- Anotaciones del reporter `github` en el PR y en la ejecución, con el archivo y la línea del test fallido.
- El resumen del job con el resultado y el nombre del artefacto, del que se descargan el reporte HTML y las trazas para analizar el fallo.

## Evidencia

### Ejecución exitosa

La ejecución [CI #2](https://github.com/lauravan96/qa-technical-test/actions/runs/49967933504) se disparó al abrir el PR #4. Pasaron UI tests (10 pruebas) y API tests (16 pruebas), y los dos reportes HTML quedaron como artefactos. El job de rendimiento aparece omitido porque solo corre en main o de forma manual.

![Imagen: ejecución exitosa](evidence/pipeline/CI-01-success-run.png)
![Imagen: anotaciones y artefactos](evidence/pipeline/CI-02-success-artifacts.png)
![Imagen: checks del PR en verde](evidence/pipeline/CI-03-success-pr-checks.png)

Los avisos amarillos de "Node.js 20 is deprecated" no son fallos. GitHub avisa que las acciones `@v4` están migrando a Node 24, y se resuelve actualizando sus versiones más adelante.

### Ejecución fallida

Para demostrar cómo reacciona el pipeline, cambié a propósito el estado esperado del health check de 201 a 200. Fallaron tanto la ejecución del push ([CI #3](https://github.com/lauravan96/qa-technical-test/actions/runs/49969602998)) como la del PR ([CI #4](https://github.com/lauravan96/qa-technical-test/actions/runs/49969609324)). Solo cayó API tests y UI siguió en verde, porque los jobs son independientes. La anotación señala la línea exacta del error (esperado 200, recibido 201) y Playwright reintentó dos veces antes de marcarlo como fallo real. Los reportes se subieron igual gracias a `if: always()`.

![Imagen: ejecución fallida](evidence/pipeline/CI-04-failed-run.png)
![Imagen: anotaciones del fallo](evidence/pipeline/CI-05-failed-annotations.png)
![Imagen: checks fallidos en el PR](evidence/pipeline/CI-06-failed-pr-checks.png)

Después lo deshice con `git revert`, que agrega un commit nuevo sin reescribir el historial, y el pipeline volvió a verde.

![Imagen: pipeline de nuevo en verde](evidence/pipeline/CI-07-reverted-green.png)

### Ejecución en main con prueba de carga

Al hacer merge del PR #4 se disparó la ejecución [CI #9](https://github.com/lauravan96/qa-technical-test/actions/runs/49976048172) en `main`, la primera con los tres jobs. UI tests, API tests y Performance terminaron en verde en 2 min 54 s, y k6 cumplió todos los thresholds.

![Imagen: ejecución en main con los tres jobs](evidence/pipeline/CI-08-main-run.png)
![Imagen: métricas de k6 en CI](evidence/pipeline/CI-09-main-performance-summary.png)

| Métrica | Local (16 dic) | CI (runner de GitHub) |
|---|---|---|
| Peticiones | 906 | 1276 |
| Throughput | 5,60 req/s | 7,92 req/s |
| Promedio | 539 ms | 90 ms |
| Mediana | 215 ms | 69 ms |
| P90 | 1359 ms | 94 ms |
| P95 | 1620 ms | 95 ms |
| Máximo | 2662 ms | 6033 ms |
| Errores | 0 % | 0 % |

La API es la misma, pero los resultados cambian mucho según desde dónde se genera la carga. El runner de GitHub está en un datacenter de Estados Unidos, cerca de Heroku, mientras que la corrida local salió desde Colombia, así que la diferencia es casi toda latencia de red. El máximo de 6033 ms con una mediana de 69 ms muestra la cola larga típica de una API pública compartida. En un proyecto real la carga se generaría desde una ubicación parecida a la de los usuarios del banco.
