import { redirect } from "next/navigation";
import { getUser, ROLE } from "@/lib/auth";
import { getPendingTwoFactor } from "@/lib/two-factor";
import VerifyForm from "./VerifyForm";

export const dynamic = "force-dynamic";
export default async function VerifyPage() {
  const user = await getUser();
  if (user) redirect(user.role === ROLE.admin ? '/admin' : '/dashboard');
  const challenge = await getPendingTwoFactor();
  if (!challenge) redirect('/login');
  return <VerifyForm initial={challenge} />;
}
