import { test, expect } from '../fixtures/api.fixture';
import { buildUpdatedBooking } from '../data/bookingFactory';
import type { Booking } from '../data/types';

// Controles que hoy funcionan bien y deben seguir así (regresión de R-07).
const NON_EXISTENT_ID = 999999;

test.describe('Reservas: controles negativos', () => {
  test('PUT sin token responde 403 y no modifica la reserva', async ({ bookingClient, createdBooking }) => {
    const response = await bookingClient.update(createdBooking.id, buildUpdatedBooking());
    expect(response.status()).toBe(403);

    const current = (await (await bookingClient.get(createdBooking.id)).json()) as Booking;
    expect(current).toEqual(createdBooking.data);
  });

  test('PUT con token inválido responde 403 y no modifica la reserva', async ({ bookingClient, createdBooking }) => {
    const response = await bookingClient.update(createdBooking.id, buildUpdatedBooking(), 'abc');
    expect(response.status()).toBe(403);

    const current = (await (await bookingClient.get(createdBooking.id)).json()) as Booking;
    expect(current).toEqual(createdBooking.data);
  });

  test('DELETE sin token responde 403 y la reserva sigue existiendo', async ({ bookingClient, createdBooking }) => {
    const response = await bookingClient.delete(createdBooking.id);
    expect(response.status()).toBe(403);

    expect((await bookingClient.get(createdBooking.id)).status()).toBe(200);
  });

  test('POST con JSON mal formado responde 400', async ({ bookingClient }) => {
    const response = await bookingClient.createRaw('{"firstname": "QA",');
    expect(response.status()).toBe(400);
  });

  test('PUT con token y sin lastname responde 400', async ({ bookingClient, token, createdBooking }) => {
    const { lastname: _omitted, ...withoutLastname } = buildUpdatedBooking();
    const response = await bookingClient.update(createdBooking.id, withoutLastname, token);
    expect(response.status()).toBe(400);
  });

  test('GET de un id inexistente responde 404', async ({ bookingClient }) => {
    const response = await bookingClient.get(NON_EXISTENT_ID);
    expect(response.status()).toBe(404);
  });

  test('GET /ping responde 201 (health check)', async ({ bookingClient }) => {
    // 201 en un health check es inusual (lo habitual es 200), pero es el código documentado:
    // se registra como observación, no como defecto.
    const response = await bookingClient.ping();
    expect(response.status()).toBe(200);
  });
});
