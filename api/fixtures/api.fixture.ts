import { test as base, expect } from '@playwright/test';
import { AuthClient } from '../clients/AuthClient';
import { BookingClient } from '../clients/BookingClient';
import { buildBooking } from '../data/bookingFactory';
import type { Booking } from '../data/types';

export interface CreatedBooking {
  id: number;
  data: Booking;
}

interface ApiFixtures {
  authClient: AuthClient;
  bookingClient: BookingClient;
  token: string;
  trackBooking: (id: number) => void;
  createdBooking: CreatedBooking;
}

// La instancia pública se reinicia cada 10 min y borra reservas y tokens:
// cada test pide su propio token y crea sus propios datos.
export const test = base.extend<ApiFixtures>({
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request));
  },
  bookingClient: async ({ request }, use) => {
    await use(new BookingClient(request));
  },
  token: async ({ authClient }, use) => {
    const response = await authClient.createToken();
    expect(response.status(), 'POST /auth').toBe(200);
    const { token } = (await response.json()) as { token?: unknown };
    expect(typeof token === 'string' && token.length > 0, 'token no vacío').toBe(true);
    await use(token as string);
  },
  // Registra reservas para borrarlas al final; la limpieza nunca hace fallar el test.
  trackBooking: async ({ bookingClient, authClient }, use) => {
    const ids = new Set<number>();
    await use((id) => ids.add(id));
    if (ids.size === 0) return;
    try {
      const authResponse = await authClient.createToken();
      const { token } = (await authResponse.json()) as { token?: string };
      for (const id of ids) {
        // Si ya no existe (borrada en el test o por el reinicio), responde 405 y se ignora.
        await bookingClient.delete(id, token).catch(() => undefined);
      }
    } catch {
      // Ignorado a propósito: la limpieza es de cortesía.
    }
  },
  createdBooking: async ({ bookingClient, trackBooking }, use) => {
    const data = buildBooking();
    const response = await bookingClient.create(data);
    expect(response.status(), 'POST /booking (setup)').toBe(200);
    const { bookingid } = (await response.json()) as { bookingid: number };
    trackBooking(bookingid);
    await use({ id: bookingid, data });
  },
});

export { expect };
