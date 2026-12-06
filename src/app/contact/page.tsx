import Link from "next/link";
import { CompanyHero, IconBadge, MailIcon } from "@/components/company-page";
import { ContactEmailActions } from "@/components/contact-email";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { CONTACT_EMAIL, INSTAGRAM_URL, pageMeta, WHATSAPP_CHANNEL_URL, WHATSAPP_GROUP_URL } from "@/lib/site";

export const metadata = pageMeta({
  title: "Contact",
  description: "Contact Akazi about a listing, a removal request, email alerts, or a partnership.",
  path: "/contact",
});

const topics = [
  "Report a listing that is incorrect, has closed, or is not open to applicants in Rwanda.",
  "Request the removal of a listing, or unsubscribe from email alerts.",
  "Suggest a public careers page for us to include.",
  "Report a technical problem with the website or its advertising.",
  "Discuss a partnership or another enquiry.",
];

const faqs = [
  {
    q: "Can Akazi submit my application?",
    a: "No. Applications go directly to the employer. Select Apply on the listing to reach their application page.",
  },
  {
    q: "What should I include in my message?",
    a: "If your message concerns a job, include the link to the listing. If it concerns email alerts, include the email address you registered with.",
  },
  {
    q: "Can I contact you on WhatsApp or Instagram?",
    a: "Our WhatsApp and Instagram accounts share new openings and updates. For support, corrections, or removal requests, please email us so we can respond properly.",
  },
  {
    q: "Which languages can I write in?",
    a: "You may write in English, French, or Kinyarwanda, and we will reply in the same language.",
  },
];

export default function ContactPage() {
  return (
    <main className="akazi-terrain">
      <CompanyHero
        photo={{ src: "/people/work-finance.jpg", position: "center 30%" }}
        eyebrow="Contact"
        title="Get in touch."
        lede="Questions, corrections, and removal requests all reach one inbox, where every message is read by the Akazi team."
      />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 className="akazi-wipe text-3xl font-extrabold tracking-tight text-ink">How to reach us</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          <li className="sm:col-span-2">
            <div className="akazi-reveal rounded-2xl border border-forest/30 bg-card p-5 sm:p-6">
              <div className="flex gap-4">
                <IconBadge>
                  <MailIcon />
                </IconBadge>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-muted">Email · recommended</p>
                  <p className="mt-1 text-lg font-extrabold tracking-tight break-all text-ink select-all">{CONTACT_EMAIL}</p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    For listing corrections, removal requests, email alerts, and partnerships. Choose an option below and a new
                    message opens, addressed to us, ready for your subject and message.
                  </p>
                </div>
              </div>
              <ContactEmailActions email={CONTACT_EMAIL} />
            </div>
          </li>
          <li>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="akazi-reveal flex h-full gap-4 rounded-2xl border border-line bg-card p-5 hover:border-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <IconBadge>
                <InstagramIcon />
              </IconBadge>
              <span>
                <span className="block text-sm font-semibold text-muted">Instagram</span>
                <span className="mt-1 block text-lg font-extrabold tracking-tight text-ink">@akazi.co.rw</span>
                <span className="mt-2 block text-sm leading-6 text-muted">Follow new openings and updates. For support, please email us.</span>
              </span>
            </a>
          </li>
          <li>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="akazi-reveal flex h-full gap-4 rounded-2xl border border-line bg-card p-5 hover:border-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <IconBadge>
                <WhatsAppIcon />
              </IconBadge>
              <span>
                <span className="block text-sm font-semibold text-muted">WhatsApp channel</span>
                <span className="mt-1 block text-lg font-extrabold tracking-tight text-ink">Akazi channel</span>
                <span className="mt-2 block text-sm leading-6 text-muted">Receive new openings as soon as they are posted.</span>
              </span>
            </a>
          </li>
          <li>
            <a
              href={WHATSAPP_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="akazi-reveal flex h-full gap-4 rounded-2xl border border-line bg-card p-5 hover:border-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <IconBadge>
                <WhatsAppIcon />
              </IconBadge>
              <span>
                <span className="block text-sm font-semibold text-muted">WhatsApp group</span>
                <span className="mt-1 block text-lg font-extrabold tracking-tight text-ink">Akazi group</span>
                <span className="mt-2 block text-sm leading-6 text-muted">Join the community conversation. For support, please email us.</span>
              </span>
            </a>
          </li>
        </ul>

        <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="akazi-reveal rounded-2xl border border-line bg-card p-5 sm:p-6" aria-labelledby="topics-title">
            <h2 id="topics-title" className="text-2xl font-extrabold tracking-tight text-ink">
              How we can help
            </h2>
            <ul className="mt-4 space-y-3">
              {topics.map((topic) => (
                <li key={topic} className="flex gap-3 text-sm leading-6 text-muted">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-amber bg-amber px-5 py-6 sm:p-6" aria-labelledby="expect-title">
            <h2 id="expect-title" className="text-2xl font-extrabold tracking-tight text-ink">
              What to expect
            </h2>
            <p className="mt-3 text-sm leading-6 text-clay-deep">
              Every message is read and answered by a member of the Akazi team. You may write in English, French, or
              Kinyarwanda, and we will reply in the same language.
            </p>
            <p className="mt-3 text-sm leading-6 text-clay-deep">
              To help us respond quickly, include the link to the listing or the email address your message concerns.
            </p>
            <p className="mt-3 text-sm leading-6 text-clay-deep">
              Our{" "}
              <Link className="font-semibold text-forest underline-offset-4 hover:underline" href="/privacy">
                Privacy Policy
              </Link>{" "}
              explains what information we store, and our{" "}
              <Link className="font-semibold text-forest underline-offset-4 hover:underline" href="/terms">
                Terms of Use
              </Link>{" "}
              explain what our listings do and do not include.
            </p>
          </section>
        </div>

        <section className="mt-14" aria-labelledby="faq-title">
          <h2 id="faq-title" className="akazi-wipe text-3xl font-extrabold tracking-tight text-ink">
            Frequently asked questions
          </h2>
          <dl className="mt-6 grid gap-4 md:grid-cols-2">
            {faqs.map((item) => (
              <div key={item.q} className="akazi-reveal rounded-2xl border border-line bg-card p-5">
                <dt className="text-base font-extrabold tracking-tight text-ink">{item.q}</dt>
                <dd className="mt-2 text-sm leading-6 text-muted">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
