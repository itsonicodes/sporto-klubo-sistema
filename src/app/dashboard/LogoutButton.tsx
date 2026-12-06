"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export default function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setBusy(true); setError("");
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok) throw new Error('logout');
      router.replace('/login'); router.refresh();
    } catch { setError('Nepavyko atsijungti.'); }
    finally { setBusy(false); }
  }
  return <><button className={className} type="button" onClick={logout} disabled={busy}>{busy ? 'Atsijungiama...' : 'Atsijungti'}</button>{error && <span role="alert">{error}</span>}</>;
}
