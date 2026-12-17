# Prueba técnica QA - Ceiba

[![CI](https://github.com/lauravan96/qa-technical-test/actions/workflows/ci.yml/badge.svg)](https://github.com/lauravan96/qa-technical-test/actions/workflows/ci.yml)

## Descripción

Entrega de la prueba técnica de QA para un cliente bancario. Cubre:

- **UI:** [SauceDemo](https://www.saucedemo.com)
- **API:** [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html)
- **Performance:** pruebas de carga con k6
- **Pipeline:** integración continua con GitHub Actions

Estado actual: entrega completa. Incluye exploración manual, suites de UI y API con Playwright, prueba de carga con k6, pipeline de CI y documentación (estrategia, casos, hallazgos, rendimiento, pipeline y conclusiones).

## Herramientas

- Playwright + TypeScript: pruebas de UI y API en un solo proyecto, con los projects `ui` y `api`
- k6: pruebas de performance
- GitHub Actions: pipeline de CI

## Requisitos

- [Node.js](https://nodejs.org) 22 LTS, la misma versión que usa CI
- npm (viene con Node.js)
- Git
- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) v2.4.0 instalado y en el PATH, para las pruebas de performance. No es una dependencia npm.

Probado en Windows 11 y en CI (ubuntu-latest). Los comandos son portables a macOS (sin rutas de Windows, todo como scripts npm).

## Instalación

```bash
git clone https://github.com/lauravan96/qa-technical-test.git
cd qa-technical-test
npm ci
npx playwright install --with-deps chromium
```

`npm ci` instala las versiones exactas de `package-lock.json` (`@playwright/test`, `typescript` y `@types/node`). Solo se instala Chromium, que es el único navegador del project `ui`.

### k6

```bash
# Windows (una de las dos)
winget install k6 --source winget
choco install k6

# macOS
brew install k6

# Verificar
k6 version
```

## Configuración

No hace falta archivo `.env` ni secretos. Las credenciales que usan los tests son las demo públicas de cada aplicación y están en el código: [ui/data/users.ts](ui/data/users.ts) (SauceDemo) y [api/data/credentials.ts](api/data/credentials.ts) (Restful Booker).

Variables de entorno opcionales:

| Variable | Dónde se usa | Valor por defecto | Para qué |
|---|---|---|---|
| `API_BASE_URL` | [playwright.config.ts](playwright.config.ts), project `api` | `https://restful-booker.herokuapp.com` | Apuntar la suite de API a otra instancia |
| `BASE_URL` | [performance/booking-load.js](performance/booking-load.js) | `https://restful-booker.herokuapp.com` | Apuntar la prueba de carga a otra instancia |
| `CI` | [playwright.config.ts](playwright.config.ts) | sin definir | La define GitHub Actions: activa 2 reintentos, `forbidOnly` y el reporter `github` |

Ejemplo:

```bash
# macOS / Linux
API_BASE_URL=<url> npm run test:api
```

```powershell
# Windows (PowerShell)
$env:API_BASE_URL = "<url>"; npm run test:api
```

## Ejecución

### UI

```bash
npm run test:ui
```

Corre las pruebas de SauceDemo en Chromium (project `ui`).

### API

```bash
npm run test:api
```

La URL base se puede sobrescribir con la variable de entorno `API_BASE_URL` (por defecto `https://restful-booker.herokuapp.com`).

### Todo (UI + API)

```bash
npm test
```

Corre los dos projects de Playwright. No incluye k6.

### Performance

```bash
npm run test:perf
```

Prueba de carga de `GET /booking`: 10 VUs, ramp-up de 30 s, 2 min sostenidos (unos 2,5 min en total). La URL base se puede sobrescribir con `BASE_URL`. Los resultados quedan en `performance/results/` (no se versionan).

### Ver el reporte HTML

```bash
npm run report
```

Abre en el navegador el reporte HTML de la última ejecución de Playwright.

### Pipeline

El workflow de GitHub Actions está en [.github/workflows/ci.yml](.github/workflows/ci.yml). Se ejecuta con cada push a `main` y a ramas `feature/**`, con cada pull request hacia `main` y también de forma manual con `workflow_dispatch`.

Las pruebas de UI y de API corren en paralelo en cada ejecución. La prueba de rendimiento con k6 solo corre en push a `main` o a mano con `run_performance = true`, para no cargar en cada push una API pública compartida. Los reportes `ui-playwright-report`, `api-playwright-report` y `performance-results` quedan como artefactos durante 14 días.

El detalle, cómo descargar los reportes y la evidencia de una ejecución exitosa y una fallida están en [documentation/pipeline-report.md](documentation/pipeline-report.md).

## Reportes

**Local** (ninguno se versiona):

| Carpeta | Contenido |
|---|---|
| `playwright-report/` | Reporte HTML de Playwright; se abre con `npm run report` |
| `test-results/` | Trazas, capturas y videos de los tests que fallan |
| `performance/results/` | `summary.md` y `summary.json` de la última corrida de k6 |

La corrida oficial de k6 quedó guardada en [documentation/evidence/performance/](documentation/evidence/performance/).

**CI** (artefactos de cada ejecución, 14 días):

| Artefacto | Contenido |
|---|---|
| `ui-playwright-report` | `playwright-report/` y `test-results/` del job de UI |
| `api-playwright-report` | `playwright-report/` y `test-results/` del job de API |
| `performance-results` | `performance/results/` del job de k6 |

Se descargan desde la página de la ejecución en GitHub Actions o con `gh run download <run-id> -n <artefacto>`. Un reporte de Playwright descargado se abre con `npx playwright show-report <carpeta>/playwright-report`. Más detalle en [documentation/pipeline-report.md](documentation/pipeline-report.md).

## Resultados

- **Casos de prueba:** 28 (14 UI, 13 API y 1 de rendimiento), de los cuales 25 están automatizados.
- **Tests automatizados:** 26 de Playwright (10 UI y 16 API), 11 de ellos con `test.fail()` para defectos conocidos, más 1 script de k6.
- **Hallazgos:** 9 defectos (4 Alta, 1 Media-Alta, 3 Media y 1 Baja-Media). El principal riesgo es el cálculo de montos (UI-01, R-01).
- **Rendimiento:** con 10 VUs, `GET /booking` cumple los umbrales con 0 % de errores (P95 de 1619.92 ms en local y de 95 ms en CI).
- **Pipeline:** UI y API en cada push y PR, y k6 en `main` o a demanda.

**Documentación:**

- Estrategia de pruebas: [documentation/strategy.md](documentation/strategy.md)
- Exploración manual de UI (SauceDemo): [documentation/manual-exploration-ui.md](documentation/manual-exploration-ui.md)
- Exploración manual de API (Restful Booker): [documentation/manual-exploration-api.md](documentation/manual-exploration-api.md)
- Casos de prueba (fase 4.2): [documentation/test-cases.md](documentation/test-cases.md)
- Informe de hallazgos (defectos UI y API): [documentation/findings.md](documentation/findings.md)
- Informe de la prueba de carga: [documentation/performance-report.md](documentation/performance-report.md)
- Pipeline de CI y evidencia de ejecuciones: [documentation/pipeline-report.md](documentation/pipeline-report.md)
- Conclusiones y respuestas al feedback: [documentation/conclusions.md](documentation/conclusions.md)

## Decisiones técnicas

- **Playwright + TypeScript para UI y API en un solo proyecto:** una sola herramienta, configuración y reporte; los projects `ui` y `api` se pueden correr por separado.
- **Page Object Model en UI:** los selectores y acciones viven en [ui/pages/](ui/pages/), así un cambio en la pantalla se corrige en un solo lugar.
- **`test.fail()` para defectos conocidos:** el test describe el comportamiento correcto y CI sigue en verde; si el defecto se corrige, Playwright avisa con "passed unexpectedly".
- **Oráculo de montos en centavos:** el total esperado se calcula con enteros en [ui/utils/money.ts](ui/utils/money.ts), para que un error de coma flotante no se esconda en el valor esperado.
- **Login por test, sin `storageState`:** cada test tiene un contexto nuevo y su propia sesión, lo que evita que el estado de un test (como el carrito) afecte a otro.
- **Datos propios por test en la API:** cada test crea su reserva, usa el `bookingid` devuelto y la elimina al final, porque la API es pública y compartida ([api/fixtures/api.fixture.ts](api/fixtures/api.fixture.ts)).
- **k6 con warm-up y umbrales:** el `setup()` despierta a Heroku antes de medir y los umbrales (errores < 1 %, P95 < 2000 ms, checks > 99 %) solo miran la fase de carga.
- **Performance solo en `main` o a demanda:** no se somete una API pública compartida a carga en cada push de rama; se mide al integrar.

## Estructura del repositorio

```text
qa-technical-test/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Pipeline de CI (UI, API y performance)
├── api/                           # Tests de API (Restful Booker)
│   ├── clients/                   # AuthClient y BookingClient (llamadas sin aserciones)
│   ├── data/                      # Tipos, credenciales demo y factory de reservas
│   ├── fixtures/                  # token, createdBooking y limpieza de reservas
│   ├── tests/                     # CRUD, negativos y defectos conocidos
│   └── utils/                     # Validación de esquema y tiempos de respuesta
├── ui/                            # Tests de UI (SauceDemo) con Page Object Model
├── performance/
│   ├── booking-load.js            # Prueba de carga k6 de GET /booking
│   └── results/                   # Resumen de cada corrida (no versionado)
├── documentation/
│   ├── strategy.md                # Estrategia de pruebas basada en riesgos
│   ├── manual-exploration-ui.md   # Exploración manual de SauceDemo
│   ├── manual-exploration-api.md  # Exploración manual de Restful Booker
│   ├── test-cases.md              # Casos de prueba y trazabilidad
│   ├── findings.md                # Informe de hallazgos UI y API
│   ├── performance-report.md      # Informe de la prueba de carga
│   ├── pipeline-report.md         # Pipeline de CI y evidencia de ejecuciones
│   ├── conclusions.md             # Conclusiones y respuestas al feedback
│   └── evidence/
│       ├── ui/                    # Capturas, videos y recibo PDF (ver su README.md)
│       ├── api/                   # Colección y environment de Postman
│       ├── performance/           # Resumen de la corrida oficial de k6
│       └── pipeline/              # Capturas de ejecuciones exitosa y fallida
├── playwright.config.ts           # Projects ui y api
├── package.json
├── .gitignore
└── README.md
```
