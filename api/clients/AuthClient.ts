import type { APIRequestContext, APIResponse } from '@playwright/test';
import { ADMIN_CREDENTIALS } from '../data/credentials';
import type { Credentials } from '../data/types';

export class AuthClient {
  constructor(private readonly request: APIRequestContext) {}

  async createToken(credentials: Credentials = ADMIN_CREDENTIALS): Promise<APIResponse> {
    return this.request.post('/auth', { data: credentials });
  }
}
