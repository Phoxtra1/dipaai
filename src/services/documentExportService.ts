import { jsPDF } from "jspdf";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";

/**
 * Strips basic markdown syntax for plain-text exports.
 */
function stripMarkdown(md: string): string {
  return md
    .replace(/^#{1,6}\s+/gm, "")       // headings
    .replace(/\*\*(.+?)\*\*/g, "$1")    // bold
    .replace(/\*(.+?)\*/g, "$1")        // italic
    .replace(/`{1,3}[^`]*`{1,3}/g, (m) => m.replace(/`/g, "")) // inline/block code
    .replace(/^[-*]\s+/gm, "• ")        // list bullets
    .replace(/^\d+\.\s+/gm, (m) => m)   // numbered lists stay
    .trim();
}

function getTitle(content: string): string {
  const firstHeading = content.match(/^#{1,3}\s+(.+)$/m);
  return firstHeading ? firstHeading[1].replace(/\*\*/g, "") : "Odeneho Document";
}

/* ── PDF ── */
export function exportToPDF(content: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const title = getTitle(content);
  const plain = stripMarkdown(content);
  const margin = 15;
  const pageWidth = doc.internal.pageSize.getWidth() - margin * 2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, margin, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  const lines = doc.splitTextToSize(plain, pageWidth) as string[];
  let y = 30;

  for (const line of lines) {
    if (y > 275) {
      doc.addPage();
      y = 15;
    }
    doc.text(line, margin, y);
    y += 6;
  }

  doc.save(`${title.replace(/[^a-zA-Z0-9 ]/g, "").trim()}.pdf`);
}

/* ── DOCX (Word) ── */
export async function exportToDocx(content: string) {
  const title = getTitle(content);
  const plain = stripMarkdown(content);
  const paragraphs = plain.split("\n").filter(Boolean);

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: title,
            heading: HeadingLevel.HEADING_1,
          }),
          ...paragraphs.map(
            (p) =>
              new Paragraph({
                children: [new TextRun({ text: p, size: 22 })],
                spacing: { after: 120 },
              })
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${title.replace(/[^a-zA-Z0-9 ]/g, "").trim()}.docx`);
}

/* ── CSV ── */
export function exportToCSV(content: string) {
  const title = getTitle(content);
  // Extract markdown tables
  const tableRegex = /\|(.+)\|\n\|[-| :]+\|\n((?:\|.+\|\n?)+)/g;
  let csv = "";
  let match: RegExpExecArray | null;

  while ((match = tableRegex.exec(content)) !== null) {
    const header = match[1].split("|").map((c) => c.trim()).filter(Boolean);
    const bodyLines = match[2].trim().split("\n");
    csv += header.join(",") + "\n";
    for (const row of bodyLines) {
      const cols = row.split("|").map((c) => c.trim()).filter(Boolean);
      csv += cols.join(",") + "\n";
    }
    csv += "\n";
  }

  if (!csv) {
    // Fallback: export full text as single-column CSV
    const plain = stripMarkdown(content);
    csv = "Content\n" + plain.split("\n").map((l) => `"${l.replace(/"/g, '""')}"`).join("\n");
  }

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  saveAs(blob, `${title.replace(/[^a-zA-Z0-9 ]/g, "").trim()}.csv`);
}

/* ── XLSX (Spreadsheet) ── */
export function exportToXLSX(content: string) {
  const title = getTitle(content);
  const tableRegex = /\|(.+)\|\n\|[-| :]+\|\n((?:\|.+\|\n?)+)/g;
  const wb = XLSX.utils.book_new();
  let sheetIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tableRegex.exec(content)) !== null) {
    const header = match[1].split("|").map((c) => c.trim()).filter(Boolean);
    const bodyLines = match[2].trim().split("\n");
    const data = [header];
    for (const row of bodyLines) {
      data.push(row.split("|").map((c) => c.trim()).filter(Boolean));
    }
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, `Table ${sheetIndex + 1}`);
    sheetIndex++;
  }

  if (sheetIndex === 0) {
    // Fallback: export text as rows
    const plain = stripMarkdown(content);
    const rows = plain.split("\n").filter(Boolean).map((l) => [l]);
    const ws = XLSX.utils.aoa_to_sheet([["Content"], ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, "Document");
  }

  XLSX.writeFile(wb, `${title.replace(/[^a-zA-Z0-9 ]/g, "").trim()}.xlsx`);
}
