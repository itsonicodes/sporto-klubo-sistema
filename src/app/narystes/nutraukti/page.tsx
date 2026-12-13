import Link from "next/link";
import dashboard from "../../dashboard/dashboard.module.css";
import styles from "./page.module.css";
import { getUser } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { getUserMembership, cancelUserMembership } from "@/lib/membership-controller";
import { revalidatePath } from "next/cache";

export default async function CancelMembershipPage() {
  const user = await getUser();
  if (!user) notFound();

  const userMembership = await getUserMembership(user.id);
  if (!userMembership) notFound();

  async function handleCancelMembership() {
    "use server";

    const currentUser = await getUser();
    if (!currentUser) redirect("/login");

    const success = await cancelUserMembership(
      userMembership.id_Naudotojo_naryste,
      currentUser.id
    );

    if (!success) {
      throw new Error("Nepavyko nutraukti narystės.");
    }

    revalidatePath("/profile");
    redirect("/profile");
  }

  return (
    <div className={dashboard.page}>
      <main className={`${dashboard.container} ${styles.main}`}>
        <Link href="/profile" className={styles.backLink}>
          ← Grįžti į profilį
        </Link>

        <section className={styles.panel}>
          <div className={styles.warningIcon}>!</div>

          <span className={styles.eyebrow}>NARYSTĖS VALDYMAS</span>
          <h1>Nutraukti narystę</h1>

          <p className={styles.description}>
            Apgailestaujame, kad svarstote nutraukti narystę.
            Prieš tęsdami peržiūrėkite informaciją apie savo narystę.
          </p>

          <div className={styles.membershipBox}>
            <div>
              <span>Dabartinė narystė</span>
              <strong>{userMembership.narystes_pavadinimas}</strong>
            </div>

            <div>
              <span>Galioja iki</span>
              <strong>{userMembership.pabaigos_data}</strong>
            </div>

            <div>
              <span>Statusas</span>
              <strong className={styles.activeStatus}>
                {userMembership.busena}
              </strong>
            </div>
          </div>

          <div className={styles.actions}>
            <form action={handleCancelMembership}>
              <button
                type="submit"
                className={styles.dangerButton}
                disabled={userMembership.narystes_busena !== 1}
              >
                Patvirtinti nutraukimą
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}