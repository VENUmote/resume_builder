import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { analyzeATS } from "@/lib/ats";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResumeSchema } from "@/lib/resume";
import { getResumeTemplate, isResumeTemplateId } from "@/lib/resume-templates";

async function authenticatedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  return prisma.user.findUnique({ where: { email: session.user.email } });
}

export async function GET(request: Request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to access saved resumes." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  const groupId = new URL(request.url).searchParams.get("groupId");
  if (id) {
    const resume = await prisma.resume.findFirst({ where: { id, userId: user.id } });
    if (!resume) return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    return NextResponse.json({ ...resume, data: ResumeSchema.parse(resume.data) });
  }
  if (groupId) {
    const variants = await prisma.resume.findMany({
      where: { userId: user.id, variantGroupId: groupId },
      orderBy: { variantNumber: "asc" }
    });
    return NextResponse.json({
      variants: variants.map((resume) => ({ ...resume, data: ResumeSchema.parse(resume.data) }))
    });
  }
  const [resumes, jobDescriptions] = await Promise.all([
    prisma.resume.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    prisma.jobDescription.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 })
  ]);
  return NextResponse.json({ resumes, jobDescriptions });
}

export async function POST(request: Request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to save resumes to your account." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = ResumeSchema.safeParse(body?.resume);
  if (!parsed.success) return NextResponse.json({ error: "Resume data is invalid." }, { status: 400 });
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";
  const ats = analyzeATS(parsed.data, jobDescription);
  const title = typeof body?.title === "string" && body.title.trim()
    ? body.title.trim()
    : `${parsed.data.personal.name || "Untitled"} Resume`;
  const template = getResumeTemplate(typeof body?.template === "string" ? body.template : undefined).id;
  const id = typeof body?.id === "string" ? body.id : "";
  const existing = id ? await prisma.resume.findFirst({ where: { id, userId: user.id } }) : null;
  const titleForJob = title.replace(/\s+Resume$/, "");
  const jobRecord = jobDescription
    ? await prisma.jobDescription.findFirst({ where: { userId: user.id, content: jobDescription } })
      ?? await prisma.jobDescription.create({ data: { title: titleForJob, content: jobDescription, userId: user.id } })
    : null;
  const values = {
    title,
    template,
    jobDescription: jobDescription || null,
    jobDescriptionRecordId: jobRecord?.id ?? null,
    data: { ...parsed.data, atsScore: ats.score, matchedKeywords: ats.matchedKeywords, missingKeywords: ats.missingKeywords } as Prisma.InputJsonValue,
    atsScore: ats.score,
    atsAnalysis: JSON.parse(JSON.stringify(ats))
  };
  const resume = existing
    ? await prisma.resume.update({ where: { id: existing.id }, data: values })
    : await prisma.resume.create({ data: { ...values, userId: user.id } });
  return NextResponse.json({ id: resume.id, title: resume.title, atsScore: resume.atsScore, template: resume.template });
}

export async function PUT(request: Request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to save resume versions to your account." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsedResume = ResumeSchema.safeParse(body?.resume);
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";
  const variants = body?.variants;
  if (!parsedResume.success || jobDescription.length < 30 || !Array.isArray(variants) || variants.length < 3 || variants.length > 5) {
    return NextResponse.json({ error: "A valid resume, job description, and three to five template versions are required." }, { status: 400 });
  }
  if (jobDescription.length > 100_000) {
    return NextResponse.json({ error: "Job descriptions are limited to 100,000 characters." }, { status: 413 });
  }
  const variantEntries: { templateId: unknown; resume: ReturnType<typeof ResumeSchema.safeParse> }[] = variants.map(
    (variant: { templateId?: unknown; resume?: unknown }) => ({
      templateId: variant?.templateId,
      resume: ResumeSchema.safeParse(variant?.resume ?? parsedResume.data)
    })
  );
  if (variantEntries.some((variant) => !variant.resume.success)) {
    return NextResponse.json({ error: "Each version must contain valid resume content." }, { status: 400 });
  }
  const templateIds: unknown[] = variantEntries.map((variant) => variant.templateId);
  const validTemplateIds = templateIds.filter(isResumeTemplateId);
  if (validTemplateIds.length !== templateIds.length || new Set(validTemplateIds).size !== validTemplateIds.length) {
    return NextResponse.json({ error: "Each version must use a distinct supported template." }, { status: 400 });
  }
  if (validTemplateIds.some((templateId) => getResumeTemplate(templateId).atsCompatibility !== "ATS-Friendly")) {
    return NextResponse.json({ error: "Only ATS-friendly templates can be saved as generated variants." }, { status: 400 });
  }

  const groupId = randomUUID();
  const jobTitle = typeof body?.jobTitle === "string" ? body.jobTitle.trim().slice(0, 160) : "";
  const company = typeof body?.company === "string" ? body.company.trim().slice(0, 160) : "";
  const location = typeof body?.location === "string" ? body.location.trim().slice(0, 160) : "";

  try {
    const savedVariants = await prisma.$transaction(async (transaction) => {
      const existingJobDescription = await transaction.jobDescription.findFirst({
        where: { userId: user.id, content: jobDescription }
      });
      const jobDescriptionRecord = existingJobDescription ?? await transaction.jobDescription.create({
          data: {
            title: jobTitle || null,
            company: company || null,
            location: location || null,
            content: jobDescription,
            userId: user.id
          }
        });
      const saved = [];
      for (const [index, templateId] of validTemplateIds.entries()) {
        const variantResumeResult = variantEntries[index].resume;
        if (!variantResumeResult.success) throw new Error("Resume version validation changed unexpectedly.");
        const variantResume = variantResumeResult.data;
        const analysis = analyzeATS(variantResume, jobDescription);
        const template = getResumeTemplate(templateId);
        const title = `${jobTitle && jobTitle.toLowerCase() !== template.name.toLowerCase() ? `${jobTitle} — ` : ""}${template.name}`.slice(0, 160);
        const resume = await transaction.resume.create({
          data: {
            title,
            template: template.id,
            jobDescription,
            jobDescriptionRecordId: jobDescriptionRecord.id,
            data: {
              ...variantResume,
              atsScore: analysis.score,
              matchedKeywords: analysis.matchedKeywords,
              missingKeywords: analysis.missingKeywords
            } as Prisma.InputJsonValue,
            atsScore: analysis.score,
            atsAnalysis: JSON.parse(JSON.stringify(analysis)),
            variantGroupId: groupId,
            variantNumber: index + 1,
            userId: user.id
          }
        });
        saved.push({ id: resume.id, title: resume.title, template: resume.template, atsScore: resume.atsScore, variantNumber: index + 1 });
      }
      return saved;
    });
    return NextResponse.json({ groupId, variants: savedVariants }, { status: 201 });
  } catch (error) {
    console.error("Saving resume variants failed", error);
    return NextResponse.json({ error: "Could not save all resume versions. Please try again." }, { status: 500 });
  }
}
