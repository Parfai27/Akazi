// Groups the alert email log into the rows the staff Mail page shows. Kept free of the database so it can be tested alone.

export type MailRow = {
  id: number;
  name: string;
  email: string;
  title: string;
  status: string;
  detail: string;
  createdAt: string;
};

export type MailSummary = { sent: number; queued: number; failed: number };

/** The note under an email's status. Only a failed email gets the failure text when no reason was kept. */
function mailDetail(status: string, detail: string) {
  if (status === "failed" && (!detail || detail === "error")) return "The mail service could not send this note.";
  return detail || "";
}

export function presentMail(rows: MailRow[]): { summary: MailSummary; rows: MailRow[] } {
  const groups = new Map<string, MailRow & { count: number }>();
  for (const row of rows) {
    const key = `${row.email}|${row.status}|${(row.createdAt || "").slice(0, 16)}`;
    const found = groups.get(key);
    if (found) found.count += 1;
    else groups.set(key, { ...row, count: 1, detail: mailDetail(row.status, row.detail) });
  }
  const grouped = [...groups.values()].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  const summary = { sent: 0, queued: 0, failed: 0 };
  for (const row of grouped) {
    if (row.status === "sent" || row.status === "queued" || row.status === "failed") summary[row.status] += 1;
  }
  return {
    summary,
    rows: grouped.slice(0, 40).map((row, index) => ({
      id: index + 1,
      name: row.name,
      email: row.email,
      title: row.count === 1 ? row.title : `${row.count} roles, including ${row.title}`,
      status: row.status,
      detail: row.detail,
      createdAt: row.createdAt,
    })),
  };
}
