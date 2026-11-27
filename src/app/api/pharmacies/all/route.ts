import { NextResponse } from "next/server";
import { allPharmacyPoints } from "@/lib/pharmacies";

// The dataset is bundled at build time, so this answer only changes on deploy.
export const dynamic = "force-static";

export function GET(): Response {
  return NextResponse.json(allPharmacyPoints());
}
