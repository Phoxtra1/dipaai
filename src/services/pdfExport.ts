// ─── Library PDF Export ───
// Generates a clean, paginated PDF from chapter content using jsPDF.
import jsPDF from "jspdf";

export interface PdfChapter {
  title: string;
  content: string; // markdown-ish plain text
}

export interface PdfBookMeta {
  title: string;
  author: string;
  description?: string;
}

const MARGIN = 56;     // ~0.78"
const LINE_HEIGHT = 16;
const PAGE_W = 595.28; // A4 portrait pt
const PAGE_H = 841.89;

function stripMd(s: string): string {
  return s
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`{1,3}([^`]+)`{1,3}/g, "$1")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1");
}

function ensureRoom(doc: jsPDF, y: number, needed = LINE_HEIGHT): number {
  if (y + needed > PAGE_H - MARGIN) {
    doc.addPage();
    return MARGIN;
  }
  return y;
}

function writeParagraph(
  doc: jsPDF,
  text: string,
  y: number,
  opts: { bold?: boolean; size?: number } = {},
): number {
  const size = opts.size ?? 11;
  doc.setFont("helvetica", opts.bold ? "bold" : "normal");
  doc.setFontSize(size);
  const lines = doc.splitTextToSize(text, PAGE_W - MARGIN * 2) as string[];
  for (const line of lines) {
    y = ensureRoom(doc, y, LINE_HEIGHT);
    doc.text(line, MARGIN, y);
    y += LINE_HEIGHT;
  }
  return y;
}

export function exportBookToPdf(
  meta: PdfBookMeta,
  chapters: PdfChapter[],
  filename?: string,
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  // Title page
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  const titleLines = doc.splitTextToSize(meta.title, PAGE_W - MARGIN * 2);
  let y = 180;
  for (const l of titleLines) {
    doc.text(l, PAGE_W / 2, y, { align: "center" });
    y += 30;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.text(`by ${meta.author}`, PAGE_W / 2, y + 10, { align: "center" });
  if (meta.description) {
    y = writeParagraph(doc, stripMd(meta.description), y + 60, { size: 11 });
  }
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text("Odeneho Library — Offline Edition", PAGE_W / 2, PAGE_H - MARGIN, {
    align: "center",
  });
  doc.setTextColor(0);

  // Chapters
  for (const ch of chapters) {
    doc.addPage();
    y = MARGIN;
    y = writeParagraph(doc, ch.title, y, { bold: true, size: 16 });
    y += 8;
    const blocks = stripMd(ch.content).split(/\n{2,}/);
    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed) continue;
      y = writeParagraph(doc, trimmed, y);
      y += 8;
    }
  }

  // Footer page numbers
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(`${i} / ${total}`, PAGE_W - MARGIN, PAGE_H - 24, {
      align: "right",
    });
    doc.setTextColor(0);
  }

  const safe = (filename ?? meta.title).replace(/[^\w\d\-]+/g, "_");
  doc.save(`${safe}.pdf`);
}

export function exportChapterToPdf(
  meta: PdfBookMeta,
  chapter: PdfChapter,
): void {
  exportBookToPdf(meta, [chapter], `${meta.title}-${chapter.title}`);
}
