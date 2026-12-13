
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./page.module.css";

type Trainer = { id: number; firstName: string; lastName: string };
type PaymentMethod = { id: number; lastFour: string; expiry: string; isDefault: boolean };

export default function TrainerPaymentsPage() {
  const router = useRouter();
  const requestInFlight = useRef(false);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [trainerId, setTrainerId] = useState("");
  const [paymentMethodId, setPaymentMethodId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadOptions() {
      try {
        const response = await fetch("/api/payments", { cache: "no-store" });
        const result = await response.json();
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) {
          if (active) setMessage(result.error);
          return;
        }
        if (!Array.isArray(result.trainers) || !Array.isArray(result.paymentMethods)) {
          if (active) setMessage("Mokėjimo duomenys netinkami.");
          return;
        }
        const trainerOptions: unknown[] = result.trainers;
        const paymentMethodOptions: unknown[] = result.paymentMethods;
        if (
          !trainerOptions.every((trainer): trainer is Trainer =>
            typeof trainer === "object" &&
            trainer !== null &&
            "id" in trainer &&
            typeof trainer.id === "number" &&
            "firstName" in trainer &&
            typeof trainer.firstName === "string" &&
            "lastName" in trainer &&
            typeof trainer.lastName === "string"
          ) ||
          !paymentMethodOptions.every((method): method is PaymentMethod =>
            typeof method === "object" &&
            method !== null &&
            "id" in method &&
            typeof method.id === "number" &&
            "lastFour" in method &&
            typeof method.lastFour === "string" &&
            "expiry" in method &&
            typeof method.expiry === "string" &&
            "isDefault" in method &&
            typeof method.isDefault === "boolean"
          )
        ) {
          if (active) setMessage("Mokėjimo duomenys netinkami.");
          return;
        }
        if (active) {
          setTrainers(trainerOptions);
          setMethods(paymentMethodOptions);
          setTrainerId(String(trainerOptions[0]?.id ?? ""));
          setPaymentMethodId(String(
            paymentMethodOptions.find((method) => method.isDefault)?.id ??
              paymentMethodOptions[0]?.id ??
              "",
          ));
        }
      } catch {
        if (active) setMessage("Nepavyko įkelti mokėjimo duomenų.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadOptions();
    return () => { active = false; };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "trainer",
          trainerId: Number(trainerId),
          paymentMethodId: Number(paymentMethodId),
          amount,
          paymentDate: date,
        }),
      });
      const result = await response.json();
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      setMessage(`${result.message ?? result.error}${result.invoiceNumber ? ` Sąskaita: ${result.invoiceNumber}` : ""}`);
      if (response.ok) {
        setAmount("");
        setDate("");
      }
    } catch {
      setMessage("Nepavyko susisiekti su serveriu.");
    } finally {
      requestInFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/admin" className={styles.backLink}>← Atgal į administravimą</Link>

        <section className={styles.panel}>
          <span className={styles.eyebrow}>ADMINISTRAVIMAS</span>
          <h1>Mokėjimai treneriams</h1>
          <p>Įveskite išmokos sumą ir pasirinkite trenerį bei savo testinę kortelę.</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="trainer">Treneris</label>
            <select id="trainer" value={trainerId} onChange={e => setTrainerId(e.target.value)} required disabled={loading}>
              <option value="">Pasirinkite trenerį</option>
              {trainers.map(trainer => (
                <option key={trainer.id} value={trainer.id}>{trainer.firstName} {trainer.lastName}</option>
              ))}
            </select>

            <label htmlFor="amount">Mokėjimo suma (€)</label>
            <input id="amount" type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Pvz. 250" required />

            <label htmlFor="date">Mokėjimo data</label>
            <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} required />

            <label htmlFor="payment-method">Mokėjimo būdas</label>
            <select id="payment-method" value={paymentMethodId} onChange={e => setPaymentMethodId(e.target.value)} required disabled={loading}>
              <option value="">Pasirinkite kortelę</option>
              {methods.map(method => (
                <option key={method.id} value={method.id}>
                  •••• {method.lastFour}{method.isDefault ? " (numatytoji)" : ""}
                </option>
              ))}
            </select>

            {methods.length === 0 && !loading && (
              <p>Neturite galiojančios testinės kortelės. Pridėkite ją <Link href="/profile">profilyje</Link>.</p>
            )}

            {message && <p role="status">{message}</p>}
            <button type="submit" disabled={loading || submitting || trainers.length === 0 || methods.length === 0}>
              {submitting ? "Vykdomas mokėjimas..." : "Patvirtinti mokėjimą"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
