
"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "../[slug]/[duration]/isigyti/page.module.css";
import { getPrice } from "@/lib/pricing";

type Duration = "monthly" | "yearly";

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
  const [method, setMethod] = useState("card");

  const price = getPrice(membership.kaina, duration);

  const membershipUrl =
    `/narystes/${membership.id_Naryste}/${duration}`;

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

            <h2>Kontaktinė informacija</h2>

            <div className={styles.formGrid}>
              <label>
                Vardas
                <input placeholder="Tavo vardas" />
              </label>

              <label>
                Pavardė
                <input placeholder="Tavo pavardė" />
              </label>

              <label className={styles.fullWidth}>
                El. paštas
                <input type="email" placeholder="vardas@email.com" />
              </label>

              <label className={styles.fullWidth}>
                Telefono numeris
                <input type="tel" placeholder="+370 600 00000" />
              </label>
            </div>

            <div className={styles.divider} />

            <h2>Mokėjimo būdas</h2>

            <div className={styles.methods}>
              <button
                type="button"
                className={
                  method === "card"
                    ? styles.selectedMethod
                    : styles.method
                }
                onClick={() => setMethod("card")}
              >
                <span>▣</span>
                Banko kortelė
              </button>

              <button
                type="button"
                className={
                  method === "bank"
                    ? styles.selectedMethod
                    : styles.method
                }
                onClick={() => setMethod("bank")}
              >
                <span>▤</span>
                Bankinis pavedimas
              </button>
            </div>

            {method === "card" ? (
              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>
                  Kortelės savininkas
                  <input placeholder="Vardas Pavardė" />
                </label>

                <label className={styles.fullWidth}>
                  Kortelės numeris
                  <input placeholder="0000 0000 0000 0000" />
                </label>

                <label>
                  Galioja iki
                  <input placeholder="MM / YY" />
                </label>

                <label>
                  CVV
                  <input placeholder="123" />
                </label>
              </div>
            ) : (
              <div className={styles.bankInfo}>
                <label>
                  Pasirink banką
                  <select defaultValue="">
                    <option value="" disabled>
                      Pasirink banką
                    </option>
                    <option>Swedbank</option>
                    <option>SEB</option>
                    <option>Artea</option>
                    <option>Luminor</option>
                    <option>Citadele</option>
                  </select>
                </label>
              </div>
            )}
          </section>

          <aside className={styles.summaryPanel}>
            <span className={styles.eyebrow}>
              UŽSAKYMO SUVESTINĖ
            </span>

            <div className={styles.summaryLine}>
              <span>Narystės trukmė</span>
              <strong>
                {duration === "yearly" ? "12 mėnesių" : "1 mėnuo"}
              </strong>
            </div>

            <div className={styles.summaryLine}>
              <span>Pasirinktas planas</span>
              <strong>{membership.pavadinimas}</strong>
            </div>

            <div className={styles.summaryTotal}>
              <span>Iš viso mokėti</span>
              <strong>€{price.toFixed(2)}</strong>
            </div>

            <button type="button" className={styles.payButton}>
              Apmokėti €{price.toFixed(2)} →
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
