import Link from "next/link";
import ServicePage from "@/components/ServicePage";
import { RATES } from "@/lib/services";

// Replaces the old /areas-of-service/powell-river-gutter-services page. The honest answer
// here includes who else to call, which is the same approach the FAQ takes.

export const metadata = {
  title: "European gutters in Powell River",
  description:
    "European-style gutter installation in Powell River and the qathet region. For seamless aluminum we'll point you to local installers Modern Windows or Gutter Shark.",
};

export default function Page() {
  return (
    <ServicePage
      title="European gutters in Powell River"
      lede="We install European-style gutters. For seamless aluminum, there are two local companies we'd send you to instead."
      rates={RATES}
    >
      <h2>What we install</h2>
      <p>
        We install European-style gutters. We supply our own materials, so the right
        products go into your project and no time is lost to procurement delays.
      </p>

      <h2>If you want seamless aluminum</h2>
      <p>
        We&apos;d point you to Modern Windows or Gutter Shark &mdash; both local, both do
        good work. We&apos;d rather send you somewhere useful than quote on something
        outside what we do.
      </p>

      <h2>Gutters with other exterior work</h2>
      <p>
        Gutters often come up alongside siding, roofing and deck work. See{" "}
        <Link href="/decks-siding-and-exterior" className="text-red underline hover:text-red-dark">
          decks, siding and exterior
        </Link>{" "}
        and{" "}
        <Link href="/roofing" className="text-red underline hover:text-red-dark">
          roofing
        </Link>
        .
      </p>

      <h2>How it&apos;s priced</h2>
      <p>
        Where the scope is known, we prefer a firm price &mdash; what we quote is what we
        charge. Materials are billed at a 20% markup, and digital copies of receipts are
        available on request.
      </p>
    </ServicePage>
  );
}
