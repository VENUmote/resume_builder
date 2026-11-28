import { createCanvas } from "@napi-rs/canvas";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { createWorker } from "tesseract.js";

const require = createRequire(import.meta.url);
const MAX_PDF_PAGES_FOR_OCR = 12;
const MAX_PDF_PAGES = 100;

function runtimePackageFile(...segments: string[]) {
  const searchRoots = [process.cwd(), process.argv[1] ? dirname(process.argv[1]) : ""].filter(Boolean);
  for (const root of searchRoots) {
    let directory = root;
    while (true) {
      const filePath = join(directory, "node_modules", ...segments);
      if (existsSync(filePath)) return filePath;
      const parent = dirname(directory);
      if (parent === directory) break;
      directory = parent;
    }
  }
  throw new Error(`Required runtime file is missing: ${segments.join("/")}`);
}

function extractPDFPageText(items: readonly unknown[]) {
  const lines: string[] = [];
  let line = "";
  let previousY: number | undefined;
  const flushLine = () => {
    if (line.trim()) lines.push(line.trim());
    line = "";
  };

  for (const item of items) {
    if (!item || typeof item !== "object" || !("str" in item) || typeof item.str !== "string" || !item.str) continue;
    const y = "transform" in item && Array.isArray(item.transform) ? item.transform[5] : undefined;
    if (line && typeof y === "number" && typeof previousY === "number" && Math.abs(y - previousY) > 2) {
      flushLine();
    }
    if (line && !/\s$/.test(line)) line += " ";
    line += item.str;
    if ("hasEOL" in item && item.hasEOL) flushLine();
    if (typeof y === "number") previousY = y;
  }
  flushLine();
  return lines.join("\n");
}

export class DocumentExtractionError extends Error {
  constructor(
    message: string,
    readonly code: "UNSUPPORTED_FILE" | "EMPTY_DOCUMENT" | "INVALID_DOCUMENT" | "OCR_FAILED" | "TOO_MANY_PAGES"
  ) {
    super(message);
    this.name = "DocumentExtractionError";
  }
}

function isImage(mimeType: string, fileName: string) {
  return /^image\/(png|jpeg|webp|tiff)$/i.test(mimeType)
    || /\.(png|jpe?g|webp|tiff?)$/i.test(fileName);
}

async function createOCRWorker() {
  const english = require("@tesseract.js-data/eng") as { langPath: string; gzip: boolean };
  return createWorker("eng", 1, {
    workerPath: runtimePackageFile("tesseract.js", "src", "worker-script", "node", "index.js"),
    corePath: runtimePackageFile("tesseract.js-core", "tesseract-core.wasm.js"),
    langPath: english.langPath,
    gzip: english.gzip,
    cacheMethod: "write"
  });
}

async function recognizeImage(image: Buffer): Promise<string> {
  const worker = await createOCRWorker();
  try {
    const result = await worker.recognize(image);
    return result.data.text.trim();
  } finally {
    await worker.terminate();
  }
}

async function extractPDF(buffer: Buffer): Promise<{ text: string; usedOCR: boolean }> {
  let pdfjs: typeof import("pdfjs-dist/legacy/build/pdf.mjs");
  try {
    pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  } catch {
    throw new DocumentExtractionError("The PDF reader could not be loaded.", "INVALID_DOCUMENT");
  }
  try {
    const workerPath = runtimePackageFile("pdfjs-dist", "legacy", "build", "pdf.worker.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
  } catch (error) {
    console.error("Could not locate the PDF.js worker", error);
    throw new DocumentExtractionError("The PDF reader could not initialize. Restart the app after installing its dependencies.", "INVALID_DOCUMENT");
  }
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), useWorkerFetch: false });
  let document: Awaited<typeof task.promise>;
  try {
    document = await task.promise;
  } catch (error) {
    console.error("PDF document loading failed", error);
    await task.destroy();
    throw new DocumentExtractionError("Could not read this PDF. Check that it is not damaged or password-protected.", "INVALID_DOCUMENT");
  }

  try {
    if (document.numPages > MAX_PDF_PAGES) {
      throw new DocumentExtractionError(`PDF extraction is limited to ${MAX_PDF_PAGES} pages per upload.`, "TOO_MANY_PAGES");
    }

    const textPages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      textPages.push(extractPDFPageText(content.items));
      page.cleanup();
    }
    const text = textPages.join("\n").trim();
    if (text.length >= 40) return { text, usedOCR: false };
    if (document.numPages > MAX_PDF_PAGES_FOR_OCR) {
      throw new DocumentExtractionError(
        `This scanned PDF has ${document.numPages} pages. OCR is limited to ${MAX_PDF_PAGES_FOR_OCR} pages per upload.`,
        "TOO_MANY_PAGES"
      );
    }

    const worker = await createOCRWorker();
    try {
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1.65 });
        const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        const context = canvas.getContext("2d");
        await page.render({
          canvas: null,
          canvasContext: context as unknown as CanvasRenderingContext2D,
          viewport
        }).promise;
        const result = await worker.recognize(canvas.toBuffer("image/png"));
        pages.push(result.data.text.trim());
        page.cleanup();
      }
      const ocrText = pages.filter(Boolean).join("\n\n");
      if (!ocrText) throw new DocumentExtractionError("OCR could not recognize readable text in this PDF.", "OCR_FAILED");
      return { text: ocrText, usedOCR: true };
    } catch (error) {
      if (error instanceof DocumentExtractionError) throw error;
      console.error("Scanned PDF OCR failed", error);
      throw new DocumentExtractionError("This PDF appears to be scanned, but OCR could not read it. Try a clearer scan.", "OCR_FAILED");
    } finally {
      await worker.terminate();
    }
  } finally {
    await task.destroy();
  }
}

export async function extractDocumentText(
  fileName: string,
  mimeType: string,
  buffer: Buffer
): Promise<{ text: string; usedOCR: boolean }> {
  if (buffer.length === 0) throw new DocumentExtractionError("The uploaded file is empty.", "EMPTY_DOCUMENT");
  const extension = fileName.toLowerCase().split(".").pop() ?? "";

  if (extension === "txt" || mimeType === "text/plain") {
    const text = buffer.toString("utf8").replace(/^\uFEFF/, "").trim();
    if (!text) throw new DocumentExtractionError("No readable text was found in the uploaded file.", "EMPTY_DOCUMENT");
    return { text, usedOCR: false };
  }

  if (extension === "docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value.trim();
      if (!text) throw new DocumentExtractionError("No readable text was found in this DOCX file.", "EMPTY_DOCUMENT");
      return { text, usedOCR: false };
    } catch (error) {
      if (error instanceof DocumentExtractionError) throw error;
      throw new DocumentExtractionError("Could not read this DOCX file. Check that the document is valid and not encrypted.", "INVALID_DOCUMENT");
    }
  }

  if (extension === "pdf" || mimeType === "application/pdf") {
    if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new DocumentExtractionError("This file is not a valid PDF document.", "INVALID_DOCUMENT");
    }
    return extractPDF(buffer);
  }

  if (isImage(mimeType, fileName)) {
    try {
      const text = await recognizeImage(buffer);
      if (!text) throw new DocumentExtractionError("OCR could not recognize readable text in this image.", "OCR_FAILED");
      return { text, usedOCR: true };
    } catch (error) {
      if (error instanceof DocumentExtractionError) throw error;
      console.error("Image OCR failed", error);
      throw new DocumentExtractionError("Could not read text from this image. Try a clearer PNG, JPG, WEBP, or TIFF image.", "OCR_FAILED");
    }
  }

  throw new DocumentExtractionError("Supported formats are PDF, DOCX, TXT, PNG, JPG, WEBP, and TIFF.", "UNSUPPORTED_FILE");
}
