# Informe de prueba de carga: GET /booking

## 1. Objetivo

Medir el tiempo de respuesta, el throughput y la tasa de error de `GET /booking` con 10 usuarios concurrentes, y responder si la API soporta esa carga. Esta prueba cubre el riesgo R-09 de la [estrategia](strategy.md).

## 2. Alcance y ambiente

| Campo | Valor |
|---|---|
| Endpoint | `GET https://restful-booker.herokuapp.com/booking` |
| Herramienta | k6 v2.4.0 · script [performance/booking-load.js](../performance/booking-load.js) |
| Equipo | Windows 11 Pro, red doméstica |
| Servidor | API pública de Restful Booker en Heroku (compartida y se reinicia cada 10 min, OBS-API-04) |
| Corrida oficial | 2026-12-16, de 21:27:39 a 21:30:23 (UTC-5) |
| Evidencia | [summary-2026-12-16.md](evidence/performance/summary-2026-12-16.md) · [summary-2026-12-16.json](evidence/performance/summary-2026-12-16.json) |

## 3. Configuración y justificación

| Parámetro | Valor | Justificación |
|---|---|---|
| Usuarios virtuales | 10 | Lo pide el enunciado. |
| Ramp-up | 0 → 10 VUs en 30 s | La carga sube de forma gradual para no generar un pico artificial al inicio. |
| Carga sostenida | 2 min en 10 VUs | Interpreto los 2 min del enunciado como carga sostenida, así las métricas reflejan la carga objetivo y no la rampa. |
| Ramp-down | 10 → 0 VUs en 10 s | Cierra la prueba sin cortar peticiones en curso. |
| Warm-up | 3 × (`GET /ping` + `GET /booking`) en `setup()` | Heroku arranca en frío. Esas 6 peticiones llevan la etiqueta `phase:warmup` y quedan fuera de los thresholds y de los resultados. |
| Think time | `sleep(1)` por iteración | Simula la pausa de un usuario real. |
| Validaciones | status 200, cuerpo como arreglo no vacío y `bookingid` numérico en cada elemento | Una respuesta rápida pero incorrecta no cuenta como éxito. |

Los umbrales los fijé antes de correr la prueba. Son una referencia para una API pública gratuita y no un SLA. La tasa de errores debe quedar por debajo del 1 %, el P95 por debajo de 2000 ms (igual que `RESPONSE_TIME_MS` en la suite de API) y los checks por encima del 99 %.

## 4. Resultados

Los valores corresponden solo a la fase de carga (`phase:load`), sin el warm-up.

| Métrica | Valor |
|---|---|
| VUs (máximo) | 10 |
| Duración de la corrida | 161.9 s |
| Peticiones totales | 906 |
| Throughput | 5.60 req/s |
| Tiempo promedio | 539.17 ms |
| Mediana | 214.67 ms |
| P90 | 1359.45 ms |
| P95 | 1619.92 ms |
| Máximo | 2661.99 ms |
| % de errores | 0.00 % (0 de 906) |
| % de checks exitosos | 100.00 % (2718 de 2718) |

| Threshold | Umbral | Resultado | Estado |
|---|---|---|---|
| `http_req_failed` | < 1 % | 0.00 % | ✅ Cumple |
| `http_req_duration` P95 | < 2000 ms | 1619.92 ms | ✅ Cumple |
| `checks` | > 99 % | 100.00 % | ✅ Cumple |

El throughput se calcula dividiendo el total de peticiones de la carga por la duración completa de la corrida, que incluye las rampas y el setup. Refleja la carga generada (10 VUs con 1 s de pausa) y no la capacidad máxima de la API.

## 5. Análisis: ¿la API soporta la carga?

**Sí, con observaciones.** Con 10 usuarios concurrentes la API cumplió los tres umbrales. No hubo errores, todas las respuestas trajeron datos válidos y el P95 quedó por debajo de 2000 ms. Aun así, hay tres puntos que vale la pena destacar.

- **Queda poco margen en la cola.** El P95 (1619.92 ms) usa el 81 % del umbral y deja unos 380 ms de margen. Con más usuarios o con el servidor más cargado, el umbral podría fallar.
- **La distribución es asimétrica.** La mediana (214.67 ms) muestra que la mayoría de las peticiones responde rápido, pero el promedio (539.17 ms) es más del doble. Eso indica una cola de respuestas lentas, porque el 10 % de las peticiones supera los 1359.45 ms (P90). La experiencia es buena para la mayoría, pero inconsistente, y cualquier usuario puede recibir una respuesta lenta.
- **Los resultados varían entre corridas.** Hice tres corridas el mismo día con la misma configuración. Todas cumplieron los umbrales con 0 % de errores, pero el P95 varió entre 1118.54 ms y 1619.92 ms, y los máximos entre 2661.99 ms y 7824.87 ms.

| Corrida | Hora (UTC-5) | Peticiones | P95 | Máximo | Uso |
|---|---|---|---|---|---|
| 1 | 20:06 | 926 | 1500.97 ms | 7824.87 ms | Descartada (no guardó archivos de resumen) |
| 2 | 21:27 | 906 | 1619.92 ms | 2661.99 ms | **Oficial** (evidencia en `evidence/performance/`) |
| 3 | 21:44 | 955 | 1118.54 ms | 5802.65 ms | Verificación local tras reiniciar VS Code |

En conclusión, para la carga evaluada la API responde sin errores y dentro del umbral de referencia, pero con una latencia inestable, algo esperable en un servidor gratuito y compartido. En un contexto bancario no daría este resultado por aprobado sin antes acordar un SLA con negocio, probar en un ambiente dedicado, repetir varias corridas para confirmar la tendencia, hacer pruebas de estrés y de resistencia (soak) y monitorear el servidor (CPU, memoria y base de datos) durante la prueba.

### Comparación con la ejecución en CI

El 16 de diciembre a las 23:30 la misma prueba corrió en GitHub Actions, en la ejecución [CI #9](https://github.com/lauravan96/qa-technical-test/actions/runs/49976048172) sobre `main`, con la misma configuración y la misma versión de k6. También cumplió los tres umbrales con 0 % de errores. La evidencia está en el [reporte del pipeline](pipeline-report.md).

| Métrica | Local (corrida oficial) | CI (runner de GitHub) |
|---|---|---|
| Peticiones | 906 | 1276 |
| Throughput | 5.60 req/s | 7.92 req/s |
| Promedio | 539.17 ms | 90 ms |
| Mediana | 214.67 ms | 69 ms |
| P90 | 1359.45 ms | 94 ms |
| P95 | 1619.92 ms | 95 ms |
| Máximo | 2661.99 ms | 6033 ms |
| % de errores | 0.00 % | 0.00 % |

Con la misma API, el P95 bajó de 1619.92 ms a 95 ms. El runner de GitHub está en un datacenter de Estados Unidos, cerca de Heroku, mientras que la corrida local salió desde Colombia, así que la diferencia es casi toda latencia de red y no tiempo de servidor. El throughput también sube porque cada iteración termina antes y los VUs alcanzan a hacer más peticiones con la misma pausa de 1 s. El máximo de 6033 ms con una mediana de 69 ms confirma la cola larga de una API compartida. Conclusión: el resultado de una prueba de carga depende de dónde se genera, así que en un proyecto real se correría desde una ubicación parecida a la de los usuarios del banco.

## 6. Limitaciones

- La API es pública y compartida. Otros usuarios generan carga, la instancia se reinicia cada 10 minutos y no hay control sobre el estado del servidor.
- Los tiempos incluyen la latencia de red hasta Heroku, así que no son solo tiempo de servidor. La comparación con CI lo demuestra.
- Tres corridas no alcanzan para hablar de una tendencia con base estadística.
- Los umbrales son una referencia y no un SLA acordado con negocio.
- Solo se probó `GET /booking`, que es de lectura y no requiere autenticación.

## 7. Recomendaciones para un contexto bancario

1. Acordar con negocio un SLA por operación (P95/P99, tasa de error y throughput esperados) y usarlo como thresholds.
2. Probar en un ambiente dedicado y parecido a producción, con datos controlados, para que los resultados sean repetibles.
3. Hacer pruebas de estrés, con carga creciente hasta encontrar el punto de quiebre, y pruebas de resistencia (soak) de varias horas para detectar fugas de memoria y degradación.
4. Monitorear el servidor durante la prueba (CPU, memoria, base de datos y logs) para relacionar la latencia con su causa.
5. Incluir las operaciones críticas de escritura, como crear y actualizar transacciones, y no solo la consulta.
6. Correr la prueba en CI de forma periódica y comparar los resultados contra una línea base.