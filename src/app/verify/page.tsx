import { redirect } from "next/navigation";
import { getUser, ROLE } from "@/lib/auth";
// The former hard-coded 111111 verification was a mock, not real MFA.
export default async function VerifyPage() {
  const user = await getUser();
  if (!user) redirect('/login');
  redirect(user.role === ROLE.admin ? '/admin' : '/dashboard');
}
