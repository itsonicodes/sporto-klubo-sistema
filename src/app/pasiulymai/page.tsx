
import Link from "next/link";
import styles from "./page.module.css";
import { getUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { getUserRecommendations } from "@/lib/recommendation-controller";


export default async function OffersPage() {

  const user = await getUser();

  if (!user) notFound();

  const recommendations = await getUserRecommendations(user.id);
  console.log(recommendations)
  return (
    <main className={styles.page}>

      <section className={styles.container}>
        <Link href="/dashboard" className={styles.backLink}>
          ← Grįžti į pagrindinį
        </Link>

        <div className={styles.heading}>
          <span className={styles.eyebrow}>SPECIALŪS PASIŪLYMAI</span>
          <h1>Treniruočių pasiūlymai</h1>
          <p>
            Atrask specialius pasiūlymus, išsirink treniruotę
            ir siek savo sporto tikslų.
          </p>
        </div>

        <div className={styles.offerGrid}>
          {recommendations.length === 0 ? (
            <p className={styles.description}>
              Šiuo metu pasiūlymų neturime. Užsukite vėliau!
            </p>
          ) : (
            recommendations.map((offer) => (
              <article className={styles.card} key={offer.id_Treniruote}>
                <h2>{offer.pavadinimas}</h2>

                <p>{offer.aprasymas}</p>

                <p>Treneris: {offer.trenerio_vardas} {offer.trenerio_pavarde}</p>

                <p>
                  Pradžia: {new Date(offer.pradzia).toLocaleString("lt-LT")}
                </p>

                <p>
                  Pabaiga: {new Date(offer.pabaiga).toLocaleString("lt-LT")}
                </p>

                <p>Treniruočių salė: {offer.sale}</p>

                <p>Kaina: {offer.kaina ?? "Nenurodyta"} €</p>

                <Link
                  href={`/treniruotes/${offer.id_Treniruote}`}
                  className={styles.button}
                >
                  Registruotis →
                </Link>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
