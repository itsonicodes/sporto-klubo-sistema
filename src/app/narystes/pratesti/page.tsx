
import Link from "next/link";
import dashboard from "../../dashboard/dashboard.module.css";
import styles from "./page.module.css";
import { getUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import {
  getUserMembership,
  extendUserMembership
} from "@/lib/membership-controller";
import { revalidatePath } from "next/cache";
import ExtendForm from "./_components/ExtendForm";

export default async function ExtendMembershipPage() {
  const user = await getUser();

  if (!user) notFound();

  const userMembership = await getUserMembership(user.id);

  if (!userMembership) notFound();

  async function handleExtend(
    prevState: { message: string; success: boolean },
    formData: FormData
  ) {
    "use server";

    const currentUser = await getUser();

    if (!currentUser) {
      return {
        message: "Turite prisijungti.",
        success: false
      };
    }

    const duration = formData.get("duration");

    if (duration !== "month" && duration !== "year") {
      return {
        message: "Neteisingas pratęsimo laikotarpis.",
        success: false
      };
    }

    const membership = await getUserMembership(currentUser.id);

    if (!membership || membership.narystes_busena !== 1) {
      return {
        message: "Narystės pratęsti negalima.",
        success: false
      };
    }

    const success = await extendUserMembership(
      membership.id_Naudotojo_naryste,
      currentUser.id,
      duration
    );

    if (!success) {
      return {
        message: "Nepavyko pratęsti narystės.",
        success: false
      };
    }

    revalidatePath("/profile");

    revalidatePath("/profile/extend-membership");

    return {
      message: `Narystė sėkmingai pratęsta ${
        duration === "month" ? "1 mėnesiui" : "1 metams"
      }!`,
      success: true
    };
  }

  return (
    <div className={dashboard.page}>
      <main className={`${dashboard.container} ${styles.main}`}>

        <Link href="/profile" className={styles.backLink}>
          ← Grįžti į profilį
        </Link>

        <section className={styles.panel}>

          <div className={styles.extendIcon}>↻</div>

          <span className={styles.eyebrow}>
            NARYSTĖS VALDYMAS
          </span>

          <h1>Pratęsti narystę</h1>

          <p className={styles.description}>
            Pasirinkite, kiek laiko norite pratęsti
            savo sporto klubo narystę.
          </p>

          <div className={styles.membershipBox}>

            <div>
              <span>Dabartinė narystė</span>
              <strong>{userMembership.narystes_pavadinimas}</strong>
            </div>

            <div>
              <span>Galioja iki</span>
              <strong>
                {userMembership.pabaigos_data
                  ? new Date(userMembership.pabaigos_data).toLocaleDateString("lt-LT")
                  : "Nenurodyta"}
              </strong>
            </div>

            <div>
              <span>Dabartinis statusas</span>
              <strong className={styles.activeStatus}>
                {userMembership.busena}
              </strong>
            </div>

          </div>

          <h2 className={styles.sectionTitle}>
            Pasirinkite pratęsimo laikotarpį
          </h2>

          <ExtendForm
            action={handleExtend}
            disabled={userMembership.narystes_busena !== 1}
          />

          <div className={styles.actions}>
            <Link href="/profile" className={styles.secondaryButton}>
              Atšaukti
            </Link>
          </div>

        </section>
      </main>
    </div>
  );
}
