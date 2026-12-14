import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";
import { getUser } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import pool from "@/lib/db";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage({ searchParams }: {
  searchParams: Promise<{ purchase?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/login");
  const { purchase } = await searchParams;
  const [memberships] = await pool.execute<RowDataPacket[]>(`SELECT n.pavadinimas AS name, un.pabaigos_data AS endDate,
    nb.name AS status
    FROM Naudotoju_narystes un JOIN Narystes n ON n.id_Naryste=un.fk_Naryste
    JOIN Narystes_busena nb ON nb.id_Narystes_busena=un.narystes_busena
    WHERE un.fk_Naudotojas=? AND un.narystes_busena=1
      AND un.pradzios_data<=CURRENT_DATE() AND un.pabaigos_data>=CURRENT_DATE()
    ORDER BY un.pabaigos_data DESC, un.id_Naudotojo_naryste DESC LIMIT 1`, [user.id]);
  const [questionnaires] = await pool.execute<RowDataPacket[]>("SELECT megstamas_laikas AS time, `megstama_treniruotė` AS workout, `treniruocių_daznis` AS frequency, komentaras AS comment FROM Apklausos WHERE fk_Naudotojas=?", [user.id]);
  const m = memberships[0], q = questionnaires[0];
  return <ProfileForm key={user.id} initialProfile={{ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone, birthDate: user.birthDate }}
    registeredAt={user.registeredAt} roleName={user.roleName} demo={isDemoEmail(user.email)}
    membershipPaymentSuccess={purchase === "success"}
    membership={m ? { name: m.name, endDate: m.endDate, status: m.status } : null}
    questionnaire={q ? { time: q.time, workout: q.workout, frequency: q.frequency, comment: q.comment ?? "" } : null} />;
}
