import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  FOREST,
  INK,
  MARGIN,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  RULE,
  WHITE,
  drawMark,
  slashDate,
  winAnsi,
  wrap,
} from "@/lib/alerts-report-pdf";
import { reportGeneratedAt } from "@/lib/report-range";
import type { ReportRow } from "@/lib/staff-report";

const COLUMNS = [
  { title: "#", width: 28 },
  { title: "Role", width: 220 },
  { title: "Employer", width: 170 },
  { title: "Place", width: 92 },
  { title: "Posted", width: 72 },
  { title: "Status", width: 60 },
  { title: "Opens", width: 44 },
];

/** The staff report as a landscape A4 PDF, laid out like the printed report. */
export async function openingsReportPdf(
  rows: ReportRow[],
  meta: { from: string; to: string; status: string; place: string },
) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const generated = reportGeneratedAt();
  const openCount = rows.filter((row) => row.status === "Open").length;
  const opens = rows.reduce((sum, row) => sum + row.views, 0);
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  function rule() {
    page.drawRectangle({ x: MARGIN, y: y - 2, width: PAGE_WIDTH - MARGIN * 2, height: 1.5, color: FOREST });
  }

  function centered(text: string, size: number, isBold: boolean, color = INK) {
    const face = isBold ? bold : font;
    const safe = winAnsi(text, face, size);
    page.drawText(safe, { x: PAGE_WIDTH / 2 - face.widthOfTextAtSize(safe, size) / 2, y, size, font: face, color });
  }

  function tableHeader() {
    page.drawRectangle({ x: MARGIN, y: y - 4, width: PAGE_WIDTH - MARGIN * 2, height: 18, color: FOREST });
    let x = MARGIN + 6;
    for (const column of COLUMNS) {
      page.drawText(column.title.toUpperCase(), { x, y, size: 8, font: bold, color: WHITE });
      x += column.width;
    }
    y -= 20;
  }

  drawMark(page, MARGIN, y - 36);
  y -= 12;
  centered("AKAZI", 11, true);
  y -= 18;
  centered("STAFF REPORT", 16, true, FOREST);
  y -= 14;
  centered("Openings posted within the selected reporting period.", 9, false);
  y -= 12;
  centered(`Period: ${meta.from} to ${meta.to} - Generated: ${generated}`, 9, false);
  y -= 14;
  rule();
  y -= 18;
  page.drawText(winAnsi(`Period: ${meta.from} to ${meta.to}    Status: ${meta.status}    Place: ${meta.place}`, font, 10), {
    x: MARGIN,
    y,
    size: 10,
    font,
    color: INK,
  });
  y -= 16;
  rule();
  y -= 16;
  page.drawText("OPENING RECORDS", { x: MARGIN, y, size: 11, font: bold, color: FOREST });
  y -= 14;
  tableHeader();

  if (rows.length === 0) {
    page.drawText("No openings were posted in this period.", { x: MARGIN + 6, y, size: 9, font, color: INK });
    y -= 24;
  }

  rows.forEach((row, index) => {
    const cells = [String(index + 1), row.title, row.company, row.place, slashDate(row.listedOn), row.status.toUpperCase(), String(row.views)];
    const wrapped = cells.map((cell, cellIndex) => wrap(cell, cellIndex === 5 ? bold : font, 8, COLUMNS[cellIndex].width - 8));
    const height = Math.max(...wrapped.map((item) => item.length)) * 11 + 6;
    if (y - height < 48) {
      page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
      tableHeader();
    }
    let x = MARGIN + 6;
    wrapped.forEach((item, cellIndex) => {
      item.forEach((line, lineIndex) => {
        page.drawText(line, { x, y: y - lineIndex * 11, size: 8, font: cellIndex === 5 ? bold : font, color: INK });
      });
      x += COLUMNS[cellIndex].width;
    });
    y -= height;
    page.drawRectangle({ x: MARGIN, y: y + 4, width: PAGE_WIDTH - MARGIN * 2, height: 0.4, color: RULE });
  });

  if (y < 56) {
    page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
  }
  y -= 16;
  page.drawRectangle({ x: MARGIN, y: y - 8, width: PAGE_WIDTH - MARGIN * 2, height: 26, color: FOREST });
  const left = `${rows.length} ${rows.length === 1 ? "opening" : "openings"} - ${openCount} open`;
  page.drawText(left, { x: MARGIN + 12, y, size: 10, font: bold, color: WHITE });
  const right = `Opens: ${opens}`;
  page.drawText(right, { x: PAGE_WIDTH - MARGIN - 12 - bold.widthOfTextAtSize(right, 10), y, size: 10, font: bold, color: WHITE });

  return pdf.save();
}
