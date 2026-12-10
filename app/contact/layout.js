// The contact page is a client component, so it can't export its own metadata. Without
// this layout it inherited the home page's title and description, which meant two pages
// sharing the same search result text.

export const metadata = {
  title: "Contact a Powell River contractor",
  description:
    "Call 778-230-7676 or send an enquiry. M-CON Enterprises Inc. serves Powell River, the qathet region, Texada Island and the surrounding islands.",
};

export default function Layout({ children }) {
  return children;
}
