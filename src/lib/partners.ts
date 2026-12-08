/** Businesses that advertise on Akazi. Each card is marked Sponsored and its links carry rel="sponsored". */
export type Partner = {
  id: "ks-applications" | "sovira-tech";
  name: string;
  /** What they offer, in a few words, under the name. */
  tagline: string;
  headline: string;
  body: string;
  cta: string;
  href: string;
  logo: string;
};

const KS_WHATSAPP_TEXT = "Hello KS Applications, I found you on Akazi and would like help with a scholarship application.";

export const PARTNERS: Record<Partner["id"], Partner> = {
  "ks-applications": {
    id: "ks-applications",
    name: "KS Applications",
    tagline: "Scholarship application service",
    headline: "Scholarship applications, done for you",
    body: "Skip the forms and the paperwork. KS Applications applies for you and gathers every document the scholarship asks for, at a low price made for students. Send a message and get started today.",
    cta: "Get started on WhatsApp",
    href: `https://wa.me/250721170767?text=${encodeURIComponent(KS_WHATSAPP_TEXT)}`,
    logo: "/partners/ks-applications.svg",
  },
  "sovira-tech": {
    id: "sovira-tech",
    name: "Sovira Tech",
    tagline: "Software company in Kigali",
    headline: "Need a website or software?",
    body: "Sovira Tech, the Kigali team that built Akazi, makes websites, custom software, AI tools and dashboards, and offers IT support. Get a written quote within one working day.",
    cta: "Get a free quote",
    href: "https://sovira-tech.vercel.app/quote",
    logo: "/partners/sovira-tech.svg",
  },
};
