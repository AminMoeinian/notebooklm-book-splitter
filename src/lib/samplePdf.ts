import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Generates a realistic multi-chapter sample PDF right in the browser
 * so first-time visitors or professors can test the splitter in 1 click.
 */
export async function generateSampleBookPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const sampleChapters = [
    { title: 'Chapter 1: Foundations of Research Design', pages: 18 },
    { title: 'Chapter 2: Literature Review & Critical Synthesis', pages: 24 },
    { title: 'Chapter 3: Quantitative & Qualitative Methods', pages: 46 }, // intentionally > 40 to showcase long-chapter alert & split!
    { title: 'Chapter 4: Data Analysis and Interpretation', pages: 22 },
    { title: 'Chapter 5: Academic Writing & Publishing', pages: 16 },
  ];

  // Cover page
  const cover = doc.addPage([595, 842]);
  cover.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: rgb(0, 0.23, 0.36) });
  cover.drawRectangle({ x: 0, y: 0, width: 595, height: 18, color: rgb(0, 0.64, 0.6) });
  cover.drawText('ACADEMIC RESEARCH HANDBOOK', {
    x: 64,
    y: 560,
    size: 26,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  cover.drawText('Sample Textbook for NotebookLM Book Splitter Demo', {
    x: 64,
    y: 520,
    size: 14,
    font: fontRegular,
    color: rgb(0.75, 0.93, 0.92),
  });

  // Table of Contents page
  const tocPage = doc.addPage([595, 842]);
  tocPage.drawText('Table of Contents', {
    x: 64,
    y: 760,
    size: 22,
    font: fontBold,
    color: rgb(0, 0.23, 0.36),
  });

  let cursorPage = 3;
  sampleChapters.forEach((ch, idx) => {
    const y = 700 - idx * 34;
    tocPage.drawText(`${ch.title}  ........  Page ${cursorPage}`, {
      x: 64,
      y,
      size: 13,
      font: fontRegular,
      color: rgb(0.15, 0.18, 0.24),
    });
    cursorPage += ch.pages;
  });

  // Add chapter pages
  let globalPage = 3;
  for (const ch of sampleChapters) {
    for (let i = 1; i <= ch.pages; i++) {
      const page = doc.addPage([595, 842]);
      if (i === 1) {
        page.drawRectangle({ x: 0, y: 740, width: 595, height: 102, color: rgb(0.92, 0.97, 0.97) });
        page.drawText(ch.title, {
          x: 56,
          y: 785,
          size: 18,
          font: fontBold,
          color: rgb(0, 0.23, 0.36),
        });
      } else {
        page.drawText(ch.title, {
          x: 56,
          y: 795,
          size: 10,
          font: fontRegular,
          color: rgb(0.45, 0.5, 0.58),
        });
      }

      page.drawText(`Section page ${i} of ${ch.pages}  |  PDF Page ${globalPage}`, {
        x: 56,
        y: 710,
        size: 11,
        font: fontRegular,
        color: rgb(0.3, 0.35, 0.42),
      });

      page.drawText(
        'This is a lightweight sample page generated locally in your browser to demonstrate chapter splitting.',
        {
          x: 56,
          y: 660,
          size: 11,
          font: fontRegular,
          color: rgb(0.2, 0.24, 0.3),
        }
      );

      globalPage += 1;
    }
  }

  const bytes = await doc.save();
  return new File([bytes as BlobPart], 'Sample_Academic_Handbook_128p.pdf', {
    type: 'application/pdf',
  });
}
