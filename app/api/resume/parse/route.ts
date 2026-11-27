import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractResumeWithAI } from "@/lib/resume-import/ai-extractor";
import { DocumentExtractionError, extractDocumentText } from "@/lib/resume-import/document-parser";
import { extractResumeFromText } from "@/lib/resume-import/extractor";
import { MasterProfileSchema } from "@/lib/resume";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload a resume file using a multipart form request." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF, DOCX, TXT, or image resume." }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Resume files must be smaller than 10 MB." }, { status: 413 });
  if (file.size === 0) return NextResponse.json({ error: "The uploaded file is empty." }, { status: 400 });

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "Could not read the uploaded file. Please try selecting it again." }, { status: 422 });
  }
  let extracted: Awaited<ReturnType<typeof extractDocumentText>>;
  try {
    extracted = await extractDocumentText(file.name, file.type, buffer);
  } catch (error) {
    if (error instanceof DocumentExtractionError) {
      const status = error.code === "UNSUPPORTED_FILE" ? 415 : error.code === "TOO_MANY_PAGES" ? 413 : 422;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    console.error("Resume document extraction failed", error);
    return NextResponse.json({ error: "Could not read this resume. Try another PDF, DOCX, TXT, or image file." }, { status: 422 });
  }
  if (!extracted.text.trim()) {
    return NextResponse.json({ error: "No readable text was extracted. Try a clearer scan or a text-based document." }, { status: 422 });
  }

  let deterministic: ReturnType<typeof extractResumeFromText>;
  try {
    deterministic = extractResumeFromText(extracted.text);
  } catch (error) {
    console.error("Structured resume extraction failed", error);
    return NextResponse.json({ error: "The document text was read, but its resume profile could not be validated. The source file has not been changed." }, { status: 422 });
  }
  let resume = deterministic.resume;
  const warnings = [...deterministic.warnings];
  let usedAI = false;
  try {
    const aiResult = await extractResumeWithAI(extracted.text, deterministic.resume);
    if (aiResult) {
      resume = aiResult.resume;
      if (aiResult.warning) warnings.push(aiResult.warning);
      usedAI = true;
    } else if (process.env.OPENAI_API_KEY && extracted.text.length > 30_000) {
      warnings.push("The document is large; deterministic extraction was used to keep the request within safe processing limits.");
    }
  } catch (error) {
    console.error("AI resume extraction failed; using deterministic extraction", error);
    warnings.push("AI-assisted extraction could not complete. The deterministic extraction is shown for review.");
  }

  const profile = MasterProfileSchema.parse({
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    fileSize: file.size,
    sha256: createHash("sha256").update(buffer).digest("hex"),
    originalText: extracted.text,
    originalResume: resume,
    confirmedResume: resume,
    extractionConfidence: deterministic.extractionConfidence,
    warnings,
    confirmedAt: null,
    version: 1,
    importedAt: new Date().toISOString()
  });

  let persisted = false;
  let profileId: string | null = null;
  let persistenceWarning: string | undefined;
  let userEmail: string | null = null;
  try {
    const session = await getServerSession(authOptions);
    userEmail = session?.user?.email ?? null;
  } catch (error) {
    console.error("Could not check the user session for Master Profile storage", error);
    persistenceWarning = "Resume extraction succeeded, but account storage could not be checked. Sign in and retry to preserve the original file.";
  }
  if (userEmail) {
    try {
      const user = await prisma.user.findUnique({ where: { email: userEmail } });
      if (user) {
        const sourceFile = new Uint8Array(new ArrayBuffer(buffer.byteLength));
        sourceFile.set(buffer);
        const saved = await prisma.masterProfile.create({
          data: {
            userId: user.id,
            fileName: file.name,
            mimeType: profile.mimeType,
            sourceFile,
            rawText: extracted.text,
            originalData: profile.originalResume as Prisma.InputJsonValue,
            confirmedData: profile.confirmedResume as Prisma.InputJsonValue,
            extractionConfidence: profile.extractionConfidence,
            warnings
          }
        });
        await prisma.masterProfileVersion.create({
          data: { profileId: saved.id, version: 1, confirmedData: profile.confirmedResume as Prisma.InputJsonValue }
        });
        profileId = saved.id;
        persisted = true;
      }
    } catch (error) {
      console.error("Could not save uploaded Master Profile", error);
      persistenceWarning = "The resume was extracted, but could not be saved to your account. Confirm that your database is configured and try saving again.";
    }
  }

  return NextResponse.json({
    profile,
    profileId,
    resume,
    parsing: { usedOCR: extracted.usedOCR, usedAI, sectionHeadings: deterministic.sectionHeadings },
    persisted,
    persistenceWarning
  });
}
