import { randomUUID } from 'node:crypto';
import type { Booking } from './types';

// Datos 100 % ficticios: nunca datos personales reales.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Formats a date as YYYY-MM-DD (UTC). */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function uniqueSuffix(): string {
  return randomUUID().slice(0, 8);
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Valid booking: unique lastname, positive integer price, checkout after checkin. */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  const checkin = addDays(new Date(), randomInt(10, 60));
  const checkout = addDays(checkin, randomInt(1, 14));
  return {
    firstname: 'QA',
    lastname: `Tester-${uniqueSuffix()}`,
    totalprice: randomInt(100, 999),
    depositpaid: true,
    bookingdates: { checkin: formatDate(checkin), checkout: formatDate(checkout) },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

/** Valid booking with every field different from buildBooking() defaults (for PUT). */
export function buildUpdatedBooking(overrides: Partial<Booking> = {}): Booking {
  const checkin = addDays(new Date(), randomInt(70, 120));
  const checkout = addDays(checkin, randomInt(1, 14));
  return buildBooking({
    firstname: 'QA-Updated',
    totalprice: randomInt(1000, 1999),
    depositpaid: false,
    bookingdates: { checkin: formatDate(checkin), checkout: formatDate(checkout) },
    additionalneeds: 'Late checkout',
    ...overrides,
  });
}
