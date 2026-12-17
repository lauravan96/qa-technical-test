import type { APIResponse } from '@playwright/test';
import { test, expect } from '../fixtures/api.fixture';
import { addDays, buildBooking, buildUpdatedBooking, formatDate } from '../data/bookingFactory';
import { ADMIN_CREDENTIALS } from '../data/credentials';

// Defectos conocidos (documentation/manual-exploration-api.md, sección 3).
// test.fail(): el test describe el comportamiento CORRECTO y hoy falla. Si el defecto
// se corrige, Playwright lo marca como "passed unexpectedly" y avisa para quitar el fail.
// Cada test cambia una sola variable respecto de una reserva válida (buildBooking()).

const NON_EXISTENT_ID = 999999;

test.describe('Defectos conocidos', () => {
  // Si la API acepta por error el payload, la reserva creada se registra para limpiarla
  // antes de la aserción, así no queda basura aunque el test falle.
  async function trackIfCreated(response: APIResponse, trackBooking: (id: number) => void): Promise<void> {
    if (!response.ok()) return;
    const body = (await response.json().catch(() => null)) as { bookingid?: unknown } | null;
    if (typeof body?.bookingid === 'number') trackBooking(body.bookingid);
  }

  test(
    'API-01: POST /auth con credenciales inválidas responde 401',
    { annotation: { type: 'issue', description: 'API-01 /auth con credenciales inválidas responde 200 con {"reason":"Bad credentials"}' } },
    async ({ authClient }) => {
      test.fail();
      const response = await authClient.createToken({ ...ADMIN_CREDENTIALS, password: 'wrong-password' });
      expect(response.status()).toBe(401);
    },
  );

  test(
    'API-02: POST /booking sin firstname responde 400',
    { annotation: { type: 'issue', description: 'API-02 POST sin firstname responde 500 (el PUT ante el mismo caso responde 400)' } },
    async ({ bookingClient, trackBooking }) => {
      test.fail();
      const { firstname: _omitted, ...withoutFirstname } = buildBooking();
      const response = await bookingClient.create(withoutFirstname);
      await trackIfCreated(response, trackBooking);
      expect(response.status()).toBe(400);
    },
  );

  test(
    'API-03: POST /booking con checkout anterior a checkin responde 400',
    { annotation: { type: 'issue', description: 'API-03 POST acepta checkout anterior a checkin (responde 200)' } },
    async ({ bookingClient, trackBooking }) => {
      test.fail();
      const valid = buildBooking();
      const checkin = valid.bookingdates.checkin;
      const checkout = formatDate(addDays(new Date(`${checkin}T00:00:00Z`), -5));
      const response = await bookingClient.create({ ...valid, bookingdates: { checkin, checkout } });
      await trackIfCreated(response, trackBooking);
      expect(response.status()).toBe(400);
    },
  );

  test(
    'API-03: POST /booking con totalprice negativo responde 400',
    { annotation: { type: 'issue', description: 'API-03 POST acepta totalprice negativo (-111) (responde 200)' } },
    async ({ bookingClient, trackBooking }) => {
      test.fail();
      const response = await bookingClient.create(buildBooking({ totalprice: -111 }));
      await trackIfCreated(response, trackBooking);
      expect(response.status()).toBe(400);
    },
  );

  test(
    'API-04: POST /booking con totalprice no numérico responde 400',
    { annotation: { type: 'issue', description: 'API-04 POST con totalprice "Qa" responde 200 y lo guarda como null' } },
    async ({ bookingClient, trackBooking }) => {
      test.fail();
      const response = await bookingClient.create({ ...buildBooking(), totalprice: 'Qa' });
      await trackIfCreated(response, trackBooking);
      expect(response.status()).toBe(400);
    },
  );

  test(
    'API-05: PUT con token sobre un id inexistente responde 404',
    { annotation: { type: 'issue', description: 'API-05 PUT con token sobre id inexistente responde 405' } },
    async ({ bookingClient, token }) => {
      test.fail();
      const response = await bookingClient.update(NON_EXISTENT_ID, buildUpdatedBooking(), token);
      expect(response.status()).toBe(404);
    },
  );

  test(
    'API-05: DELETE con token sobre un id inexistente responde 404',
    { annotation: { type: 'issue', description: 'API-05 DELETE con token sobre id inexistente responde 405' } },
    async ({ bookingClient, token }) => {
      test.fail();
      const response = await bookingClient.delete(NON_EXISTENT_ID, token);
      expect(response.status()).toBe(404);
    },
  );
});
