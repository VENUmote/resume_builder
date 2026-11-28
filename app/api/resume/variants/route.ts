import { NextResponse } from "next/server";
import { ResumeSchema } from "@/lib/resume";
import { analyzeResumeVariants, recommendResumeVariants } from "@/lib/resume-variants";
import { tailorResumeWithAI, tailorResumeWithRules } from "@/lib/resume-tailoring";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsedResume = ResumeSchema.safeParse(body?.resume);
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";
  const jobTitle = typeof body?.jobTitle === "string" ? body.jobTitle.trim().slice(0, 160) : "";
  const count = typeof body?.count === "number" ? body.count : 4;
  if (!parsedResume.success || jobDescription.length < 30) {
    return NextResponse.json({ error: "A valid resume and job description are required." }, { status: 400 });
  }
  if (jobDescription.length > 100_000 || JSON.stringify(parsedResume.data).length > 100_000) {
    return NextResponse.json({ error: "The resume or job description exceeds the generation size limit." }, { status: 413 });
  }
  if (!Number.isInteger(count) || count < 3 || count > 5) {
    return NextResponse.json({ error: "Generate between three and five resume versions." }, { status: 400 });
  }

  try {
    let tailoredResume = parsedResume.data;
    let optimizationSource: "ai" | "rules" = "rules";
    let optimizationWarning = "AI tailoring is not configured. Existing verified JD skills and relevant projects were prioritized; unsupported skills and claims were not added.";
    if (process.env.OPENAI_API_KEY) {
      try {
        tailoredResume = await tailorResumeWithAI(parsedResume.data, jobDescription);
        optimizationSource = "ai";
        optimizationWarning = "";
      } catch (error) {
        console.error("AI resume tailoring failed; using factual rule-based optimization", error);
        tailoredResume = tailorResumeWithRules(parsedResume.data, jobDescription);
        optimizationWarning = "AI tailoring could not complete. Built-in optimization prioritized only resume-evidenced skills and relevant projects; unsupported claims were not added.";
      }
    } else {
      tailoredResume = tailorResumeWithRules(parsedResume.data, jobDescription);
    }
    const templates = recommendResumeVariants(tailoredResume, jobTitle, jobDescription, count);
    const variants = analyzeResumeVariants(tailoredResume, jobDescription, templates);
    const ats = variants[0]?.ats;
    const resume = ats
      ? { ...tailoredResume, atsScore: ats.score, matchedKeywords: ats.matchedKeywords, missingKeywords: ats.missingKeywords }
      : tailoredResume;
    return NextResponse.json({
      resume,
      optimizationSource,
      optimizationWarning,
      variants: variants.map(({ template, recommendationReason, ats: analysis }) => ({
        templateId: template.id,
        name: template.name,
        category: template.category,
        careerLevel: template.careerLevel,
        compatibility: template.atsCompatibility,
        recommendationReason,
        ats: analysis
      }))
    });
  } catch (error) {
    console.error("Resume variant generation failed", error);
    return NextResponse.json({ error: "Could not generate tailored resume versions right now. Please try again." }, { status: 502 });
  }
}
