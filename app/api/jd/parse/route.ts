import { NextResponse } from "next/server";
import { DocumentExtractionError, extractDocumentText } from "@/lib/resume-import/document-parser";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TEXT_LENGTH = 100_000;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload a job-description document using a multipart form request." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF, DOCX, TXT, or image job description." }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: "The uploaded file is empty." }, { status: 400 });
  if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "Job-description files must be smaller than 10 MB." }, { status: 413 });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const extracted = await extractDocumentText(file.name, file.type, buffer);
    if (extracted.text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json({ error: "The extracted job description is longer than the 100,000 character limit." }, { status: 413 });
    }

    return NextResponse.json({ text: extracted.text, usedOCR: extracted.usedOCR, fileName: file.name });
  } catch (error) {
    if (error instanceof DocumentExtractionError) {
      const status = error.code === "UNSUPPORTED_FILE" ? 415 : error.code === "TOO_MANY_PAGES" ? 413 : 422;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    console.error("Job-description document extraction failed", error);
    return NextResponse.json({ error: "Could not read this job description. Try a different PDF, DOCX, TXT, or image file." }, { status: 422 });
  }
}
