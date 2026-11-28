import { NextResponse } from "next/server";
import { ResumeSchema } from "@/lib/resume";
import { tailorResumeWithAI, tailorResumeWithRules } from "@/lib/resume-tailoring";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const resume = ResumeSchema.safeParse(body?.resume);
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";
  if (!resume.success || jobDescription.length < 30) {
    return NextResponse.json({ error: "A valid resume and job description are required." }, { status: 400 });
  }

  try {
    let tailored = resume.data;
    let optimizationSource: "ai" | "rules" = "rules";
    let optimizationWarning = "AI tailoring is not configured. Existing verified JD skills and relevant projects were prioritized; unsupported skills and claims were not added.";
    if (process.env.OPENAI_API_KEY) {
      try {
        tailored = await tailorResumeWithAI(resume.data, jobDescription);
        optimizationSource = "ai";
        optimizationWarning = "";
      } catch (error) {
        console.error("AI resume tailoring failed; using factual rule-based optimization", error);
        tailored = tailorResumeWithRules(resume.data, jobDescription);
        optimizationWarning = "AI tailoring could not complete. Built-in optimization prioritized only resume-evidenced skills and relevant projects; unsupported claims were not added.";
      }
    } else {
      tailored = tailorResumeWithRules(resume.data, jobDescription);
    }
    return NextResponse.json({ resume: tailored, optimizationSource, optimizationWarning });
  } catch (error) {
    console.error("Resume tailoring failed", error);
    return NextResponse.json({ error: "Could not tailor this resume right now. Please try again." }, { status: 502 });
  }
}
