import type { APIResponse } from '@playwright/test';

// Umbral de referencia para una API pública gratuita (Heroku), no un SLA.
// Sirve para detectar degradaciones groseras; el rendimiento real se mide con k6.
export const RESPONSE_TIME_MS = 2000;

export interface TimedResponse {
  response: APIResponse;
  durationMs: number;
}

/** Measures the duration of an API call without coupling timing to the clients. */
export async function timed(call: () => Promise<APIResponse>): Promise<TimedResponse> {
  const start = performance.now();
  const response = await call();
  return { response, durationMs: Math.round(performance.now() - start) };
}
