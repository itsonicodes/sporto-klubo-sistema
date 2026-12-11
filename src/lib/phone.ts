// Store SMS destinations in E.164 format. Accept common Lithuanian input forms.
export function normalizePhone(value: string): string | null {
  if (!/^[+\d\s()-]+$/.test(value) || value.length > 40) return null;
  let phone = value.replace(/[\s()-]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (/^[08]\d{8}$/.test(phone)) phone = `+370${phone.slice(1)}`;
  if (/^370\d{8}$/.test(phone)) phone = `+${phone}`;
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) return null;
  if (phone.startsWith('+370') && !/^\+370\d{8}$/.test(phone)) return null;
  return phone;
}

export function maskPhone(phone: string) {
  return `${phone.slice(0, 4)} •••• ${phone.slice(-3)}`;
}
