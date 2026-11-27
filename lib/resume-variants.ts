import { analyzeATS, type ATSResult } from "@/lib/ats";
import type { Resume } from "@/lib/resume";
import {
  getTemplateRecommendationReason,
  getTemplateRecommendationScore,
  resumeTemplates,
  type ResumeTemplate
} from "@/lib/resume-templates";

export type ResumeVariantPlan = {
  template: ResumeTemplate;
  recommendationReason: string;
  ats: ATSResult;
};

function experienceYears(resume: Resume) {
  const firstYear = resume.experience
    .map((item) => item.startDate.match(/\b(19|20)\d{2}\b/)?.[0])
    .filter((year): year is string => Boolean(year))
    .map(Number)
    .sort((a, b) => a - b)[0];
  return firstYear ? Math.max(0, new Date().getFullYear() - firstYear) : 0;
}

export function recommendResumeVariants(
  resume: Resume,
  jobTitle: string,
  jobDescription: string,
  count = 4
): ResumeTemplate[] {
  const variantCount = Math.max(3, Math.min(5, Math.floor(count)));
  const context = [
    jobTitle,
    jobDescription,
    ...Object.values(resume.skills).flat(),
    ...resume.experience.flatMap((item) => [item.role, item.company, ...item.technologies]),
    ...resume.projects.flatMap((item) => [item.name, item.tech])
  ].filter(Boolean).join(" ");
  const years = experienceYears(resume);
  const isEarlyCareer = resume.experience.length === 0 || years < 2;
  const candidates = resumeTemplates
    .filter((template) => template.atsCompatibility === "ATS-Friendly")
    .map((template) => {
      const careerFit = isEarlyCareer
        ? /student|fresher|intern/i.test(`${template.name} ${template.careerLevel}`) ? 4 : 0
        : years >= 5 && /experienced|senior|executive|lead/i.test(`${template.name} ${template.careerLevel}`) ? 4 : 0;
      return {
        template,
        score: getTemplateRecommendationScore(template, context) + careerFit
      };
    })
    .sort((a, b) => b.score - a.score || a.template.releaseOrder - b.template.releaseOrder);

  const selected: ResumeTemplate[] = [];
  const layouts = new Set<string>();
  for (const { template } of candidates) {
    if (selected.length >= variantCount) break;
    if (layouts.has(template.layout)) continue;
    selected.push(template);
    layouts.add(template.layout);
  }
  for (const { template } of candidates) {
    if (selected.length >= variantCount) break;
    if (!selected.some((item) => item.id === template.id)) selected.push(template);
  }
  return selected;
}

export function analyzeResumeVariants(
  resume: Resume,
  jobDescription: string,
  templates: ResumeTemplate[]
): ResumeVariantPlan[] {
  return templates.map((template) => ({
    template,
    recommendationReason: getTemplateRecommendationReason(template, jobDescription),
    ats: analyzeATS(resume, jobDescription, { templateColumns: 1 })
  }));
}
