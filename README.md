# Prueba técnica QA - Ceiba

[![CI](https://github.com/lauravan96/qa-technical-test/actions/workflows/ci.yml/badge.svg)](https://github.com/lauravan96/qa-technical-test/actions/workflows/ci.yml)

## Descripción

Entrega de la prueba técnica de QA para un cliente bancario. Cubre:

- **UI:** [SauceDemo](https://www.saucedemo.com)
- **API:** [Restful Booker](https://restful-booker.herokuapp.com)
- **Performance:** pruebas de carga con k6
- **Pipeline:** integración continua con GitHub Actions

Estado actual: exploración manual de SauceDemo y de Restful Booker documentada; suites automatizadas de UI y API con Playwright; prueba de carga con k6; pipeline de CI con GitHub Actions.

## Herramientas

- Playwright + TypeScript: pruebas de UI y API en un solo proyecto, con los projects `ui` y `api`
- k6: pruebas de performance
- GitHub Actions: pipeline de CI

## Requisitos

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) instalado y en el PATH, para las pruebas de performance (probado con v2.4.0). No es una dependencia npm.

El resto, por completar.

## Instalación

Por completar.

## Configuración

Por completar.

## Ejecución

### UI

Por completar.

### API

```bash
npm run test:api
```

La URL base se puede sobrescribir con la variable de entorno `API_BASE_URL` (por defecto `https://restful-booker.herokuapp.com`).

### Performance

```bash
npm run test:perf
```

Prueba de carga de `GET /booking`: 10 VUs, ramp-up de 30 s, 2 min sostenidos (unos 2,5 min en total). La URL base se puede sobrescribir con `BASE_URL`. Los resultados quedan en `performance/results/` (no se versionan).

### Pipeline

El workflow de GitHub Actions está en [.github/workflows/ci.yml](.github/workflows/ci.yml). Se ejecuta con cada push a `main` y a ramas `feature/**`, con cada pull request hacia `main` y también de forma manual con `workflow_dispatch`.

Las pruebas de UI y de API corren en paralelo en cada ejecución. La prueba de rendimiento con k6 solo corre en push a `main` o a mano con `run_performance = true`, para no cargar en cada push una API pública compartida. Los reportes `ui-playwright-report`, `api-playwright-report` y `performance-results` quedan como artefactos durante 14 días.

El detalle, cómo descargar los reportes y la evidencia de una ejecución exitosa y una fallida están en [documentation/pipeline-report.md](documentation/pipeline-report.md).

## Reportes

Por completar.

## Resultados

- Estrategia de pruebas: [documentation/strategy.md](documentation/strategy.md)
- Casos de prueba (fase 4.2): [documentation/test-cases.md](documentation/test-cases.md)
- Exploración manual de UI (SauceDemo): [documentation/manual-exploration-ui.md](documentation/manual-exploration-ui.md)
- Exploración manual de API (Restful Booker): [documentation/manual-exploration-api.md](documentation/manual-exploration-api.md)
- Informe de hallazgos (defectos UI y API): [documentation/findings.md](documentation/findings.md)
- Informe de la prueba de carga: [documentation/performance-report.md](documentation/performance-report.md)
- Pipeline de CI y evidencia de ejecuciones: [documentation/pipeline-report.md](documentation/pipeline-report.md)
- Conclusiones y respuestas al feedback: [documentation/conclusions.md](documentation/conclusions.md)

## Decisiones técnicas

Por completar.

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
│   ├── performance-report.md      # Informe de la prueba de carga
│   ├── pipeline-report.md         # Pipeline de CI y evidencia de ejecuciones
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
