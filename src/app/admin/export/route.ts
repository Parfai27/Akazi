import { connection, NextResponse } from "next/server";
import { alertsReportPdf } from "@/lib/alerts-report-pdf";
import { openingsReportPdf } from "@/lib/openings-report-pdf";
import { validateReport } from "@/lib/report-range";
import { reportOpenings } from "@/lib/staff-report";
import { isAdmin } from "@/lib/admin-auth";
import { getAlertRows, getOpeningRows } from "@/lib/staff-directory";

function cell(value: string | number | boolean) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function csv(rows: (string | number | boolean)[][]) {
  return rows.map((row) => row.map(cell).join(",")).join("\n");
}

const STATUS_LABELS = { all: "All openings", open: "Open", closed: "Closed" } as const;
const PLACE_LABELS = { all: "All places", kigali: "Kigali", rwanda: "Elsewhere in Rwanda", remote: "Remote" } as const;

export async function GET(request: Request) {
  await connection();
  if (!(await isAdmin())) return NextResponse.redirect(new URL("/admin", request.url));
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind");
  if (kind === "report" || kind === "report-csv") {
    const result = validateReport({
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      status: params.get("status") ?? undefined,
      place: params.get("place") ?? undefined,
    });
    if (!result.ok) return new NextResponse(result.error, { status: 400 });
    const { query } = result;
    const rows = await reportOpenings(query);
    const name = `akazi-report-${query.from}-to-${query.to}`;
    if (kind === "report-csv") {
      const body = csv([
        ["#", "Role", "Employer", "Place", "Posted", "Status", "Opens"],
        ...rows.map((row, index) => [index + 1, row.title, row.company, row.place, row.listedOn, row.status, row.views]),
      ]);
      return new NextResponse(body, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="${name}.csv"`,
          "cache-control": "private, no-store",
        },
      });
    }
    const pdf = await openingsReportPdf(rows, {
      from: query.from,
      to: query.to,
      status: STATUS_LABELS[query.status],
      place: PLACE_LABELS[query.place],
    });
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${name}.pdf"`,
        "cache-control": "private, no-store",
      },
    });
  }
  if (kind === "alerts") {
    const rows = await getAlertRows();
    const pdf = await alertsReportPdf(rows);
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": 'attachment; filename="akazi-alerts.pdf"',
        "cache-control": "private, no-store",
      },
    });
  }
  const rows = await getOpeningRows();
  const body = csv([
    ["Role", "Employer", "Type", "Opens", "Deadline", "Open", "New"],
    ...rows.map((row) => [row.title, row.company, row.role, row.views, row.deadline ?? "", row.active ? "yes" : "no", row.isNew ? "yes" : "no"]),
  ]);
  return new NextResponse(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="akazi-openings.csv"',
    },
  });
}
