import Link from "next/link";
import ServicePage from "@/components/ServicePage";
import { RATES, QUOTE_FEES } from "@/lib/services";

// Replaces the old /areas-of-service/powell-river-home-repairs page. People searching for
// repairs mostly want to know what it will cost and whether anyone will take a small job,
// so this page leads with how the pricing works. Every figure is the same as the home
// page and the FAQ.

export const metadata = {
  title: "Home repairs in Powell River",
  description:
    "Home repairs and carpentry in Powell River and the qathet region from a red seal carpenter's crew. Published hourly rate, weekly invoicing, and a firm price where the scope is known.",
};

export default function Page() {
  return (
    <ServicePage
      title="Home repairs in Powell River"
      lede="Repairs and carpentry for homes in Powell River and the qathet region, from a crew run by a red seal carpenter."
      rates={RATES}
    >
      <h2>What it costs</h2>
      <p>
        Our rates are published, and they&apos;re the same for everyone. Where the scope is
        known we prefer to give a firm price, so you know the number before we start. Where
        it isn&apos;t, we invoice every week so you can keep track of costs as the work
        runs.
      </p>
      <p>
        Materials, subtrades, engineers, dump fees, permits, architects and miscellaneous
        expenses are billed at a 20% markup, and digital copies of receipts are available on
        request. We supply our own materials.
      </p>

      <h2>How we work</h2>
      <p>
        We work quality and safety first, and we don&apos;t rush a job to get to the next
        one. A deposit is taken at the start and applied to your final weekly invoice;
        anything left over is refunded promptly.
      </p>
      <p>
        If we can&apos;t fit your project into our schedule, we&apos;ll say so and
        we&apos;re happy to recommend another contractor who might be able to.
      </p>

      <h2>Work we send elsewhere</h2>
      <p>
        We install roofing on sheds, garages and other buildings that aren&apos;t over
        living space, and arrange subcontractors for roofs over living space. We
        don&apos;t do torch-on roofing, and for seamless aluminum gutters we point people
        to local installers. The{" "}
        <Link href="/faq" className="text-red underline hover:text-red-dark">FAQ</Link>{" "}
        says who we&apos;d call.
      </p>

      <h2>Outside Powell River</h2>
      <p>For quotes outside town, there&apos;s a quote fee:</p>
      <ul>
        {QUOTE_FEES.map((q) => (
          <li key={q.label}>
            {q.label}: {q.value}
          </li>
        ))}
      </ul>

      <h2>Related</h2>
      <p>
        Bigger jobs are on our{" "}
        <Link href="/renovations" className="text-red underline hover:text-red-dark">renovations</Link>,{" "}
        <Link href="/framing-and-carpentry" className="text-red underline hover:text-red-dark">framing and carpentry</Link>{" "}
        and{" "}
        <Link href="/decks-siding-and-exterior" className="text-red underline hover:text-red-dark">decks, siding and exterior</Link>{" "}
        pages.
      </p>
    </ServicePage>
  );
}
