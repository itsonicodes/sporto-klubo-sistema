"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.css";

export default function GenerateScheduleButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    try {
      // Iškviečiame jūsų sukurtą API maršrutą
      const res = await fetch("/api/tvarkarastis/generuoti", { method: "POST" });
      const data = await res.json();
      
      if (!res.ok) {
        alert(data.error || "Nepavyko sugeneruoti tvarkaraščio. Ar užpildėte anketą?");
        return;
      }
      
      // Sėkmės atveju nukreipiame į tvarkaraščio puslapį
      router.push("/tvarkarastis"); 
      router.refresh(); // Kad puslapis įkeltų naujausius duomenis
    } catch (e) {
      alert("Įvyko serverio klaida.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button 
      onClick={handleGenerate} 
      className={styles.secondaryButton} 
      disabled={loading}
      type="button"
    >
      {loading ? "Generuojama..." : "Sukurti tvarkarastį pagal anketą"}
    </button>
  );
}