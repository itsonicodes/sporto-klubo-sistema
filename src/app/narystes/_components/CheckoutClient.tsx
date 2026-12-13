
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../[slug]/[duration]/isigyti/page.module.css";
import { getPrice } from "@/lib/pricing";

type Duration = "monthly" | "yearly";
type PaymentMethod = {
  id: number;
  cardholder: string;
  lastFour: string;
  expiry: string;
  isDefault: boolean;
  isActive: boolean;
};

interface Props {
  membership: {
    id_Naryste: number;
    pavadinimas: string;
    kaina: number;
  };
  duration: Duration;
}

export default function CheckoutClient({
  membership,
  duration,
}: Props) {
  const router = useRouter();
  const requestInFlight = useRef(false);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [paymentMethodId, setPaymentMethodId] = useState("");
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [message, setMessage] = useState("");
  const price = getPrice(membership.kaina, duration);

  const membershipUrl =
    `/narystes/${membership.id_Naryste}/${duration}`;

  useEffect(() => {
    let active = true;
    async function loadPaymentMethods() {
      try {
        const response = await fetch("/api/profile/payment-methods", { cache: "no-store" });
        const result = await response.json();
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) {
          if (active) setMessage(result.error);
          return;
        }
        if (!Array.isArray(result.paymentMethods)) {
          if (active) setMessage("Mokėjimo būdų duomenys netinkami.");
          return;
        }
        const currentMonth = new Date().toISOString().slice(0, 7);
        const paymentMethods: unknown[] = result.paymentMethods;
        const availableMethods = paymentMethods.filter((method: unknown): method is PaymentMethod =>
          typeof method === "object" &&
          method !== null &&
          "id" in method &&
          typeof method.id === "number" &&
          "cardholder" in method &&
          typeof method.cardholder === "string" &&
          "lastFour" in method &&
          typeof method.lastFour === "string" &&
          "expiry" in method &&
          typeof method.expiry === "string" &&
          "isDefault" in method &&
          typeof method.isDefault === "boolean" &&
          "isActive" in method &&
          typeof method.isActive === "boolean" &&
          method.isActive &&
          method.expiry.slice(0, 7) >= currentMonth
        );
        if (active) {
          setMethods(availableMethods);
          setPaymentMethodId(String(
            availableMethods.find((method) => method.isDefault)?.id ?? availableMethods[0]?.id ?? "",
          ));
        }
      } catch {
        if (active) setMessage("Nepavyko įkelti mokėjimo būdų.");
      } finally {
        if (active) setLoadingMethods(false);
      }
    }
    void loadPaymentMethods();
    return () => { active = false; };
  }, [router]);

  async function submitPayment() {
    if (requestInFlight.current || paymentComplete) return;
    if (!paymentMethodId) {
      setMessage("Pirmiausia pasirinkite galiojantį mokėjimo būdą.");
      return;
    }

    requestInFlight.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "membership",
          membershipId: membership.id_Naryste,
          duration,
          paymentMethodId: Number(paymentMethodId),
        }),
      });
      const result = await response.json();
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.ok) {
        setPaymentComplete(true);
        router.replace("/profile");
        router.refresh();
      } else {
        setMessage(result.message ?? result.error);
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
        <Link href={membershipUrl} className={styles.backLink}>
          ← Grįžti į narystę
        </Link>

        <div className={styles.checkoutGrid}>
          <section className={styles.paymentPanel}>
            <span className={styles.eyebrow}>
              SAUGUS ATSISKAITYMAS
            </span>

            <h1>Narystės apmokėjimas</h1>

            <p className={styles.subtitle}>
              Užpildyk informaciją ir užbaik narystės įsigijimą.
            </p>

            <h2>Pasirinkite mokėjimo kortelę</h2>
            {loadingMethods ? (
              <p role="status">Įkeliami mokėjimo būdai...</p>
            ) : methods.length > 0 ? (
              <div className={styles.savedMethods} role="group" aria-label="Išsaugotos mokėjimo kortelės">
                {methods.map((method) => (
                  <button
                    className={`${styles.savedMethod} ${paymentMethodId === String(method.id) ? styles.selectedSavedMethod : ""}`}
                    type="button"
                    key={method.id}
                    aria-pressed={paymentMethodId === String(method.id)}
                    onClick={() => setPaymentMethodId(String(method.id))}
                  >
                    <span className={styles.cardTopLine}>
                      <span className={styles.cardBrand}>TESTINĖ KORTELĖ</span>
                      <span className={styles.cardCheck} aria-hidden="true">
                        {paymentMethodId === String(method.id) ? "✓" : ""}
                      </span>
                    </span>
                    <strong className={styles.cardNumber}>•••• •••• •••• {method.lastFour}</strong>
                    <span className={styles.cardMeta}>
                      <span>{method.cardholder}</span>
                      <span>Galioja iki {method.expiry.slice(5, 7)}/{method.expiry.slice(2, 4)}</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p>
                Galiojančios kortelės nėra. <Link href="/profile">Pridėkite testinę kortelę profilyje.</Link>
              </p>
            )}
            <Link href="/profile" className={styles.manageLink}>Tvarkyti išsaugotas korteles</Link>
            {message && <p className={styles.paymentMessage} role="alert">{message}</p>}
          </section>

          <aside className={styles.summaryPanel}>
            <span className={styles.eyebrow}>
              UŽSAKYMO SUVESTINĖ
            </span>

            <div className={styles.membershipIcon} aria-hidden="true">✓</div>
            <h3>{membership.pavadinimas}</h3>
            <p>Narystė aktyvuojama sėkmingai apmokėjus.</p>

            <div className={styles.summaryLine}>
              <span>Narystės trukmė</span>
              <strong>
                {duration === "yearly" ? "12 mėnesių" : "1 mėnuo"}
              </strong>
            </div>

            <div className={styles.summaryTotal}>
              <span>Iš viso mokėti</span>
              <strong>€{price.toFixed(2)}</strong>
            </div>

            <button
              type="button"
              className={styles.payButton}
              disabled={loadingMethods || methods.length === 0 || submitting || paymentComplete}
              onClick={() => void submitPayment()}
            >
              {submitting ? "Vykdomas mokėjimas..." : `Apmokėti €${price.toFixed(2)} →`}
            </button>

            <Link href={membershipUrl} className={styles.cancelLink}>
              Atšaukti užsakymą
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
