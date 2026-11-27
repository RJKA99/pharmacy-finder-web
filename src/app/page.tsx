import { PharmacyFinder } from "@/components/PharmacyFinder";

// Nonce-based CSP requires dynamic rendering: the nonce only exists per
// request (set by middleware.ts), so a statically prerendered page would
// ship with no nonce on its scripts at all and fail to hydrate.
export const dynamic = "force-dynamic";

export default function Home() {
  return <PharmacyFinder />;
}
