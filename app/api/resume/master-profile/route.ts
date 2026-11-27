import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResumeSchema } from "@/lib/resume";

async function getOwner() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  return prisma.user.findUnique({ where: { email: session.user.email } });
}

export async function GET() {
  const owner = await getOwner();
  if (!owner) return NextResponse.json({ error: "Sign in to access your Master Profile." }, { status: 401 });
  const profiles = await prisma.masterProfile.findMany({
    where: { userId: owner.id },
    select: {
      id: true, fileName: true, mimeType: true, rawText: true,
      originalData: true, confirmedData: true, extractionConfidence: true,
      warnings: true, version: true, createdAt: true, updatedAt: true
    },
    orderBy: { updatedAt: "desc" }
  });
  return NextResponse.json({ profiles });
}

export async function PUT(request: Request) {
  const owner = await getOwner();
  if (!owner) return NextResponse.json({ error: "Sign in to save Master Profile corrections." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.profileId !== "string" || !body.profileId) {
    return NextResponse.json({ error: "A Master Profile ID is required." }, { status: 400 });
  }
  const parsed = ResumeSchema.safeParse(body?.confirmedResume);
  if (!parsed.success) return NextResponse.json({ error: "The corrected resume data is invalid." }, { status: 400 });

  const profile = await prisma.masterProfile.findFirst({ where: { id: body.profileId, userId: owner.id } });
  if (!profile) return NextResponse.json({ error: "Master Profile not found." }, { status: 404 });
  const nextVersion = profile.version + 1;
  const confirmedData = parsed.data as Prisma.InputJsonValue;
  const saved = await prisma.$transaction(async (transaction) => {
    const updated = await transaction.masterProfile.update({
      where: { id: profile.id },
      data: { confirmedData, version: nextVersion }
    });
    await transaction.masterProfileVersion.create({
      data: { profileId: profile.id, version: nextVersion, confirmedData }
    });
    return updated;
  });
  return NextResponse.json({ profileId: saved.id, version: saved.version, confirmedResume: parsed.data });
}
