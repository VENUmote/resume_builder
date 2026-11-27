import { resumeText, type Resume } from "@/lib/resume";
import { resumeSkillCategoryForJD, type JDRequirementCategory } from "@/lib/jd-requirements";

export type SkillMatchStatus = "verified_match" | "partial_match" | "needs_confirmation" | "related_skill" | "missing";

export type SkillMatch = {
  keyword: string;
  count: number;
  status: SkillMatchStatus;
  evidence?: string;
};

export type ConfirmedRequirement = {
  keyword: string;
  details: string;
  category: keyof Resume["skills"];
  projectIndex?: number;
};

const equivalentSkillGroups = [
  ["react", "react.js", "reactjs"],
  ["javascript", "js"],
  ["typescript", "ts"],
  ["node", "node.js", "nodejs"],
  ["rest api", "rest apis", "restful api", "restful apis"],
  ["object oriented programming", "object-oriented programming", "oop"],
  ["postgresql", "postgres"],
  [".net", "dotnet"]
];

const relatedSkillGroups = [
  ["react native", "react"],
  ["aws", "azure", "gcp", "google cloud"],
  ["mysql", "postgresql"],
  ["jest", "vitest"],
  ["machine learning", "deep learning"],
  ["spring boot", "spring mvc", "django", "flask", "fastapi"],
  ["react", "angular", "vue", "svelte"]
];

function normalize(value: string) {
  return value.toLowerCase()
    .replace(/\.js\b/g, "js")
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function equivalentsFor(value: string) {
  const normalized = normalize(value);
  return equivalentSkillGroups.find((group) => group.some((variant) => normalize(variant) === normalized)) ?? [value];
}

function containsPhrase(text: string, phrase: string) {
  const normalizedText = ` ${normalize(text)} `;
  const normalizedPhrase = normalize(phrase);
  return Boolean(normalizedPhrase) && normalizedText.includes(` ${normalizedPhrase} `);
}

export function hasEquivalentSkill(keyword: string, text: string) {
  return equivalentsFor(keyword).some((variant) => containsPhrase(text, variant));
}

export function applyConfirmedRequirement(
  resume: Resume,
  keyword: string,
  details: string,
  category: keyof Resume["skills"],
  projectIndex?: number
): Resume {
  const confirmedKeyword = keyword.trim();
  const confirmedDetails = details.trim();
  if (!confirmedKeyword || !confirmedDetails) {
    throw new Error("A requirement and supporting experience are required before adding it.");
  }

  const alreadyListed = Object.values(resume.skills).flat()
    .some((skill) => hasEquivalentSkill(confirmedKeyword, skill) || hasEquivalentSkill(skill, confirmedKeyword));
  const evidence = `${confirmedKeyword}: ${confirmedDetails}`;
  const alreadyRecorded = resume.additionalInformation.some((item) => item.toLowerCase() === evidence.toLowerCase());
  const project = projectIndex !== undefined ? resume.projects[projectIndex] : undefined;
  const projects = project
    ? resume.projects.map((item, index) => {
      if (index !== projectIndex) return item;
      const technologies = item.tech.split(",").map((technology) => technology.trim()).filter(Boolean);
      if (!technologies.some((technology) => hasEquivalentSkill(confirmedKeyword, technology))) {
        technologies.push(confirmedKeyword);
      }
      const description = item.description.toLowerCase().includes(confirmedDetails.toLowerCase())
        ? item.description
        : [item.description.trim(), confirmedDetails].filter(Boolean).join(" ");
      return { ...item, tech: technologies.join(", "), description };
    })
    : resume.projects;

  return {
    ...resume,
    skills: {
      ...resume.skills,
      [category]: alreadyListed ? resume.skills[category] : [...resume.skills[category], confirmedKeyword]
    },
    projects,
    additionalInformation: project || alreadyRecorded
      ? resume.additionalInformation
      : [...resume.additionalInformation, evidence]
  };
}

export function applyConfirmedRequirements(resume: Resume, requirements: ConfirmedRequirement[]): Resume {
  return requirements.reduce(
    (current, requirement) => applyConfirmedRequirement(
      current, requirement.keyword, requirement.details, requirement.category, requirement.projectIndex
    ),
    resume
  );
}

export function addVerifiedRequirements(
  resume: Resume,
  requirements: Array<{ keyword: string; category: JDRequirementCategory }>
): Resume {
  const verifiedText = resumeText(resume);
  return requirements.reduce((current, requirement) => {
    if (!hasEquivalentSkill(requirement.keyword, verifiedText)) return current;

    const alreadyListed = Object.values(current.skills).flat()
      .some((skill) => hasEquivalentSkill(requirement.keyword, skill) || hasEquivalentSkill(skill, requirement.keyword));
    if (alreadyListed) return current;

    const category = resumeSkillCategoryForJD(requirement.category);
    return {
      ...current,
      skills: {
        ...current.skills,
        [category]: [...current.skills[category], requirement.keyword]
      }
    };
  }, resume);
}

function hasPartialSkill(keyword: string, text: string) {
  const requiredTokens = normalize(keyword).split(" ").filter(Boolean);
  if (requiredTokens.length < 2) return false;
  const candidateTokens = new Set(normalize(text).split(" "));
  const overlap = requiredTokens.filter((token) => candidateTokens.has(token)).length;
  return overlap > 0 && overlap / requiredTokens.length >= 0.5;
}

function hasRelatedSkill(keyword: string, text: string) {
  const normalized = normalize(keyword);
  const relatedGroup = relatedSkillGroups.find((group) => group.some((variant) => normalize(variant) === normalized));
  return Boolean(relatedGroup?.some((variant) => normalize(variant) !== normalized && hasEquivalentSkill(variant, text)));
}

function resumeEvidenceSources(resume: Resume): Array<[string, string]> {
  return [
    ["Skills", Object.values(resume.skills).flat().join(". ")],
    ["Experience", resume.experience.flatMap((item) => [item.role, item.company, ...item.bullets, ...item.responsibilities, ...item.achievements, ...item.technologies]).join(". ")],
    ["Internships", resume.internships.flatMap((item) => [item.position, item.organization, ...item.responsibilities, ...item.technologies, ...item.outcomes]).join(". ")],
    ["Projects", resume.projects.flatMap((item) => [item.name, item.tech, item.description, ...item.responsibilities, ...item.achievements]).join(". ")],
    ["Education", resume.education.flatMap((item) => [item.degree, item.field, ...item.coursework, ...item.academicAchievements]).join(". ")],
    ["Certifications", resume.certifications.map((item) => [item.name, item.issuer].join(" ")).join(". ")],
    ["Summary and additional sections", [resume.summary, ...resume.additionalInformation, ...resume.customSections.flatMap((section) => [section.heading, ...section.content])].join(". ")]
  ];
}

function evidenceFor(keyword: string, resume: Resume, predicate: (keyword: string, line: string) => boolean = hasEquivalentSkill) {
  for (const [section, content] of resumeEvidenceSources(resume)) {
    const matchedLine = content.split(/\n|(?<=[.!?])\s+/).find((line) => predicate(keyword, line));
    if (matchedLine) return `${section}: ${matchedLine.trim().slice(0, 180)}`;
  }
  return undefined;
}

function relatedEvidenceFor(keyword: string, resume: Resume) {
  const normalized = normalize(keyword);
  const relatedGroup = relatedSkillGroups.find((group) => group.some((variant) => normalize(variant) === normalized));
  const relatedSkill = relatedGroup?.find((variant) =>
    normalize(variant) !== normalized && hasEquivalentSkill(variant, resumeText(resume))
  );
  const evidence = relatedSkill ? evidenceFor(relatedSkill, resume) : undefined;
  return evidence ? `Related skill evidence — ${evidence}` : "A related technology exists in the resume, but it is not an equivalent match.";
}

export function analyzeSkillMatches(
  requirements: Array<{ keyword: string; count: number }>,
  verifiedResume: Resume,
  unconfirmedResume?: Resume
): SkillMatch[] {
  const verifiedText = resumeText(verifiedResume);
  const unconfirmedText = unconfirmedResume ? resumeText(unconfirmedResume) : "";

  return requirements.map(({ keyword, count }) => {
    if (hasEquivalentSkill(keyword, verifiedText)) {
      return { keyword, count, status: "verified_match", evidence: evidenceFor(keyword, verifiedResume) };
    }
    if (unconfirmedResume && hasEquivalentSkill(keyword, unconfirmedText)) {
      return { keyword, count, status: "needs_confirmation", evidence: "Mentioned in the imported resume; confirm the profile before using it." };
    }
    if (hasPartialSkill(keyword, verifiedText)) {
      return { keyword, count, status: "partial_match", evidence: evidenceFor(keyword, verifiedResume, hasPartialSkill) };
    }
    if (unconfirmedResume && hasPartialSkill(keyword, unconfirmedText)) {
      return { keyword, count, status: "needs_confirmation", evidence: "Mentioned in the imported resume; confirm the profile before using it." };
    }
    if (hasRelatedSkill(keyword, verifiedText)) {
      return {
        keyword,
        count,
        status: "related_skill",
        evidence: relatedEvidenceFor(keyword, verifiedResume)
      };
    }
    return { keyword, count, status: "missing" };
  });
}
