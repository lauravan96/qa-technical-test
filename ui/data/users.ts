// Credenciales públicas de la demo de SauceDemo (no son secretos).
export const PASSWORD = 'secret_sauce';

export const USERS = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
} as const;

export const VALID_CUSTOMER = {
  firstName: 'Laura',
  lastName: 'Tester',
  postalCode: '110111',
} as const;
