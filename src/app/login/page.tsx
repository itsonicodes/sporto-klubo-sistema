import LoginForm from "./LoginForm";
import { demoEnabled, demoAccounts } from "@/lib/demo";

export const dynamic = "force-dynamic";
export default function LoginPage() {
  return <LoginForm accounts={demoEnabled() ? demoAccounts : []} />;
}
