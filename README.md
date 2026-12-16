# Prueba técnica QA - Ceiba

## Descripción

Entrega de la prueba técnica de QA para un cliente bancario. Cubre:

- **UI:** [SauceDemo](https://www.saucedemo.com)
- **API:** [Restful Booker](https://restful-booker.herokuapp.com)
- **Performance:** pruebas de carga con k6
- **Pipeline:** integración continua con GitHub Actions

Estado actual: exploración manual de SauceDemo documentada. La automatización se agregará en los siguientes pasos.

## Herramientas

- Playwright + TypeScript: pruebas de UI y API en un solo proyecto, con los projects `ui` y `api`
- k6: pruebas de performance
- GitHub Actions: pipeline de CI

## Requisitos

Por completar.

## Instalación

Por completar.

## Configuración

Por completar.

## Ejecución

### UI

Por completar.

### API

Por completar.

### Performance

Por completar.

### Pipeline

Por completar.

## Reportes

Por completar.

## Resultados

- Estrategia de pruebas: [documentation/strategy.md](documentation/strategy.md)
- Exploración manual de UI (SauceDemo): [documentation/manual-exploration-ui.md](documentation/manual-exploration-ui.md)

## Decisiones técnicas

Por completar.

## Estructura del repositorio

```text
qa-technical-test/
├── documentation/
│   ├── strategy.md                # Estrategia de pruebas basada en riesgos
│   ├── manual-exploration-ui.md   # Exploración manual de SauceDemo
│   └── evidence/
│       └── ui/                    # Capturas, videos y recibo PDF (ver su README.md)
├── .gitignore
└── README.md
```

Las carpetas `ui/`, `api/`, `performance/`, `pipeline/` y `reports/` se crearán cuando tengan contenido. El pipeline vivirá en `.github/workflows/`, y `pipeline/` guardará su documentación y evidencias.
