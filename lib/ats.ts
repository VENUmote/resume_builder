import type { Resume } from "@/lib/resume";
import { resumeText } from "@/lib/resume";
import { hasEquivalentSkill } from "@/lib/skill-matching";

export type ATSCategory = {
  name: string;
  score: number;
  max: number;
  issue?: string;
};

export type ATSResult = {
  score: number;
  categories: ATSCategory[];
  issues: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  keywordFrequency: { keyword: string; count: number }[];
};

export function keywordMatches(keyword: string, text: string): boolean {
  return hasEquivalentSkill(keyword, text);
}

export function analyzeATS(
  resume: Resume,
  jobDescription: string,
  options: { templateColumns?: number; pageSize?: "A4" | "Letter" } = {}
): ATSResult {
  const text = resumeText(resume);
  const terms = Array.from(new Set(
    jobDescription.match(/\b[A-Za-z][A-Za-z0-9+#.-]{1,}(?:\s+[A-Za-z][A-Za-z0-9+#.-]{1,}){0,2}\b/g) ?? []
  )).filter((term) => !/^(the|and|with|for|you|our|are|will|this|that|from|have|your|work|team|years?)$/i.test(term));
  const keywordFrequency = terms.map((keyword) => ({
    keyword,
    count: (jobDescription.match(new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")) ?? []).length
  })).sort((a, b) => b.count - a.count).slice(0, 30);
  const relevantKeywords = keywordFrequency.filter((entry) => entry.count >= 1);
  const matchedKeywords = relevantKeywords.filter(({ keyword }) => keywordMatches(keyword, text)).map(({ keyword }) => keyword);
  const missingKeywords = relevantKeywords.filter(({ keyword }) => !keywordMatches(keyword, text)).map(({ keyword }) => keyword);
  const keywordScore = relevantKeywords.length ? Math.round((matchedKeywords.length / relevantKeywords.length) * 40) : 0;
  const issues: string[] = [];

  const columns = options.templateColumns ?? 1;
  const formattingScore = columns === 1 ? 20 : 0;
  if (columns !== 1) issues.push("Use a single-column layout; multi-column designs can confuse ATS parsing.");

  const sectionCount = [
    Boolean(resume.summary.trim()),
    resume.experience.length > 0,
    resume.education.length > 0,
    Object.values(resume.skills).some((items) => items.length > 0)
  ].filter(Boolean).length;
  const sectionScore = Math.round((sectionCount / 4) * 10);
  if (sectionCount < 4) issues.push("Add standard Summary, Experience, Education, and Skills sections.");

  const contactScore = Math.round((
    Number(Boolean(resume.personal.email.trim())) +
    Number(Boolean(resume.personal.phone.trim())) +
    Number(Boolean(resume.personal.linkedin.trim()))
  ) / 3 * 10);
  if (!resume.personal.email.trim()) issues.push("Add an email address to your contact information.");
  if (!resume.personal.phone.trim() || !resume.personal.linkedin.trim()) {
    issues.push("Add a phone number and LinkedIn profile for a complete contact section.");
  }

  const bullets = resume.experience.flatMap((item) => item.bullets).filter(Boolean);
  const overlyLong = bullets.filter((bullet) => bullet.trim().split(/\s+/).length > 35).length;
  const passive = bullets.filter((bullet) => /\b(was|were|been|being)\s+\w+(ed|en)\b/i.test(bullet)).length;
  const readabilityScore = Math.max(0, 10 - Math.min(5, overlyLong * 2) - Math.min(4, passive * 2));
  if (overlyLong) issues.push("Shorten long experience bullets to improve readability.");
  if (passive) issues.push("Rewrite passive-voice bullets with strong action verbs.");

  const years = Number(jobDescription.match(/\b(\d+)\+?\s+years?\b/i)?.[1] ?? 0);
  const experienceYears = Number(resume.experience
    .map((item) => item.startDate.match(/\b(19|20)\d{2}\b/)?.[0])
    .filter(Boolean)
    .sort()[0]);
  const inferredYears = experienceYears ? new Date().getFullYear() - experienceYears : 0;
  const expectedPages = Math.max(years, inferredYears) >= 5 ? 2 : 1;
  const estimatedWords = text.trim().split(/\s+/).filter(Boolean).length;
  const estimatedPages = Math.max(1, Math.ceil(estimatedWords / 500));
  const lengthScore = estimatedPages <= expectedPages ? 10 : 5;
  if (estimatedPages > expectedPages) issues.push(`Aim for ${expectedPages} page${expectedPages > 1 ? "s" : ""} based on the experience level.`);

  const categories: ATSCategory[] = [
    { name: "Keyword match", score: keywordScore, max: 40 },
    { name: "ATS formatting", score: formattingScore, max: 20 },
    { name: "Section headers", score: sectionScore, max: 10 },
    { name: "Contact details", score: contactScore, max: 10 },
    { name: "Readability", score: readabilityScore, max: 10 },
    { name: "Resume length", score: lengthScore, max: 10 }
  ];
  return {
    score: Math.max(0, Math.min(100, Math.round(categories.reduce((sum, item) => sum + item.score, 0)))),
    categories, issues, matchedKeywords, missingKeywords, keywordFrequency
  };
}
