"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TwoFactorInfo } from "@/lib/two-factor";
import styles from "./verify.module.css";

export default function VerifyForm({ initial }: { initial: TwoFactorInfo }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const [expiresAt] = useState(clock + initial.expiresIn * 1000);
  const [resendAt, setResendAt] = useState(clock + initial.retryAfter * 1000);
  const [terminal, setTerminal] = useState(false);
  const remaining = Math.max(0, Math.ceil((expiresAt - clock) / 1000));
  const wait = Math.max(0, Math.ceil((resendAt - clock) / 1000));
  const expired = terminal || remaining <= 0;

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || expired) return;
    setBusy(true); setMessage(""); setNotice("");
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }),
      });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error); setTerminal(!!result.terminal); return; }
      router.replace(result.role === 2 ? "/admin" : "/dashboard");
      router.refresh();
    } catch { setMessage("Nepavyko susisiekti su serveriu."); }
    finally { setBusy(false); }
  }

  async function resend() {
    if (busy || wait || expired) return;
    setBusy(true); setMessage(""); setNotice("");
    try {
      const response = await fetch("/api/auth/resend", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      const result = await response.json();
      const seconds = Number(result.retryAfter || 60);
      setClock(Date.now());
      setResendAt(Date.now() + seconds * 1000);
      if (!response.ok) { setMessage(result.error); setTerminal(!!result.terminal); return; }
      setCode("");
      setNotice(initial.method === "demo" ? "Naudokite šios demonstracinės paskyros kodą." : "Kodas išsiųstas dar kartą.");
    } catch { setMessage("Nepavyko susisiekti su serveriu."); }
    finally { setBusy(false); }
  }

  return <main className={styles.page}>
    <div className={styles.content}>
      <Link href="/login" className={styles.back}>← Atgal į prisijungimą</Link>
      <div className={styles.brand}><strong>Gym<span>−</span></strong><small>PERFORMANCE CLUB</small></div>
      <section className={styles.card} aria-labelledby="verify-title">
        <h1 id="verify-title">Dviejų žingsnių patvirtinimas</h1>
        <p className={styles.intro}>{initial.method === "demo"
          ? <>Demonstracinė paskyra. SMS nesiunčiama. Kodas: <strong>{initial.demoCode}</strong>.</>
          : <>SMS kodas išsiųstas numeriu <span className={styles.phone}>{initial.maskedPhone}</span>.</>}</p>
        <form onSubmit={submit}>
          <label className={styles.label} htmlFor="code">Šešių skaitmenų kodas</label>
          <div className={styles.codeField}>
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} required autoFocus disabled={busy || expired}
              value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
            <div className={styles.digits} aria-hidden="true">{Array.from({ length: 6 }, (_, index) =>
              <span key={index} data-filled={!!code[index]} data-next={index === code.length}>{code[index] || "–"}</span>)}</div>
          </div>
          <div className={styles.resend}>
            <span>Negavote kodo?</span>
            <button type="button" disabled={busy || wait > 0 || expired} onClick={resend}>
              {wait > 0 ? `Siųsti po ${wait} sek.` : "Siųsti dar kartą"}
            </button>
          </div>
          <button type="submit" className={styles.confirm} disabled={busy || code.length !== 6 || expired}>
            {busy ? "Tikrinama..." : "Patvirtinti"} <span aria-hidden="true">→</span>
          </button>
          <p className={styles.error} role="alert">{message}</p>
          <p className={styles.notice} role="status">{notice}</p>
          <p className={styles.notice}>{expired
            ? <>Patvirtinimą pradėkite iš naujo. <Link href="/login">Prisijungti</Link></>
            : `Patvirtinimui liko ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}.`}</p>
        </form>
      </section>
    </div>
  </main>;
}
