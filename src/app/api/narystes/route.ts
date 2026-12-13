import { NextResponse } from "next/server";
import { createMembership } from "@/lib/membership-controller";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { pavadinimas, kaina, treniruotes } = body;

    if (typeof pavadinimas !== "string" || !pavadinimas.trim() || !Number.isFinite(Number(kaina)) || Number(kaina) <= 0) {
      return NextResponse.json(
        { message: "Neteisingi duomenys." },
        { status: 400 }
      );
    }

    const id = await createMembership(pavadinimas.trim(), Number(kaina), treniruotes);

    return NextResponse.json(
      {
        message: "Narystė sukurta!",
        id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Nepavyko sukurti narystės." },
      { status: 500 }
    );
  }
}