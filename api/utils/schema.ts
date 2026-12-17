// Validación de estructura sin librerías: cada función devuelve la lista de errores
// (vacía si es válido), así el reporte dice exactamente qué campo falla.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidDate(value: unknown): boolean {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function checkType(errors: string[], obj: Record<string, unknown>, field: string, type: string, path: string): void {
  if (typeof obj[field] !== type) {
    errors.push(`${path}${field}: expected ${type}, got ${JSON.stringify(obj[field])}`);
  }
}

export function validateBooking(value: unknown, path = ''): string[] {
  if (!isRecord(value)) return [`${path || 'booking'}: expected object, got ${JSON.stringify(value)}`];
  const errors: string[] = [];
  checkType(errors, value, 'firstname', 'string', path);
  checkType(errors, value, 'lastname', 'string', path);
  checkType(errors, value, 'totalprice', 'number', path);
  checkType(errors, value, 'depositpaid', 'boolean', path);
  checkType(errors, value, 'additionalneeds', 'string', path);

  const dates = value.bookingdates;
  if (!isRecord(dates)) {
    errors.push(`${path}bookingdates: expected object, got ${JSON.stringify(dates)}`);
  } else {
    for (const field of ['checkin', 'checkout']) {
      if (!isValidDate(dates[field])) {
        errors.push(`${path}bookingdates.${field}: expected YYYY-MM-DD, got ${JSON.stringify(dates[field])}`);
      }
    }
  }
  return errors;
}

export function validateCreateBookingResponse(value: unknown): string[] {
  if (!isRecord(value)) return [`response: expected object, got ${JSON.stringify(value)}`];
  const errors: string[] = [];
  if (typeof value.bookingid !== 'number' || !Number.isInteger(value.bookingid)) {
    errors.push(`bookingid: expected integer, got ${JSON.stringify(value.bookingid)}`);
  }
  errors.push(...validateBooking(value.booking, 'booking.'));
  return errors;
}
