
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "./page.module.css";
import { getMembership } from "@/lib/membership-controller";
import { getPrice } from "@/lib/pricing";


type Props = {
  params: Promise<{ slug: string, duration : string }>;
};
type Duration = "monthly" | "yearly";
const durations: Duration[] = ["monthly", "yearly"];

export default async function MembershipDetailPage({ params }: Props) {
  const { slug, duration } = await params;
  const id = parseInt(slug);

  if (isNaN(id)) return notFound();

  const membership = await getMembership(id);
  if (!membership) return notFound();


  if (!durations.includes(duration as Duration)) {
    return notFound();
  }

  const selectedDuration = duration as Duration;

  return (
    <main className={styles.page}>
      <Link href="/narystes" className={styles.backLink}>
        ← Grįžti į visas narystes
      </Link>

      <section className={styles.detailCard}>
        <span className={styles.eyebrow}>SPORTO KLUBO NARYSTĖ</span>

        <h1>{membership.pavadinimas}</h1>
        <p className={styles.description}>{membership.description}</p>

        <div className={styles.price}>
          <span>€{getPrice(membership.kaina, selectedDuration)}</span>
          <small>/ {selectedDuration === "yearly" ? "metus" : "mėn."} </small>
        </div>

        <div className={styles.divider} />

        <h2>Apie šią narystę</h2>
        <p className={styles.details}>{membership.details}</p>

        <h2>Kas įskaičiuota?</h2>
        <ul className={styles.features}>
          <li>
            <span className={styles.check}>✓</span>
            Sporto klubo lankymas
          </li>


          <li>
            <span className={styles.check}>✓</span>
            Aktyvi narystė
          </li>
        </ul>

        <div className={styles.actions}>
          <Link
            href={`/narystes/${slug}/${selectedDuration}/isigyti`}
            className={styles.buyButton}
          >
            Įsigyti narystę <span>→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
