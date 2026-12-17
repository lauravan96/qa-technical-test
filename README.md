# Prueba técnica QA - Ceiba

## Descripción

Entrega de la prueba técnica de QA para un cliente bancario. Cubre:

- **UI:** [SauceDemo](https://www.saucedemo.com)
- **API:** [Restful Booker](https://restful-booker.herokuapp.com)
- **Performance:** pruebas de carga con k6
- **Pipeline:** integración continua con GitHub Actions

Estado actual: exploración manual de SauceDemo y de Restful Booker documentada; suites automatizadas de UI y API con Playwright.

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

Por completar.

## Reportes

Por completar.

## Resultados

- Estrategia de pruebas: [documentation/strategy.md](documentation/strategy.md)
- Exploración manual de UI (SauceDemo): [documentation/manual-exploration-ui.md](documentation/manual-exploration-ui.md)
- Exploración manual de API (Restful Booker): [documentation/manual-exploration-api.md](documentation/manual-exploration-api.md)
- Informe de la prueba de carga: [documentation/performance-report.md](documentation/performance-report.md)

## Decisiones técnicas

Por completar.

## Estructura del repositorio

```text
qa-technical-test/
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
│   └── evidence/
│       ├── ui/                    # Capturas, videos y recibo PDF (ver su README.md)
│       ├── api/                   # Colección y environment de Postman
│       └── performance/           # Resumen de la corrida oficial de k6
├── playwright.config.ts           # Projects ui y api
├── package.json
├── .gitignore
└── README.md
```

Las carpetas `pipeline/` y `reports/` se crearán cuando tengan contenido. El pipeline vivirá en `.github/workflows/`, y `pipeline/` guardará su documentación y evidencias.
