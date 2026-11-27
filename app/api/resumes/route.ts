import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { analyzeATS } from "@/lib/ats";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResumeSchema } from "@/lib/resume";
import { getResumeTemplate } from "@/lib/resume-templates";

async function authenticatedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  return prisma.user.findUnique({ where: { email: session.user.email } });
}

export async function GET(request: Request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to access saved resumes." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    const resume = await prisma.resume.findFirst({ where: { id, userId: user.id } });
    if (!resume) return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    return NextResponse.json({ ...resume, data: ResumeSchema.parse(resume.data) });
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
  const values = {
    title,
    template,
    jobDescription: jobDescription || null,
    data: { ...parsed.data, atsScore: ats.score, matchedKeywords: ats.matchedKeywords, missingKeywords: ats.missingKeywords } as Prisma.InputJsonValue,
    atsScore: ats.score
  };
  const resume = existing
    ? await prisma.resume.update({ where: { id: existing.id }, data: values })
    : await prisma.resume.create({ data: { ...values, userId: user.id } });
  if (jobDescription) {
    const previous = await prisma.jobDescription.findFirst({ where: { userId: user.id, content: jobDescription } });
    if (!previous) await prisma.jobDescription.create({
      data: { title: title.replace(/\s+Resume$/, ""), content: jobDescription, userId: user.id }
    });
  }
  return NextResponse.json({ id: resume.id, title: resume.title, atsScore: resume.atsScore, template: resume.template });
}
