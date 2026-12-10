/** @type {import('next').NextConfig} */

// Redirects from the old LinkNow URL structure.
//
// The old site had 142 pages, including 95 templated location pages — a page per service
// per town. Those are consolidated here, but every old URL still has to resolve: links
// from directories, Google's index and anything a past client bookmarked all point at
// them. A 301 passes the accumulated ranking to the new page; a 404 throws it away.
const redirects = [
  // The four old location pages that were still getting search traffic in December 2026
  // (Search Console, last three months). Each used to fall through to the "/areas-of-
  // service/:slug+" wildcard below and land on the home page, which is the wrong answer
  // for someone who searched "garage door repair" or "gutters". They go to the page that
  // actually answers the search. These must stay above the wildcards.
  ["/areas-of-service/powell-river-door-services", "/door-and-garage-door-services"],
  ["/areas-of-service/powell-river-gutter-services", "/gutters"],
  ["/areas-of-service/powell-river-home-repairs", "/home-repairs"],
  ["/areas-of-service/powell-river-restoration-contractors", "/insurance-and-restoration"],
  // This page was picking up searches from Ontario ("commercial renovation Oakville").
  // /commercial is the closest match; sending it to /renovations was a worse fit.
  ["/renovations/commercial-renovations", "/commercial"],

  // Service pages under their old paths
  ["/services/kitchen-renovations", "/renovations"],
  ["/services/bathroom-renovations", "/renovations"],
  ["/renovations/basement-renovations", "/renovations"],
  ["/services/countertop-installation", "/renovations"],
  ["/services/hardwood-flooring", "/renovations"],
  ["/services/home-improvement", "/renovations"],
  ["/services/home-repair", "/home-repairs"],
  ["/construction/framing", "/framing-and-carpentry"],
  ["/services/carpentry", "/framing-and-carpentry"],
  ["/construction/new-construction", "/new-builds"],
  ["/services/garages", "/new-builds"],
  ["/services/deck-construction", "/decks-siding-and-exterior"],
  ["/services/siding", "/decks-siding-and-exterior"],
  ["/services/window-installation", "/decks-siding-and-exterior"],
  ["/services/door-services", "/door-and-garage-door-services"],
  ["/services/fencing", "/decks-siding-and-exterior"],
  ["/services/gutter-services", "/gutters"],
  ["/construction/concrete", "/concrete-and-icf"],
  ["/services/foundations", "/concrete-and-icf"],
  ["/services/roofing", "/roofing"],
  ["/services/commercial-roof-repair", "/roofing"],
  ["/services/chimney-removal", "/faq"],
  ["/services/insurance-emergency-work-and-rebuilds", "/insurance-and-restoration"],
  ["/services/commercial", "/commercial"],
  ["/services/general-contractor", "/"],
  ["/services/construction-contractor", "/"],
  ["/services/renovation-contractor", "/"],
  ["/services/storage-facilities", "/"],
  ["/services/rental-equipment", "/insurance-and-restoration"],
  ["/services/real-estate-transaction-quotes", "/contact"],
  ["/about-us", "/about"],
  ["/about-us/testimonials", "/about"],
  ["/about-us/gallery", "/gallery"],
  ["/contact-us", "/contact"],
  // "/blog" used to redirect to the home page. The site has a real blog now, so it's gone.
];

const nextConfig = {
  async redirects() {
    return [
      ...redirects.map(([source, destination]) => ({ source, destination, permanent: true })),
      // The same four services in other towns' old pages (the old structure was
      // <town>-<service>) go to the matching service page rather than the home page.
      // They have to sit above the catch-all wildcard further down.
      { source: "/areas-of-service/:slug(.+-door-services)", destination: "/door-and-garage-door-services", permanent: true },
      { source: "/areas-of-service/:slug(.+-gutter-services)", destination: "/gutters", permanent: true },
      { source: "/areas-of-service/:slug(.+-home-repairs)", destination: "/home-repairs", permanent: true },
      { source: "/areas-of-service/:slug(.+-restoration-contractors)", destination: "/insurance-and-restoration", permanent: true },
      // Every location landing page folded into its service. The old structure was
      // /areas-of-service/<town>-<service>, so one wildcard catches all 95 rather than
      // listing them — they were templated from the same copy anyway.
      // ":slug+" requires at least one path segment. With ":slug*" the pattern also
      // matches the bare path, so "/renovations" matched its own rule and redirected to
      // itself — an infinite loop that took the page down entirely. The others were
      // harmless only because their destination happened to differ from their source.
      { source: "/areas-of-service/:slug+", destination: "/", permanent: true },
      { source: "/services/:slug+", destination: "/", permanent: true },
      { source: "/construction/:slug+", destination: "/", permanent: true },
      { source: "/renovations/:slug+", destination: "/renovations", permanent: true },
    ];
  },
};

export default nextConfig;
