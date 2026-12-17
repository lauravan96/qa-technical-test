import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://restful-booker.herokuapp.com';
const BOOKINGS_URL = `${BASE_URL}/booking`;
const JSON_HEADERS = { Accept: 'application/json' };

const RESULTS_DIR = 'performance/results';
const TARGET_VUS = 10;

// Etiquetas que separan el warm-up de la carga; los thresholds solo miran phase:load.
const LOAD_TAG = 'phase:load';

// Interpretación del enunciado: 30 s de ramp-up hasta 10 VUs, 2 min sostenidos en 10 VUs
// y 10 s de ramp-down. Los 2 min son de carga sostenida, así las métricas reflejan la
// carga objetivo y no la rampa.
export const options = {
  scenarios: {
    load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: TARGET_VUS },
        { duration: '2m', target: TARGET_VUS },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '10s',
      tags: { phase: 'load' },
    },
  },
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
  // Umbrales de referencia para una API pública gratuita (Heroku), no un SLA acordado.
  // p(95) < 2000 ms es coherente con RESPONSE_TIME_MS de la suite de API.
  thresholds: {
    [`http_req_failed{${LOAD_TAG}}`]: ['rate<0.01'],
    [`http_req_duration{${LOAD_TAG}}`]: ['p(95)<2000'],
    [`checks{${LOAD_TAG}}`]: ['rate>0.99'],
    // No es un criterio: solo crea la submétrica con el conteo de la carga sin el warm-up.
    [`http_reqs{${LOAD_TAG}}`]: ['count>0'],
  },
};

// Warm-up: Heroku arranca en frío; estas peticiones no cuentan para los thresholds.
export function setup() {
  const params = { headers: JSON_HEADERS, tags: { phase: 'warmup' } };
  for (let i = 0; i < 3; i++) {
    http.get(`${BASE_URL}/ping`, params); // /ping responde 201 (OBS-API-04 / OBS-API-02)
    http.get(BOOKINGS_URL, params);
  }
}

function parseBody(res) {
  try {
    return res.json();
  } catch (e) {
    return null;
  }
}

export default function () {
  const res = http.get(BOOKINGS_URL, { headers: JSON_HEADERS });
  const body = parseBody(res);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'body is a non-empty array': () => Array.isArray(body) && body.length > 0,
    'every item has a numeric bookingid': () =>
      Array.isArray(body) && body.every((item) => item && typeof item.bookingid === 'number'),
  });

  // Think time: simula la pausa de un usuario real entre peticiones.
  sleep(1);
}

// ---------- Resumen (sin librerías remotas) ----------

function metricValues(data, name) {
  const metric = data.metrics[name];
  return metric ? metric.values : {};
}

function fmt(value, decimals = 2) {
  return typeof value === 'number' && isFinite(value) ? value.toFixed(decimals) : 'N/A';
}

function pct(rate) {
  return typeof rate === 'number' && isFinite(rate) ? `${(rate * 100).toFixed(2)} %` : 'N/A';
}

function buildRows(data) {
  const duration = metricValues(data, `http_req_duration{${LOAD_TAG}}`);
  const reqs = metricValues(data, `http_reqs{${LOAD_TAG}}`);
  const failed = metricValues(data, `http_req_failed{${LOAD_TAG}}`);
  const checks = metricValues(data, `checks{${LOAD_TAG}}`);
  const vusMax = metricValues(data, 'vus_max');
  const runSeconds = data.state.testRunDurationMs / 1000;
  const throughput = typeof reqs.count === 'number' ? reqs.count / runSeconds : undefined;

  return [
    ['VUs (máximo)', `${vusMax.max ?? vusMax.value ?? 'N/A'}`],
    ['Duración de la corrida', `${fmt(runSeconds, 1)} s`],
    ['Peticiones totales (carga)', `${reqs.count ?? 'N/A'}`],
    ['Throughput', `${fmt(throughput)} req/s`],
    ['Tiempo promedio', `${fmt(duration.avg)} ms`],
    ['Mediana', `${fmt(duration.med)} ms`],
    ['P90', `${fmt(duration['p(90)'])} ms`],
    ['P95', `${fmt(duration['p(95)'])} ms`],
    ['Máximo', `${fmt(duration.max)} ms`],
    ['% de errores', pct(failed.rate)],
    ['% de checks exitosos', pct(checks.rate)],
  ];
}

function buildThresholdRows(data) {
  const rows = [];
  for (const [name, metric] of Object.entries(data.metrics)) {
    if (!metric.thresholds) continue;
    for (const [expr, result] of Object.entries(metric.thresholds)) {
      rows.push([name, expr, result.ok]);
    }
  }
  return rows;
}

function buildMarkdown(data) {
  const lines = [
    '# Resultado de la prueba de carga: GET /booking',
    '',
    `- Endpoint: \`${BOOKINGS_URL}\``,
    `- Fecha (UTC): ${new Date().toISOString()}`,
    '- Métricas de la fase de carga (`phase:load`); el warm-up queda excluido.',
    '- Throughput = peticiones de la carga / duración total de la corrida (incluye rampas y setup).',
    '',
    '| Métrica | Valor |',
    '|---|---|',
    ...buildRows(data).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## Thresholds',
    '',
    '| Métrica | Umbral | Estado |',
    '|---|---|---|',
    ...buildThresholdRows(data).map(
      ([name, expr, ok]) => `| \`${name}\` | \`${expr}\` | ${ok ? '✅ Cumple' : '❌ No cumple'} |`,
    ),
    '',
  ];
  return lines.join('\n');
}

function buildText(data) {
  const rows = buildRows(data);
  const width = Math.max(...rows.map(([k]) => k.length));
  const lines = ['', `Prueba de carga GET ${BOOKINGS_URL}`, ''];
  rows.forEach(([k, v]) => lines.push(`  ${k.padEnd(width)}  ${v}`));
  lines.push('', '  Thresholds:');
  buildThresholdRows(data).forEach(([name, expr, ok]) =>
    lines.push(`    ${ok ? 'OK  ' : 'FAIL'}  ${name}  ${expr}`),
  );
  lines.push('', `  Resultados en ${RESULTS_DIR}/summary.{md,json}`, '');
  return lines.join('\n');
}

export function handleSummary(data) {
  return {
    stdout: buildText(data),
    [`${RESULTS_DIR}/summary.json`]: JSON.stringify(data, null, 2),
    [`${RESULTS_DIR}/summary.md`]: buildMarkdown(data),
  };
}
