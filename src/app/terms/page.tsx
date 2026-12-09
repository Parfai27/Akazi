import { LegalLayout } from "@/components/company-page";
import { CONTACT_EMAIL, pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Terms & privacy",
  description:
    "The terms for using Akazi, the Rwanda job board that lists public openings, and what the site stores about you.",
  path: "/terms",
});

const contactLink = (
  <a className="font-semibold text-forest" href={`mailto:${CONTACT_EMAIL}`}>
    {CONTACT_EMAIL}
  </a>
);

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Terms & privacy"
      title="Terms and privacy."
      lede="The rules for using the public Akazi website, and what it stores about you. If you keep using the site, you are agreeing to them. Akazi does not sell your information."
      sections={[
        {
          id: "the-service",
          title: "The service",
          part: { id: "terms", title: "Terms of use" },
          body: (
            <p>
              Akazi lists job openings it finds on public career pages and shows them to people looking for work in
              Rwanda or for remote work they can do from Rwanda. Browsing the site is free. Akazi does not employ you,
              represent the employer, or submit an application on your behalf.
            </p>
          ),
        },
        {
          id: "listings",
          title: "Listings",
          body: (
            <>
              <p>
                Each advert belongs to the employer who published it. The summary and apply notes on a job page are
                Akazi&apos;s. Akazi links to the full advertisement on the employer&apos;s posting rather than copying it,
                and the details Akazi shows may be incomplete or out of date. A deadline, a location, or a requirement on
                Akazi can differ from the original. Check the employer&apos;s page before you apply. When a deadline has
                passed, or the source no longer shows the role, Akazi may remove it without notice.
              </p>
              <p>
                Do not copy the whole board to build another site, and do not hammer the server with automated requests.
                Linking to a single job page is fine.
              </p>
            </>
          ),
        },
        {
          id: "applying",
          title: "Applying",
          body: (
            <p>
              The Apply button leaves Akazi. Whatever you send after that is between you and the employer, under their
              process. Never pay a fee to Akazi or to a stranger who claims they can place you. Akazi will not ask you
              to send mobile money to be considered for a job.
            </p>
          ),
        },
        {
          id: "ads-and-staff",
          title: "Ads and the staff area",
          body: (
            <p>
              Some pages show ads from Google and flyers from advertisers. They are not job offers from Akazi, and a
              click is not an application. The staff area is private. Do not try to sign in unless you operate the site.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Liability",
          body: (
            <p>
              The site is provided as it is. Akazi does not guarantee that a listing is accurate, lawful, or still
              open, or that the site will be available every hour. To the extent the law of Rwanda allows, Akazi is not
              liable for a decision you or an employer make after reading a page here, or for a loss caused by a
              listing that was wrong or late. Nothing on the site is legal, tax, or immigration advice.
            </p>
          ),
        },
        {
          id: "email-alerts",
          title: "Email alerts",
          part: { id: "privacy", title: "Privacy" },
          body: (
            <p>
              If you join alerts and agree, Akazi stores the name, email, studies, and CV text you submit, only to
              compare them with new openings and email you when one looks like a match. Staff can see those signups.
              They are not sold. Matching is automatic and can be wrong, and an alert is not an offer.
            </p>
          ),
        },
        {
          id: "visits",
          title: "Visits and job views",
          body: (
            <p>
              A random cookie counts visits for the staff dashboard. It is not your name or email. Opening a job adds
              to the number of people who viewed that role. That number is not your name.
            </p>
          ),
        },
        {
          id: "chat",
          title: "Ask Akazi chat and job assistant",
          body: (
            <p>
              Messages you type into Ask Akazi, with the last few messages of that chat, and anything you type into a job
              page&apos;s fit check, are sent to Groq, an AI service, to write the reply. Akazi does not save the chat.
              Groq handles these messages under its own privacy policy, so do not type your ID number, passwords, or
              other private details.
            </p>
          ),
        },
        {
          id: "saved",
          title: "Saved jobs and maps",
          body: (
            <p>
              Saved and recently viewed jobs are kept in your own browser, not on Akazi&apos;s server. Job pages with a
              place show a Google Maps map, so Google receives that you viewed the map and may set its own cookies.
            </p>
          ),
        },
        {
          id: "advertising",
          title: "Advertising cookies",
          body: (
            <p>
              Some pages show advertisements from Google. Google may use a cookie to choose and measure those ads. You
              can read how Google uses data at{" "}
              <a
                className="font-semibold break-all text-forest"
                href="https://policies.google.com/technologies/ads"
                target="_blank"
                rel="noopener noreferrer"
              >
                policies.google.com/technologies/ads
              </a>
              .
            </p>
          ),
        },
        {
          id: "your-data",
          title: "Your data, changes and contact",
          body: (
            <p>
              To ask about your data, or to stop email alerts, write to {contactLink} from the email you signed up
              with. This page can be updated by editing it, and the version you see here is the current one.
            </p>
          ),
        },
      ]}
    />
  );
}
