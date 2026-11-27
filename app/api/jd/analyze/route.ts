import { NextResponse } from "next/server";
import { enrichJDRequirementsWithAI, mergeJDRequirements } from "@/lib/jd-ai-analysis";
import { extractJDRequirements, isSkillRequirement } from "@/lib/jd-requirements";

export const runtime = "nodejs";
export const maxDuration = 60;

const stopWords = new Set("about above after also among and any are can company could each from have into more most must only other our over role should some such than that the their them then there these they this through under using very want will with within work years your".split(" "));
const MAX_DESCRIPTION_LENGTH = 100_000;
const MAX_AI_DESCRIPTION_LENGTH = 30_000;

function extractKeywords(text: string) {
  const counts = new Map<string, number>();
  const matches = text.match(/\b[A-Za-z][A-Za-z0-9+#.-]{1,}(?:\s+[A-Za-z][A-Za-z0-9+#.-]{1,}){0,2}\b/g) ?? [];
  for (const match of matches) {
    const phrase = match.trim().replace(/\s+/g, " ");
    const normalized = phrase.toLowerCase();
    if (phrase.length < 3 || phrase.length > 44 || normalized.split(/\s+/).every((word) => stopWords.has(word))) continue;
    counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
  }
  return [...counts].map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count).slice(0, 30);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  if (description.length < 30) {
    return NextResponse.json({ error: "Paste a job description with at least 30 characters." }, { status: 400 });
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return NextResponse.json({ error: "Job descriptions are limited to 100,000 characters." }, { status: 413 });
  }

  const field = (value: unknown, maximumLength = 160) =>
    typeof value === "string" ? value.trim().slice(0, maximumLength) : "";
  const inferredTitle = field(description.match(/(?:job title|position|role)\s*:\s*([^\n]+)/i)?.[1])
    || field(description.split(/\r?\n/).find((line: string) => line.trim().length > 3))
    || "Target role";
  const jobTitle = field(body?.jobTitle) || inferredTitle;
  const company = field(body?.company) || field(description.match(/(?:company|organization)\s*:\s*([^\n]+)/i)?.[1]);
  const location = field(body?.location) || field(description.match(/(?:job\s+)?location\s*:\s*([^\n]+)/i)?.[1]);
  const experience = field(body?.experience) || field(description.match(/\b(\d+\+?\s+years?(?:\s+of\s+experience)?)\b/i)?.[1]);
  const skills = extractKeywords(description);
  let requirements = extractJDRequirements(description);
  let analysisSource: "ai" | "rules" = "rules";
  let analysisWarning = "";

  if (!process.env.OPENAI_API_KEY) {
    analysisWarning = "AI analysis is not configured; requirements were extracted with the built-in analyzer.";
  } else if (description.length > MAX_AI_DESCRIPTION_LENGTH) {
    analysisWarning = "This description exceeds the AI analysis size limit; the built-in analyzer was used for the full text.";
  } else {
    try {
      const aiRequirements = await enrichJDRequirementsWithAI(description);
      if (aiRequirements) {
        requirements = mergeJDRequirements(requirements, aiRequirements);
        analysisSource = "ai";
      }
    } catch (error) {
      console.error("AI job-description analysis failed; using built-in extraction", error);
      analysisWarning = "AI analysis could not complete; the built-in analyzer was used for the full text.";
    }
  }

  return NextResponse.json({
    jobTitle, company, location, experience, skills,
    requirements,
    requiredSkills: requirements.filter((item) => isSkillRequirement(item) && item.requirementType === "mandatory").map((item) => item.keyword),
    preferredSkills: requirements.filter((item) => isSkillRequirement(item) && item.requirementType !== "mandatory").map((item) => item.keyword),
    education: requirements.filter((item) => item.requirementKind === "education").map((item) => item.keyword),
    certifications: requirements.filter((item) => item.requirementKind === "certification").map((item) => item.keyword),
    analysisSource,
    analysisWarning
  });
}
