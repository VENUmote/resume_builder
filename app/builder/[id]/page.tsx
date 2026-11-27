import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import ResumeBuilder from "@/components/ResumeBuilder";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResumeSchema } from "@/lib/resume";

export const dynamic = "force-dynamic";

export default async function SavedResumePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect(`/signin?callbackUrl=/builder/${encodeURIComponent(id)}`);
  const resume = await prisma.resume.findFirst({
    where: { id, user: { email: session.user.email } }
  });
  if (!resume) notFound();
  return <ResumeBuilder
    initialResume={ResumeSchema.parse(resume.data)}
    initialJobDescription={resume.jobDescription ?? ""}
    resumeId={resume.id}
    initialTemplate={resume.template}
    initialVariantGroupId={resume.variantGroupId ?? undefined}
  />;
}
