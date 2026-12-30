import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronIcon, DownloadIcon, FileIcon, MailIcon } from "@/components/console/icons";
import { Avatar, Card, CardHeader, EmptyState, StatusPill, buttonPrimary, buttonQuiet } from "@/components/console/ui";
import { isAdmin } from "@/lib/admin-auth";
import { describePrefs, readPrefs } from "@/lib/alert-prefs";
import { studiedBy, studiedLabels } from "@/lib/study-fields";
import { getSignup } from "@/lib/staff-directory";
import { formatPosted } from "@/lib/url";

export const instant = false;

export const metadata = {
  title: "CV",
  robots: { index: false, follow: false },
};

export default async function SignupCvPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const { id } = await params;
  const person = await getSignup(Number(id));
  if (!person) notFound();
  const hasCv = person.hasFile || Boolean(person.cvText);
  const isPdf = person.hasFile && (person.cvType === "application/pdf" || person.cvName.toLowerCase().endsWith(".pdf"));

  return (
    <div className="grid gap-6">
      <Link href="/admin/alerts" className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-forest">
        <ChevronIcon direction="left" className="size-4" />
        Alert signups
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={person.name || person.email} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-[-0.02em] break-words text-ink">{person.name}</h1>
            <p className="mt-1 text-sm text-sage-600">Signed up {formatPosted(person.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`mailto:${person.email}`} className={buttonQuiet}>
              <MailIcon className="size-4" />
              Email
            </a>
            {hasCv ? (
              <a href={`/admin/alerts/${person.id}/cv`} className={buttonPrimary}>
                <DownloadIcon className="size-4" />
                Download CV
              </a>
            ) : null}
          </div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-sage-200 pt-5 text-sm sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-xs font-semibold tracking-[0.08em] text-sage-500 uppercase">Email</dt>
            <dd className="mt-1 truncate font-medium">
              <a href={`mailto:${person.email}`} className="text-forest">
                {person.email}
              </a>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-semibold tracking-[0.08em] text-sage-500 uppercase">Studies</dt>
            <dd className="mt-1 font-medium break-words text-ink">{person.studies || "Not given"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-[0.08em] text-sage-500 uppercase">CV</dt>
            <dd className="mt-1">
              {person.hasFile ? (
                <StatusPill tone="green">{person.cvName || "File attached"}</StatusPill>
              ) : person.cvText ? (
                <StatusPill tone="blue">Pasted as text</StatusPill>
              ) : (
                <StatusPill tone="gray">None</StatusPill>
              )}
            </dd>
          </div>
          <div className="sm:col-span-3">
            <dt className="text-xs font-semibold tracking-[0.08em] text-sage-500 uppercase">Alerts they get</dt>
            <dd className="mt-1 font-medium text-ink">{describePrefs(readPrefs(person.prefs), studiedLabels(studiedBy(person)))}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <CardHeader title="CV" description={person.hasFile ? "The file they uploaded." : person.cvText ? "This CV was pasted as text, so the download is that text." : undefined} />
        <div className="p-5 sm:p-6">
          {isPdf ? (
            <iframe
              title={`${person.name} CV`}
              src={`/admin/alerts/${person.id}/cv?view=1`}
              className="h-[75vh] w-full rounded-2xl border border-sage-200 bg-sage-50"
            />
          ) : person.cvText ? (
            <pre className="overflow-x-auto rounded-2xl bg-sage-50 p-5 font-sans text-sm leading-7 whitespace-pre-wrap text-ink">{person.cvText}</pre>
          ) : (
            <EmptyState icon={<FileIcon className="size-6" />} title="No CV submitted">
              This person signed up with their studies only.
            </EmptyState>
          )}
        </div>
      </Card>
    </div>
  );
}
