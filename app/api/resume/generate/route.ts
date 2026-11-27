import { NextResponse } from "next/server";
import { ResumeSchema } from "@/lib/resume";
import { tailorResumeWithAI } from "@/lib/resume-tailoring";

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "AI tailoring is unavailable until OPENAI_API_KEY is configured." }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const resume = ResumeSchema.safeParse(body?.resume);
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";
  if (!resume.success || jobDescription.length < 30) {
    return NextResponse.json({ error: "A valid resume and job description are required." }, { status: 400 });
  }

  try {
    const tailored = await tailorResumeWithAI(resume.data, jobDescription);
    return NextResponse.json({ resume: tailored });
  } catch (error) {
    console.error("Resume tailoring failed", error);
    return NextResponse.json({ error: "Could not tailor this resume right now. Please try again." }, { status: 502 });
  }
}
