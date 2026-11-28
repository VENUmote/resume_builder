import { createCanvas } from "@napi-rs/canvas";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Document, Packer, Paragraph } from "docx";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { extractDocumentText } from "@/lib/resume-import/document-parser";
import { extractResumeFromText } from "@/lib/resume-import/extractor";

async function scannedResumeImage() {
  const canvas = createCanvas(1200, 260);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  context.font = "bold 58px Arial";
  context.fillText("Jordan Lee jordan@example.com", 35, 145);
  return canvas.toBuffer("image/png");
}

describe("resume document extraction", () => {
  it("extracts TXT without changing its content", async () => {
    const text = "Jordan Lee\nExperience\nBuilt accessible React applications.";
    const result = await extractDocumentText("resume.txt", "text/plain", Buffer.from(text));
    expect(result.text).toBe(text);
    expect(result.usedOCR).toBe(false);
  });

  it("extracts text from a DOCX document", async () => {
    const document = new Document({
      sections: [{ properties: {}, children: [new Paragraph("Jordan Lee"), new Paragraph("jordan@example.com")] }]
    });
    const result = await extractDocumentText(
      "resume.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      Buffer.from(await Packer.toBuffer(document))
    );
    expect(result.text).toContain("Jordan Lee");
    expect(result.text).toContain("jordan@example.com");
  });

  it("preserves PDF sections and extracts resume fields from selectable text", async () => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([600, 800]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const lines = [
      "Jordan Lee",
      "jordan@example.com | 555-0101 | Austin, TX",
      "PROFESSIONAL SUMMARY",
      "Frontend developer with experience building React applications.",
      "EXPERIENCE",
      "Acme Software | Frontend Developer | Jan 2022 - Present",
      "- Built accessible React interfaces for customer products.",
      "EDUCATION",
      "State University | Bachelor of Science in Computer Science | 2021",
      "SKILLS",
      "React, TypeScript, JavaScript"
    ];
    lines.forEach((text, index) => {
      page.drawText(text, { x: 40, y: 760 - index * 30, size: 12, font });
    });

    const result = await extractDocumentText("resume.pdf", "application/pdf", Buffer.from(await pdf.save()));
    const extracted = extractResumeFromText(result.text).resume;

    expect(result.usedOCR).toBe(false);
    expect(extracted.personal.name).toBe("Jordan Lee");
    expect(extracted.personal.email).toBe("jordan@example.com");
    expect(extracted.personal.phone).toBe("555-0101");
    expect(extracted.personal.location).toBe("Austin, TX");
    expect(extracted.summary).toContain("Frontend developer");
    expect(extracted.experience[0].bullets).toContain("Built accessible React interfaces for customer products.");
    expect(extracted.skills.programmingLanguages).toContain("TypeScript");
  }, 60_000);

  it("resolves the PDF worker independently of the app working directory", async () => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([300, 120]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    page.drawText("Jordan Lee jordan@example.com | Senior software engineer", { x: 20, y: 70, size: 12, font });
    const previousDirectory = process.cwd();
    const unrelatedDirectory = mkdtempSync(join(tmpdir(), "resume-parser-"));
    try {
      process.chdir(unrelatedDirectory);
      const result = await extractDocumentText("resume.pdf", "application/pdf", Buffer.from(await pdf.save()));
      expect(result.text).toContain("Jordan Lee");
      expect(result.usedOCR).toBe(false);
    } finally {
      process.chdir(previousDirectory);
      rmSync(unrelatedDirectory, { recursive: true, force: true });
    }
  }, 60_000);

  it("runs local OCR for image-based resume files", async () => {
    const result = await extractDocumentText("resume.png", "image/png", await scannedResumeImage());
    expect(result.usedOCR).toBe(true);
    expect(result.text).toMatch(/Jordan Lee/i);
    expect(result.text).toMatch(/jordan@example\.com/i);
  }, 60_000);

  it("renders scanned PDF pages and extracts them using OCR", async () => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([600, 220]);
    const image = await pdf.embedPng(await scannedResumeImage());
    page.drawImage(image, { x: 25, y: 45, width: 540, height: 115 });
    const result = await extractDocumentText("scan.pdf", "application/pdf", Buffer.from(await pdf.save()));
    expect(result.usedOCR).toBe(true);
    expect(result.text).toMatch(/Jordan Lee/i);
    expect(result.text).toMatch(/jordan@example\.com/i);
  }, 60_000);

  it("rejects unsupported formats explicitly", async () => {
    await expect(extractDocumentText("resume.doc", "application/msword", Buffer.from("data")))
      .rejects.toMatchObject({ code: "UNSUPPORTED_FILE" });
  });
});
