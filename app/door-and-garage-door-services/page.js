import Link from "next/link";
import ServicePage from "@/components/ServicePage";
import { RATES } from "@/lib/services";

// Replaces the old /areas-of-service/powell-river-door-services page, which was still
// bringing in search traffic after the site moved. Everything below restates what the
// rest of the site already says about doors and garage doors — nothing new is claimed.

export const metadata = {
  title: "Garage door and door service in Powell River",
  description:
    "Garage door repair, supply and installation, plus door and window work, in Powell River and the qathet region. Published hourly rates, and a firm price where the scope is known.",
};

export default function Page() {
  return (
    <ServicePage
      title="Garage door and door service in Powell River"
      lede="We service, supply and install garage doors, and we install doors and windows, across Powell River and the qathet region."
      rates={RATES}
    >
      <h2>Garage doors</h2>
      <p>
        We service, supply and install garage doors &mdash; whether that&apos;s a repair to
        what you have or a full replacement.
      </p>
      <p>
        We supply our own materials, so the right door and hardware go into your build and
        there&apos;s no waiting on procurement.
      </p>

      <h2>Doors and windows</h2>
      <p>
        Doors and windows are part of our exterior and renovation work, alongside siding
        and decks. See{" "}
        <Link href="/decks-siding-and-exterior" className="text-red underline hover:text-red-dark">
          decks, siding and exterior
        </Link>{" "}
        for how we approach that work.
      </p>

      <h2>How it&apos;s priced</h2>
      <p>
        Where the scope is known, we prefer a firm price &mdash; what we quote is what we
        charge. Where it isn&apos;t, we invoice weekly so you can watch the costs as the
        job runs. Materials are billed at a 20% markup, and digital copies of receipts are
        available on request.
      </p>
      <p>
        We carry $5 million in liability insurance and our WorkSafeBC coverage is up to
        date.
      </p>
    </ServicePage>
  );
}
