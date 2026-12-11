export const demoAccounts = [
  { role: 'Administratorius', email: 'admin@example.test', password: 'GymAdmin2026!', verificationCode: '111111' },
  { role: 'Treneris', email: 'treneris@example.test', password: 'GymCoach2026!', verificationCode: '111112' },
  { role: 'Treneris', email: 'treneris2@example.test', password: 'GymCoach2_2026!', verificationCode: '111114' },
  { role: 'Klientas', email: 'naudotojas@example.test', password: 'GymUser2026!', verificationCode: '111113' },
] as const;
export function getDemoAccount(email: string) {
  return demoAccounts.find(account => account.email === email.trim().toLowerCase());
}
export function isDemoEmail(email: string) {
  return !!getDemoAccount(email);
}
export function demoEnabled() {
  return process.env.NODE_ENV === 'development' && process.env.SHOW_DEMO_ACCOUNTS === 'true';
}
