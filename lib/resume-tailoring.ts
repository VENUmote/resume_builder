import OpenAI from "openai";
import { ResumeSchema, type Resume } from "@/lib/resume";
import { extractJDRequirements } from "@/lib/jd-requirements";
import { addVerifiedRequirements, hasEquivalentSkill } from "@/lib/skill-matching";

const importanceScore = { critical: 4, high: 3, medium: 2, low: 1 } as const;

export function tailorResumeWithRules(resume: Resume, jobDescription: string): Resume {
  const requirements = extractJDRequirements(jobDescription)
    .filter((requirement) => requirement.requirementKind === "skill")
    .sort((a, b) => importanceScore[b.importance] - importanceScore[a.importance] || b.count - a.count);
  const verifiedResume = addVerifiedRequirements(resume, requirements);

  const relevanceScore = (text: string) => requirements.reduce((score, requirement) =>
    hasEquivalentSkill(requirement.keyword, text)
      ? score + importanceScore[requirement.importance] * requirement.count
      : score, 0);
  const prioritizeSkills = (items: string[]) => items
    .map((item, index) => ({ item, index, score: relevanceScore(item) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ item }) => item);
  const skills: Resume["skills"] = {
    ...verifiedResume.skills,
    technical: prioritizeSkills(verifiedResume.skills.technical),
    soft: prioritizeSkills(verifiedResume.skills.soft),
    tools: prioritizeSkills(verifiedResume.skills.tools),
    programmingLanguages: prioritizeSkills(verifiedResume.skills.programmingLanguages),
    frameworks: prioritizeSkills(verifiedResume.skills.frameworks),
    libraries: prioritizeSkills(verifiedResume.skills.libraries),
    databases: prioritizeSkills(verifiedResume.skills.databases),
    cloud: prioritizeSkills(verifiedResume.skills.cloud),
    testingTools: prioritizeSkills(verifiedResume.skills.testingTools),
    platforms: prioritizeSkills(verifiedResume.skills.platforms),
    domain: prioritizeSkills(verifiedResume.skills.domain)
  };
  const projects = verifiedResume.projects
    .map((project, index) => ({
      project,
      index,
      score: relevanceScore([
        project.name, project.tech, project.description,
        ...project.responsibilities, ...project.achievements
      ].join(" "))
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ project }) => project);

  return ResumeSchema.parse({ ...verifiedResume, skills, projects });
}

export async function tailorResumeWithAI(resume: Resume, jobDescription: string): Promise<Resume> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "Tailor the supplied resume while preserving factual accuracy. Never invent employers, credentials, dates, skills, achievements, responsibilities, or metrics. Use only facts supported by the supplied resume; a skill mentioned only in the job description is not candidate evidence and must not be added. You may reorder and rephrase existing facts, and write a concise targeted summary grounded in those facts. Preserve all supported sections and fields. Return JSON matching the supplied resume object's shape. Set atsScore to 0; the application calculates the score."
      },
      {
        role: "user",
        content: `Job description:\n${jobDescription}\n\nCandidate resume JSON:\n${JSON.stringify(resume)}`
      }
    ]
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("The AI provider returned an empty response.");
  const tailored = ResumeSchema.safeParse(JSON.parse(content));
  if (!tailored.success) throw new Error("The AI provider returned resume data in an unexpected format.");
  return tailored.data;
}
