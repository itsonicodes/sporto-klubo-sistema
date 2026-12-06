export const demoAccounts = [
  { role: 'Administratorius', email: 'admin@example.test', password: 'GymAdmin2026!' },
  { role: 'Treneris', email: 'treneris@example.test', password: 'GymCoach2026!' },
  { role: 'Klientas', email: 'naudotojas@example.test', password: 'GymUser2026!' },
] as const;
export function isDemoEmail(email: string) {
  return demoAccounts.some(account => account.email === email.toLowerCase());
}
export function demoEnabled() {
  return process.env.NODE_ENV === 'development' && process.env.SHOW_DEMO_ACCOUNTS === 'true';
}
