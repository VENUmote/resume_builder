import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function authenticatedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  return prisma.user.findUnique({ where: { email: session.user.email } });
}

export async function GET() {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to access saved job descriptions." }, { status: 401 });

  const jobDescriptions = await prisma.jobDescription.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 25
  });
  return NextResponse.json({ jobDescriptions });
}

export async function POST(request: Request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to save job descriptions to your account." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (content.length < 30) return NextResponse.json({ error: "A job description must contain at least 30 characters." }, { status: 400 });
  if (content.length > 100_000) return NextResponse.json({ error: "Job descriptions are limited to 100,000 characters." }, { status: 413 });

  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : "";
  const company = typeof body?.company === "string" ? body.company.trim().slice(0, 160) : "";
  const location = typeof body?.location === "string" ? body.location.trim().slice(0, 160) : "";
  const experience = typeof body?.experience === "string" ? body.experience.trim().slice(0, 160) : "";
  const jobDescription = await prisma.jobDescription.create({
    data: {
      title: title || null,
      company: company || null,
      location: location || null,
      experience: experience || null,
      content,
      userId: user.id
    }
  });

  return NextResponse.json({ id: jobDescription.id, title: jobDescription.title, company: jobDescription.company }, { status: 201 });
}
