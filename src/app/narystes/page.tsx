import { getMemberships } from "@/lib/membership-controller";
import MembershipsClient from "./_components/MemberShipsList";

export default async function MembershipsPage() {
  const memberships = await getMemberships();
  return <MembershipsClient memberships={memberships} />;
}