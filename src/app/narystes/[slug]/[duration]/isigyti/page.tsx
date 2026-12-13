
import { notFound } from "next/navigation";
import { getMembership } from "@/lib/membership-controller";
import CheckoutClient from "../../../_components/CheckoutClient";

type Duration = "monthly" | "yearly";

type Props = {
  params: Promise<{
    slug: string;
    duration: string;
  }>;
};

const durations: Duration[] = ["monthly", "yearly"];

export default async function CheckoutPage({ params }: Props) {
  const { slug, duration } = await params;

  const id = Number(slug);

  if (!Number.isInteger(id) || id <= 0) return notFound();

  if (!durations.includes(duration as Duration)) {
    return notFound();
  }

  const membership = await getMembership(id);

  if (!membership || membership.aktyvi !== 1) {
    return notFound();
  }

  return (
    <CheckoutClient
      membership={{
        id_Naryste: membership.id_Naryste,
        pavadinimas: membership.pavadinimas,
        kaina: Number(membership.kaina),
      }}
      duration={duration as Duration}
    />
  );
}
