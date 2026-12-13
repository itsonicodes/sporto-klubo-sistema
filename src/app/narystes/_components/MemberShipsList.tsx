"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "../page.module.css";
import { getPrice } from "@/lib/pricing";

interface Membership {
  id_Naryste: number;
  kaina: number;
  pavadinimas: string;
  treniruotes: number;
  aktyvi: number;
}


export default function MembershipsClient({
  memberships,
}: {
  memberships: Membership[];
}) {
  const [billing, setBilling] = useState<"yearly" | "monthly">("monthly");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.logo} href="/dashboard">
            Gym<span>−</span>
          </Link>
          <Link className={styles.back} href="/dashboard">
            ← Atgal į pradžią
          </Link>
        </div>
      </header>

      <main className={styles.main}>
      <section className={styles.plansSection}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>NARYSTĖS PLANAI</span>
            <h2>Rask sau tinkamiausią planą</h2>
            <p>Aiškios kainos. Jokių paslėptų mokesčių.</p>
          </div>

          <div className={styles.billingToggle}>
            <button
              className={billing === "monthly" ? styles.billingActive : ""}
              onClick={() => setBilling("monthly")}
            >
              Mėnesinis
            </button>
            <button
              className={billing === "yearly" ? styles.billingActive : ""}
              onClick={() => setBilling("yearly")}
            >
              Metinis <span>Sutaupyk 2 mėn.</span>
            </button>
          </div>
        </div>


          <div className={styles.membershipGrid}>
            {memberships.filter((plan) => plan.aktyvi === 1).map((plan, index) => {
                const price = getPrice(plan.kaina, billing)

                const iconColor =
                  index === 0
                    ? styles.blue
                    : index === 1
                    ? styles.green
                    : styles.orange;

                return (
                  <article
                    key={plan.id_Naryste}
                    className={`${styles.planCard}`}
                  >
                    {index === 1 && (
                      <div className={styles.popularBadge}>
                        POPULIARIAUSIAS
                      </div>
                    )}

                    <div className={styles.planTop}>
                      <div
                        className={`${styles.planIcon} ${iconColor}`}
                      >
                        {index === 0
                          ? "◈"
                          : index === 1
                          ? "✦"
                          : "♛"}
                      </div>

                      <h3>{plan.pavadinimas}</h3>

                      <p>
                        {plan.treniruotes
                          ? "Narystė su treniruotėmis."
                          : "Savarankiškos treniruotės sporto klube."}
                      </p>
                    </div>

                    <div className={styles.price}>
                      <span className={styles.currency}>€</span>

                      <span className={styles.amount}>
                        {price.toFixed(2)}
                      </span>

                      <span className={styles.period}>
                        / {billing === "yearly" ? "metus" : "mėn."}
                      </span>
                    </div>

                    {billing === "yearly" && (
                      <p className={styles.saving}>
                        Metinis planas – mokėk už 10 mėnesių
                      </p>
                    )}

                    <div className={styles.featureHeading}>
                      Į NARYSTĘ ĮSKAIČIUOTA
                    </div>

                    <ul className={styles.featureList}>
                      <li>
                        <span className={styles.check}>✓</span>
                        Sporto klubo lankymas
                      </li>

                      
                      <li>
                        <span className={styles.check}>✓</span>
                        Aktyvi narystė
                      </li>
                    </ul>

                    <Link
                      href={`/narystes/${plan.id_Naryste}/${billing === "yearly" ? "yearly" : "monthly"}`}
                      className={`${styles.purchaseButton} ${
                        index === 1 ? styles.primaryButton : ""
                      }`}
                    >
                      Plačiau apie narystę <span>→</span>
                    </Link>

                    <p className={styles.cardFooter}>
                      Be paslėptų mokesčių
                    </p>
                  </article>
                );
              })}
          </div>
      </section>
      </main>
    </div>
  );
}