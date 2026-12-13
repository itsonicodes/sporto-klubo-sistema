
"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "./page.module.css";

export default function CreateMembershipPage() {
  const [pavadinimas, setName] = useState("");
  const [kaina, setPrice] = useState("");
  const [treniruotes, setTreniruotes] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const response = await fetch("/api/narystes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pavadinimas,
          kaina,
          treniruotes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message);
        return;
      }

      alert("Narystė sėkmingai sukurta!");

      setName("");
      setPrice("");
      setTreniruotes(false);
    } catch {
      alert("Serverio klaida.");
    }
  }

  return (
    <main className={styles.page}>

      <div className={styles.container}>
        <Link href="/admin" className={styles.backLink}>← Atgal į administravimą</Link>

        <section className={styles.panel}>
          <span className={styles.eyebrow}>ADMINISTRAVIMAS</span>
          <h1>Naujos narystės kūrimas</h1>
          <p>Užpildykite informaciją apie naują narystės planą.</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="pavadinimas">Narystės pavadinimas</label>
            <input id="name" value={pavadinimas} onChange={e => setName(e.target.value)} placeholder="Pvz. Premium" required />

            <label htmlFor="kaina">Kaina (€)</label>
            <input id="price" type="number" min="0.01" step="0.01" value={kaina} onChange={e => setPrice(e.target.value)} placeholder="Pvz. 49" required />

            <label htmlFor="treniruotes">
              Įskaičiuotos treniruotės
            </label>
            <select
              id="treniruotes"
              value={treniruotes ? "true" : "false"}
              onChange={(e) => setTreniruotes(e.target.value === "true")}
            >
              <option value="false">Ne</option>
              <option value="true">Taip</option>
            </select>


            <button type="submit">Sukurti narystę</button>
          </form>
        </section>
      </div>
    </main>
  );
}
