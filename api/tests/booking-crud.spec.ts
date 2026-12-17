import { test, expect } from '../fixtures/api.fixture';
import { buildBooking, buildUpdatedBooking } from '../data/bookingFactory';
import type { Booking, CreateBookingResponse } from '../data/types';
import { validateBooking, validateCreateBookingResponse } from '../utils/schema';
import { RESPONSE_TIME_MS, timed, type TimedResponse } from '../utils/timing';

/** Field-by-field comparison so the report names the field that differs. */
function expectSameBooking(actual: Booking, expected: Booking, context: string): void {
  expect(actual.firstname, `${context}: firstname`).toBe(expected.firstname);
  expect(actual.lastname, `${context}: lastname`).toBe(expected.lastname);
  expect(actual.totalprice, `${context}: totalprice`).toBe(expected.totalprice);
  expect(actual.depositpaid, `${context}: depositpaid`).toBe(expected.depositpaid);
  expect(actual.bookingdates.checkin, `${context}: bookingdates.checkin`).toBe(expected.bookingdates.checkin);
  expect(actual.bookingdates.checkout, `${context}: bookingdates.checkout`).toBe(expected.bookingdates.checkout);
  expect(actual.additionalneeds, `${context}: additionalneeds`).toBe(expected.additionalneeds);
}

function expectFast({ durationMs }: TimedResponse, call: string): void {
  expect(durationMs, `${call}: tiempo de respuesta (ms) <= ${RESPONSE_TIME_MS}`).toBeLessThanOrEqual(RESPONSE_TIME_MS);
}

test.describe('Reservas: flujo CRUD', () => {
  // Calentamiento sin aserciones: el arranque en frío de Heroku no debe contar en el umbral.
  test.beforeAll(async ({ request }) => {
    await request.get('/ping').catch(() => undefined);
  });

  test('crea, consulta, actualiza y elimina una reserva', async ({ bookingClient, token, trackBooking }) => {
    const payload = buildBooking();
    const updatedPayload = buildUpdatedBooking();
    let bookingId = 0;

    await test.step('POST /booking crea la reserva con lo enviado', async () => {
      const call = await timed(() => bookingClient.create(payload));
      expect(call.response.status(), 'POST status').toBe(200);
      expectFast(call, 'POST /booking');

      const body: unknown = await call.response.json();
      expect(validateCreateBookingResponse(body), 'estructura de la respuesta').toEqual([]);
      const created = body as CreateBookingResponse;
      expect(Number.isInteger(created.bookingid) && created.bookingid > 0, 'bookingid numérico').toBe(true);
      bookingId = created.bookingid;
      trackBooking(bookingId);
      expectSameBooking(created.booking, payload, 'POST');
    });

    await test.step('GET /booking/:id devuelve los mismos datos', async () => {
      const call = await timed(() => bookingClient.get(bookingId));
      expect(call.response.status(), 'GET status').toBe(200);
      expectFast(call, 'GET /booking/:id');
      const body: unknown = await call.response.json();
      expect(validateBooking(body), 'estructura de la reserva').toEqual([]);
      expectSameBooking(body as Booking, payload, 'GET tras POST');
    });

    await test.step('PUT /booking/:id con token actualiza todos los campos', async () => {
      const call = await timed(() => bookingClient.update(bookingId, updatedPayload, token));
      expect(call.response.status(), 'PUT status').toBe(200);
      expectFast(call, 'PUT /booking/:id');
      const body: unknown = await call.response.json();
      expect(validateBooking(body), 'estructura de la reserva').toEqual([]);
      expectSameBooking(body as Booking, updatedPayload, 'PUT');
    });

    await test.step('GET /booking/:id refleja la actualización', async () => {
      const call = await timed(() => bookingClient.get(bookingId));
      expect(call.response.status(), 'GET status').toBe(200);
      expectFast(call, 'GET /booking/:id');
      expectSameBooking((await call.response.json()) as Booking, updatedPayload, 'GET tras PUT');
    });

    await test.step('DELETE /booking/:id con token elimina la reserva', async () => {
      const call = await timed(() => bookingClient.delete(bookingId, token));
      // 201 Created es el código documentado por Restful Booker para DELETE (observación, no defecto).
      expect(call.response.status(), 'DELETE status').toBe(201);
      expectFast(call, 'DELETE /booking/:id');
    });

    await test.step('GET /booking/:id responde 404 tras eliminar', async () => {
      const call = await timed(() => bookingClient.get(bookingId));
      expect(call.response.status(), 'GET status tras DELETE').toBe(404);
      expectFast(call, 'GET /booking/:id');
    });
  });

  test('PATCH actualiza solo firstname y lastname sin tocar el resto', async ({
    bookingClient,
    token,
    createdBooking,
  }) => {
    const changes = { firstname: 'QA-Patched', lastname: `${createdBooking.data.lastname}-patched` };
    const expected: Booking = { ...createdBooking.data, ...changes };

    await test.step('PATCH /booking/:id con token', async () => {
      const call = await timed(() => bookingClient.partialUpdate(createdBooking.id, changes, token));
      expect(call.response.status(), 'PATCH status').toBe(200);
      expectFast(call, 'PATCH /booking/:id');
      const body: unknown = await call.response.json();
      expect(validateBooking(body), 'estructura de la reserva').toEqual([]);
      expectSameBooking(body as Booking, expected, 'PATCH');
    });

    await test.step('GET /booking/:id: cambian solo los dos campos', async () => {
      const call = await timed(() => bookingClient.get(createdBooking.id));
      expect(call.response.status(), 'GET status').toBe(200);
      expectFast(call, 'GET /booking/:id');
      expectSameBooking((await call.response.json()) as Booking, expected, 'GET tras PATCH');
    });
  });
});
