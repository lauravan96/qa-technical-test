import type { APIRequestContext, APIResponse } from '@playwright/test';

// El body es `object` (no Booking) para poder enviar payloads inválidos en los negativos.
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  async create(body: object): Promise<APIResponse> {
    return this.request.post('/booking', { data: body });
  }

  /** Sends the body as-is (e.g. malformed JSON). */
  async createRaw(rawBody: string): Promise<APIResponse> {
    return this.request.post('/booking', {
      data: rawBody,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async get(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  async update(id: number, body: object, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: body, headers: authHeaders(token) });
  }

  async partialUpdate(id: number, body: object, token?: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: body, headers: authHeaders(token) });
  }

  async delete(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: authHeaders(token) });
  }

  async ping(): Promise<APIResponse> {
    return this.request.get('/ping');
  }
}

function authHeaders(token?: string): Record<string, string> {
  return token === undefined ? {} : { Cookie: `token=${token}` };
}
