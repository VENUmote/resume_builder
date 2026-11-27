import { emptyResume, ResumeSchema, type Resume } from "@/lib/resume";

const headingGroups: Record<string, string[]> = {
  summary: ["summary", "professional summary", "profile", "profile summary", "career objective", "objective", "career highlights"],
  experience: ["experience", "work experience", "professional experience", "employment history", "career history", "work history"],
  internships: ["internship", "internships", "internship experience"],
  education: ["education", "academic background", "educational qualifications", "academic qualifications"],
  skills: ["skills", "technical skills", "core skills", "technical expertise", "key skills"],
  projects: ["projects", "personal projects", "academic projects", "key projects"],
  certifications: ["certifications", "certificates", "licenses", "licenses and certifications"],
  achievements: ["achievements", "accomplishments", "key achievements"],
  awards: ["awards", "honors", "honours"],
  publications: ["publications", "papers"],
  languages: ["languages", "language proficiency"],
  volunteerExperience: ["volunteer experience", "volunteering", "community involvement"],
  leadership: ["leadership", "leadership experience", "activities", "extracurricular activities"],
  additionalInformation: ["additional information", "other information", "interests", "hobbies"]
};

const headingLookup = new Map(
  Object.entries(headingGroups).flatMap(([section, headings]) =>
    headings.map((heading) => [normalizeHeading(heading), section] as const)
  )
);

function normalizeHeading(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function canonicalHeading(line: string): string | undefined {
  const cleaned = line.trim().replace(/[:：]+$/, "");
  const mapped = headingLookup.get(normalizeHeading(cleaned));
  if (mapped) return mapped;
  if (cleaned.length <= 48 && /:$/.test(line.trim())) return "custom";
  return undefined;
}

function splitSections(text: string) {
  const sections: { name: string; heading: string; lines: string[] }[] = [];
  let current = { name: "header", heading: "", lines: [] as string[] };
  for (const rawLine of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      if (current.lines.length && current.lines[current.lines.length - 1] !== "") current.lines.push("");
      continue;
    }
    const section = canonicalHeading(line);
    if (section) {
      if (current.lines.length || current.name !== "header") sections.push(current);
      current = { name: section, heading: line.replace(/[:：]+$/, "").trim(), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.length || current.name !== "header") sections.push(current);
  return sections;
}

function values(section?: { lines: string[] }) {
  return (section?.lines ?? []).map((line) => line
    .replace(/^\s*(?:[•●▪◦*‣–—-]|\d+[.)])\s*/, "")
    .trim()).filter(Boolean);
}

function getSection(sections: ReturnType<typeof splitSections>, name: string) {
  return sections.filter((section) => section.name === name).flatMap((section) => section.lines);
}

function getLines(sections: ReturnType<typeof splitSections>, name: string) {
  return getSection(sections, name).map((line) => line.replace(/^\s*(?:[•●▪◦*‣–—-]|\d+[.)])\s*/, "").trim()).filter(Boolean);
}

const datePattern = /\b(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+)?(?:19|20)\d{2}\b|\bPresent\b/gi;
const bulletPattern = /^\s*(?:[•●▪◦*‣–—-]|\d+[.)])\s*/;

function containsDate(value: string) {
  const found = datePattern.test(value);
  datePattern.lastIndex = 0;
  return found;
}

function splitEntries(lines: string[]) {
  const records: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (current.length) records.push(current);
      current = [];
      continue;
    }
    const lineHasDate = containsDate(line);
    const currentHasDate = current.some(containsDate);
    const hasBullets = current.some((item) => bulletPattern.test(item));
    const startsNextRecord = current.length && currentHasDate && hasBullets
      && !lineHasDate && !bulletPattern.test(line);
    if (startsNextRecord) {
      records.push(current);
      current = [];
    }
    if (lineHasDate && current.length && currentHasDate && hasBullets) {
      records.push(current);
      current = [];
    }
    current.push(line);
  }
  if (current.length) records.push(current);
  return records;
}

function dateRange(lines: string[]) {
  const found = lines.join(" ").match(datePattern) ?? [];
  datePattern.lastIndex = 0;
  return { startDate: found[0] ?? "", endDate: found[1] ?? "" };
}

function extractTechnologies(lines: string[]) {
  const known = [
    "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "SQL", "React", "React.js",
    "Next.js", "Node.js", "Angular", "Vue", "Django", "Spring Boot", "PostgreSQL", "MySQL",
    "MongoDB", "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Git", "Jest", "Playwright",
    "HTML", "CSS", "REST API", "GraphQL", "Redis", "Linux", "Figma", "Excel"
  ];
  const text = lines.join(" ").toLowerCase();
  return known.filter((skill) => new RegExp(`(^|[^a-z0-9])${escapeRegExp(skill.toLowerCase())}([^a-z0-9]|$)`).test(text));
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseExperience(lines: string[]) {
  return splitEntries(lines).map((entry) => {
    const headers = entry.filter((line) => !bulletPattern.test(line) && !containsDate(line)).map((line) => line.trim()).filter(Boolean);
    const bullets = entry.filter((line) => bulletPattern.test(line)).map((line) => line.replace(bulletPattern, "").trim()).filter(Boolean);
    const first = headers[0] ?? "";
    const at = first.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
    const dates = dateRange(entry);
    return {
      company: at?.[2] ?? headers[1] ?? "",
      role: at?.[1] ?? first,
      location: "",
      employmentType: "",
      ...dates,
      bullets,
      responsibilities: [],
      achievements: [],
      technologies: extractTechnologies([...headers, ...bullets])
    };
  }).filter((item) => item.role || item.company || item.bullets.length);
}

function parseInternships(lines: string[]) {
  return splitEntries(lines).map((entry) => {
    const headers = entry.filter((line) => !bulletPattern.test(line) && !containsDate(line)).map((line) => line.trim()).filter(Boolean);
    const responsibilities = entry.filter((line) => bulletPattern.test(line)).map((line) => line.replace(bulletPattern, "").trim()).filter(Boolean);
    const dates = dateRange(entry);
    return {
      organization: headers[1] ?? "",
      position: headers[0] ?? "",
      location: "",
      duration: [dates.startDate, dates.endDate].filter(Boolean).join(" – "),
      responsibilities,
      technologies: extractTechnologies([...headers, ...responsibilities]),
      outcomes: []
    };
  }).filter((item) => item.position || item.organization || item.responsibilities.length);
}

function parseEducation(lines: string[]) {
  return splitEntries(lines).map((entry) => {
    const content = entry.map((line) => line.replace(bulletPattern, "").trim()).filter(Boolean);
    const joined = content.join(" ");
    const year = joined.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "";
    const gpa = joined.match(/\b(?:CGPA|GPA)\s*:?\s*[\d.]+(?:\s*\/\s*\d+(?:\.\d+)?)?/i)?.[0] ?? "";
    const percentage = joined.match(/\b\d+(?:\.\d+)?\s*%/)?.[0] ?? "";
    return {
      institution: content.find((line) => /\b(university|college|institute|school)\b/i.test(line)) ?? content[0] ?? "",
      degree: content.find((line) => /\b(bachelor|master|b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|ph\.?d|diploma|associate)\b/i.test(line)) ?? "",
      field: "",
      location: "",
      year,
      startYear: "",
      gpa,
      percentage,
      coursework: [],
      academicAchievements: content.filter((line) => /\b(dean'?s list|honou?rs|scholarship|award)\b/i.test(line))
    };
  }).filter((item) => item.institution || item.degree || item.year);
}

function parseProjects(lines: string[]) {
  const entries: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    const hasLink = current.some((item) => /(?:https?:\/\/|www\.)/i.test(item));
    const hasBullet = current.some((item) => bulletPattern.test(item));
    if (line.trim() && hasLink && hasBullet && !bulletPattern.test(line) && !/(?:https?:\/\/|www\.)/i.test(line)) {
      entries.push(current);
      current = [];
    }
    if (!line.trim()) {
      if (current.length) entries.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length) entries.push(current);
  return entries.map((entry) => {
    const content = entry.map((line) => line.replace(bulletPattern, "").trim()).filter(Boolean);
    const joined = content.join(" ");
    const urls = joined.match(/https?:\/\/[^\s)]+/gi) ?? [];
    return {
      name: content[0] ?? "",
      tech: extractTechnologies(content).join(", "),
      description: content.slice(1).join(" "),
      link: urls[0] ?? "",
      githubLink: urls.find((url) => /github\.com/i.test(url)) ?? "",
      demoLink: urls.find((url) => !/github\.com/i.test(url)) ?? "",
      duration: (joined.match(/\b(?:19|20)\d{2}\b/) ?? [""])[0],
      responsibilities: [],
      achievements: []
    };
  }).filter((item) => item.name);
}

function parseCertifications(lines: string[]) {
  return lines.map((line) => {
    const text = line.replace(bulletPattern, "").trim();
    const url = text.match(/https?:\/\/[^\s)]+/i)?.[0] ?? "";
    const year = text.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "";
    const issuer = text.match(/\b(?:by|from|issued by)\s+(.+?)(?:,|\s+\b(?:19|20)\d{2}\b|$)/i)?.[1] ?? "";
    return { name: text.replace(url, "").trim(), issuer, year, date: year, credentialUrl: url };
  }).filter((item) => item.name);
}

function categorizeSkills(lines: string[]) {
  const items = [...new Set(lines.flatMap((line) => line.split(/[,;|•]/).map((item) => item.trim()).filter(Boolean)))];
  const languages = new Set(["javascript", "typescript", "python", "java", "c", "c++", "c#", "go", "ruby", "php", "swift", "kotlin", "rust", "sql"]);
  const frameworks = new Set(["react", "react.js", "next.js", "angular", "vue", "django", "spring boot", "express", "flask", "laravel"]);
  const testing = new Set(["jest", "playwright", "cypress", "selenium", "junit", "pytest"]);
  const databases = new Set(["postgresql", "mysql", "mongodb", "redis", "sqlite", "dynamodb"]);
  const tools = new Set(["git", "docker", "kubernetes", "figma", "jira", "webpack", "vite", "aws", "azure", "gcp"]);
  const softSkills = new Set(["communication", "leadership", "collaboration", "problem solving", "teamwork", "time management"]);
  const category = (item: string): keyof Resume["skills"] => {
    const value = item.toLowerCase();
    if (languages.has(value)) return "programmingLanguages";
    if (frameworks.has(value)) return "frameworks";
    if (testing.has(value)) return "testingTools";
    if (databases.has(value)) return "databases";
    if (tools.has(value)) return "tools";
    if (softSkills.has(value)) return "soft";
    return "technical";
  };
  const output: Resume["skills"] = {
    technical: [], soft: [], tools: [], programmingLanguages: [], frameworks: [],
    libraries: [], databases: [], cloud: [], testingTools: [], platforms: [], domain: []
  };
  for (const item of items) output[category(item)].push(item);
  return output;
}

export type ResumeExtraction = {
  resume: Resume;
  extractionConfidence: number;
  warnings: string[];
  sectionHeadings: string[];
};

export function extractResumeFromText(text: string): ResumeExtraction {
  const normalizedText = text.replace(/\u0000/g, "").trim();
  if (!normalizedText) throw new Error("No readable text was extracted from this document.");
  const sections = splitSections(normalizedText);
  const headerLines = getLines(sections, "header");
  const email = normalizedText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  const links = [...normalizedText.matchAll(/(?:https?:\/\/|www\.)[^\s<>()]+|(?:linkedin\.com|github\.com)\/[^\s<>()]+/gi)]
    .map((match) => match[0].replace(/[),.;]+$/, ""));
  const linkedin = links.find((url) => /linkedin\.com/i.test(url)) ?? "";
  const github = links.find((url) => /github\.com/i.test(url)) ?? "";
  const website = links.find((url) => !/linkedin\.com|github\.com/i.test(url)) ?? "";
  const headerContact = headerLines.join(" ")
    .replace(email, " ")
    .replace(/(?:https?:\/\/|www\.)[^\s<>()]+|(?:linkedin\.com|github\.com)\/[^\s<>()]+/gi, " ");
  const phone = headerContact.match(/(?:\+\d{1,3}[\s().-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]\d{4}\b/)?.[0] ?? "";
  const location = headerContact
    .replace(phone, " ")
    .match(/[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*)*,\s*(?:[A-Z]{2}|[A-Za-z]+(?:\s+[A-Za-z]+)*)\b/)?.[0] ?? "";
  const name = headerLines.find((line) =>
    line.length < 65 && !line.includes("@") && !/https?:\/\//i.test(line) && !/\d/.test(line)
    && !/^(resume|curriculum vitae|cv)$/i.test(line)
  ) ?? "";

  const skills = categorizeSkills(getLines(sections, "skills"));
  const resume = ResumeSchema.parse({
    ...emptyResume,
    personal: { ...emptyResume.personal, name, email, phone, linkedin, github, location, portfolio: website, website },
    summary: getLines(sections, "summary").join(" "),
    experience: parseExperience(getSection(sections, "experience")),
    internships: parseInternships(getSection(sections, "internships")),
    education: parseEducation(getSection(sections, "education")),
    skills,
    projects: parseProjects(getSection(sections, "projects")),
    certifications: parseCertifications(getLines(sections, "certifications")),
    achievements: getLines(sections, "achievements"),
    awards: getLines(sections, "awards"),
    publications: getLines(sections, "publications"),
    languages: getLines(sections, "languages"),
    volunteerExperience: getLines(sections, "volunteerExperience"),
    leadership: getLines(sections, "leadership"),
    additionalInformation: getLines(sections, "additionalInformation"),
    customSections: sections.filter((section) => section.name === "custom" && section.lines.length)
      .map((section) => ({ heading: section.heading, content: values(section) }))
  });
  const warnings: string[] = [];
  if (!name) warnings.push("Could not confidently identify a name. Review the contact section.");
  if (!email) warnings.push("No email address was detected.");
  if (sections.length <= 1) warnings.push("No standard section headings were detected. Review the original text and extracted fields.");
  if (!resume.experience.length && !resume.education.length && !resume.projects.length) {
    warnings.push("No work, education, or project records were confidently identified. The complete original text has been preserved for review.");
  }
  const detectedFields = [
    Boolean(name), Boolean(email), Boolean(phone), Boolean(resume.summary),
    Boolean(resume.experience.length), Boolean(resume.education.length),
    Boolean(resume.projects.length), Boolean(Object.values(skills).flat().length)
  ].filter(Boolean).length;
  return {
    resume,
    extractionConfidence: Number((detectedFields / 8).toFixed(2)),
    warnings,
    sectionHeadings: sections.filter((section) => section.heading).map((section) => section.heading)
  };
}
