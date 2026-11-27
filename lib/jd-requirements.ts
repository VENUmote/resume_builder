export const jdRequirementCategories = [
  "programming_language",
  "framework_library",
  "database",
  "development_technology",
  "tool",
  "cloud_devops",
  "testing",
  "fundamentals",
  "soft_skill",
  "other"
] as const;

export type JDRequirementCategory = typeof jdRequirementCategories[number];
export type JDImportance = "critical" | "high" | "medium" | "low";
export type JDRequirementType = "mandatory" | "preferred" | "optional";
export type JDRequirementKind = "skill" | "education" | "certification" | "experience" | "responsibility" | "qualification";

export type JDRequirement = {
  keyword: string;
  count: number;
  importance: JDImportance;
  requirementType: JDRequirementType;
  requirementKind: JDRequirementKind;
  category: JDRequirementCategory;
  exactWording: string[];
  context: string[];
};

type SkillDefinition = {
  name: string;
  category: Exclude<JDRequirementCategory, "other">;
  aliases?: string[];
};

const skillDefinitions: SkillDefinition[] = [
  { name: "Java", category: "programming_language" },
  { name: "Python", category: "programming_language" },
  { name: "C++", category: "programming_language" },
  { name: "C#", category: "programming_language" },
  { name: "C", category: "programming_language" },
  { name: "JavaScript", category: "programming_language", aliases: ["JS"] },
  { name: "TypeScript", category: "programming_language", aliases: ["TS"] },
  { name: "SQL", category: "programming_language" },
  { name: "PL/SQL", category: "programming_language" },
  { name: "Go", category: "programming_language", aliases: ["Golang"] },
  { name: "Rust", category: "programming_language" },
  { name: "Kotlin", category: "programming_language" },
  { name: "Swift", category: "programming_language" },
  { name: "PHP", category: "programming_language" },
  { name: "Ruby", category: "programming_language" },
  { name: "Scala", category: "programming_language" },
  { name: "R", category: "programming_language" },

  { name: "Spring Boot", category: "framework_library" },
  { name: "Spring MVC", category: "framework_library" },
  { name: "Spring", category: "framework_library" },
  { name: "Hibernate", category: "framework_library" },
  { name: "JPA", category: "framework_library", aliases: ["Java Persistence API"] },
  { name: "Django", category: "framework_library" },
  { name: "Flask", category: "framework_library" },
  { name: "FastAPI", category: "framework_library" },
  { name: "React", category: "framework_library", aliases: ["React.js", "ReactJS"] },
  { name: "Angular", category: "framework_library", aliases: ["AngularJS"] },
  { name: "Vue.js", category: "framework_library", aliases: ["Vue"] },
  { name: "Next.js", category: "framework_library", aliases: ["NextJS"] },
  { name: "Node.js", category: "framework_library", aliases: ["NodeJS"] },
  { name: "Express.js", category: "framework_library", aliases: ["ExpressJS", "Express"] },
  { name: "NestJS", category: "framework_library", aliases: ["Nest.js"] },
  { name: ".NET", category: "framework_library", aliases: ["dotnet"] },
  { name: "ASP.NET", category: "framework_library" },
  { name: "Laravel", category: "framework_library" },
  { name: "Ruby on Rails", category: "framework_library", aliases: ["Rails"] },
  { name: "React Native", category: "framework_library" },
  { name: "jQuery", category: "framework_library" },

  { name: "MySQL", category: "database" },
  { name: "PostgreSQL", category: "database", aliases: ["Postgres"] },
  { name: "MongoDB", category: "database" },
  { name: "Oracle Database", category: "database", aliases: ["Oracle"] },
  { name: "Redis", category: "database" },
  { name: "Elasticsearch", category: "database" },
  { name: "DynamoDB", category: "database" },
  { name: "SQL Server", category: "database", aliases: ["Microsoft SQL Server"] },
  { name: "SQLite", category: "database" },
  { name: "Cassandra", category: "database" },

  { name: "REST APIs", category: "development_technology", aliases: ["REST API", "RESTful API", "RESTful APIs"] },
  { name: "Microservices", category: "development_technology" },
  { name: "HTML", category: "development_technology" },
  { name: "CSS", category: "development_technology" },
  { name: "JWT", category: "development_technology", aliases: ["JSON Web Token", "JSON Web Tokens"] },
  { name: "JDBC", category: "development_technology", aliases: ["Java Database Connectivity"] },
  { name: "GraphQL", category: "development_technology" },
  { name: "gRPC", category: "development_technology" },
  { name: "OAuth", category: "development_technology", aliases: ["OAuth 2.0", "OAuth2"] },
  { name: "SOAP", category: "development_technology" },
  { name: "WebSockets", category: "development_technology", aliases: ["WebSocket"] },
  { name: "Apache Kafka", category: "development_technology", aliases: ["Kafka"] },
  { name: "RabbitMQ", category: "development_technology" },
  { name: "API design", category: "development_technology" },

  { name: "Git", category: "tool" },
  { name: "GitHub", category: "tool" },
  { name: "GitLab", category: "tool" },
  { name: "Docker", category: "tool" },
  { name: "Jenkins", category: "tool" },
  { name: "Maven", category: "tool" },
  { name: "Gradle", category: "tool" },
  { name: "Jira", category: "tool" },
  { name: "Postman", category: "tool" },
  { name: "Terraform", category: "tool" },
  { name: "Linux", category: "tool" },
  { name: "Bash", category: "tool" },
  { name: "Webpack", category: "tool" },
  { name: "Vite", category: "tool" },
  { name: "npm", category: "tool" },
  { name: "pnpm", category: "tool" },

  { name: "AWS", category: "cloud_devops", aliases: ["Amazon Web Services"] },
  { name: "Azure", category: "cloud_devops", aliases: ["Microsoft Azure"] },
  { name: "Google Cloud Platform", category: "cloud_devops", aliases: ["GCP", "Google Cloud"] },
  { name: "CI/CD", category: "cloud_devops", aliases: ["CI CD", "continuous integration", "continuous delivery", "continuous deployment"] },
  { name: "Kubernetes", category: "cloud_devops", aliases: ["K8s"] },
  { name: "DevOps", category: "cloud_devops" },
  { name: "Azure DevOps", category: "cloud_devops" },
  { name: "Serverless", category: "cloud_devops" },

  { name: "JUnit", category: "testing" },
  { name: "Mockito", category: "testing" },
  { name: "Selenium", category: "testing" },
  { name: "Playwright", category: "testing" },
  { name: "Jest", category: "testing" },
  { name: "Cypress", category: "testing" },
  { name: "Unit Testing", category: "testing" },
  { name: "Integration Testing", category: "testing" },
  { name: "API Testing", category: "testing" },
  { name: "Test-Driven Development", category: "testing", aliases: ["TDD"] },

  { name: "Data Structures and Algorithms", category: "fundamentals", aliases: ["DSA", "data structures", "algorithms"] },
  { name: "Object-Oriented Programming", category: "fundamentals", aliases: ["OOP", "object oriented programming"] },
  { name: "Database Management Systems", category: "fundamentals", aliases: ["DBMS"] },
  { name: "Operating Systems", category: "fundamentals" },
  { name: "Computer Networks", category: "fundamentals" },
  { name: "System Design", category: "fundamentals" },
  { name: "Distributed Systems", category: "fundamentals" },
  { name: "Design Patterns", category: "fundamentals" },

  { name: "Communication", category: "soft_skill", aliases: ["written communication", "verbal communication"] },
  { name: "Teamwork", category: "soft_skill", aliases: ["team player"] },
  { name: "Problem-Solving", category: "soft_skill", aliases: ["problem solving"] },
  { name: "Critical Thinking", category: "soft_skill" },
  { name: "Collaboration", category: "soft_skill" },
  { name: "Leadership", category: "soft_skill" },
  { name: "Adaptability", category: "soft_skill" },
  { name: "Time Management", category: "soft_skill" },
  { name: "Organization", category: "soft_skill" },
  { name: "Attention to Detail", category: "soft_skill" },
  { name: "Mentoring", category: "soft_skill" },
  { name: "Stakeholder Management", category: "soft_skill" }
];

type SectionKind = JDRequirementType | "responsibility" | "experience" | "education" | "certification" | "qualification" | "general";
type ParsedSection = { label: string; kind: SectionKind };

const sectionPatterns: Array<{ pattern: RegExp; kind: SectionKind }> = [
  { pattern: /^(?:nice to have|good to have|bonus(?: points)?|desirable|optional(?: skills| qualifications)?)$/i, kind: "optional" },
  { pattern: /^(?:preferred(?: skills| qualifications)?|preferred experience)$/i, kind: "preferred" },
  { pattern: /^(?:required(?: skills| qualifications)?|skills required|must have|minimum qualifications|basic qualifications|qualifications|requirements|technical requirements|what we're looking for|what we are looking for|what you'll need|what you will need|who you are|your background)$/i, kind: "mandatory" },
  { pattern: /^(?:responsibilities|what you'll do|what you will do|duties|key responsibilities|the role)$/i, kind: "responsibility" },
  { pattern: /^(?:experience|work experience|experience requirements)$/i, kind: "experience" },
  { pattern: /^(?:education|educational requirements|academic qualifications)$/i, kind: "education" },
  { pattern: /^(?:certifications|certificates|licenses|licences)$/i, kind: "certification" }
];

const nonRequirementHeadings = /^(?:about(?: the role| us| the company)?|overview|company overview|benefits|what we offer|equal opportunity|how to apply)$/i;
const importanceRank: Record<JDImportance, number> = { low: 0, medium: 1, high: 2, critical: 3 };
const requirementTypeRank: Record<JDRequirementType, number> = { optional: 0, preferred: 1, mandatory: 2 };

function normalize(value: string) {
  return value.toLowerCase().replace(/\.js\b/g, "js").replace(/[^a-z0-9+#]+/g, " ").trim().replace(/\s+/g, " ");
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}

function findOccurrences(text: string, term: string) {
  const ambiguous = ["C", "R", "Go"].includes(term);
  const flags = ambiguous ? "g" : "gi";
  const expression = new RegExp(`(^|[^A-Za-z0-9+#])(${escapeRegex(term)})(?=$|[^A-Za-z0-9+#])`, flags);
  return [...text.matchAll(expression)].map((match) => ({
    start: match.index === undefined ? 0 : match.index + match[1].length,
    end: (match.index ?? 0) + match[0].length,
    text: match[2]
  })).filter((match) => !(text[match.end] === "." && /[A-Za-z]/.test(text[match.end + 1] ?? "")));
}

function getRequirementType(line: string, section: ParsedSection): JDRequirementType {
  if (/\b(?:optional|nice.to.have|bonus|desirable)\b/i.test(line) || section.kind === "optional") return "optional";
  if (/\b(?:preferred|preferably)\b/i.test(line) || section.kind === "preferred") return "preferred";
  return "mandatory";
}

function getImportance(line: string, requirementType: JDRequirementType): JDImportance {
  if (requirementType === "optional") return "low";
  if (requirementType === "preferred") return "medium";
  if (/\b(?:critical|must(?:-have)?|essential|required|minimum)\b/i.test(line)) return "critical";
  return "high";
}

function normalizeSection(line: string): string {
  return line.trim()
    .replace(/^#+\s*/, "")
    .replace(/:$/, "")
    .replace(/^[\s*-]+|[\s*-]+$/g, "")
    .trim();
}

function initialSection(): ParsedSection {
  return { label: "Job description", kind: "general" };
}

export function isSkillRequirement(requirement: Pick<JDRequirement, "requirementKind">) {
  return requirement.requirementKind === "skill";
}

export function resumeSkillCategoryForJD(category: JDRequirementCategory) {
  switch (category) {
    case "programming_language": return "programmingLanguages";
    case "framework_library": return "frameworks";
    case "database": return "databases";
    case "development_technology": return "technical";
    case "tool": return "tools";
    case "cloud_devops": return "cloud";
    case "testing": return "testingTools";
    case "fundamentals": return "domain";
    case "soft_skill": return "soft";
    default: return "technical";
  }
}

export function extractJDRequirements(description: string): JDRequirement[] {
  const requirements = new Map<string, JDRequirement>();
  let section = initialSection();

  function record(
    keyword: string,
    category: JDRequirementCategory,
    requirementKind: JDRequirementKind,
    wording: string,
    context: string,
    requirementType: JDRequirementType,
    importance: JDImportance,
    count = 1
  ) {
    const key = `${requirementKind}:${normalize(keyword)}`;
    if (!key.trim()) return;
    const current = requirements.get(key);
    if (!current) {
      requirements.set(key, {
        keyword,
        count,
        importance,
        requirementType,
        requirementKind,
        category,
        exactWording: wording ? [wording] : [],
        context: context ? [context] : []
      });
      return;
    }

    current.count += count;
    if (importanceRank[importance] > importanceRank[current.importance]) current.importance = importance;
    if (requirementTypeRank[requirementType] > requirementTypeRank[current.requirementType]) current.requirementType = requirementType;
    if (wording && !current.exactWording.includes(wording)) current.exactWording.push(wording);
    if (context && !current.context.includes(context)) current.context.push(context);
  }

  for (const rawLine of description.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const heading = normalizeSection(line).replace(/:.*$/, "").trim();
    const colonIndex = line.indexOf(":");
    const inlineRequirements = colonIndex >= 0 ? line.slice(colonIndex + 1).trim() : "";
    const matchedSection = sectionPatterns.find(({ pattern }) => pattern.test(heading));
    if (matchedSection) {
      section = { label: heading, kind: matchedSection.kind };
      if (!inlineRequirements) continue;
    } else if (nonRequirementHeadings.test(heading)) {
      section = { label: heading, kind: "general" };
      if (!inlineRequirements) continue;
    } else if (/^[A-Z][A-Za-z &/()'-]{2,45}:$/.test(line)) {
      section = { label: normalizeSection(line), kind: "general" };
      continue;
    }

    const contentLine = matchedSection && inlineRequirements ? inlineRequirements : line;
    const requirementType = getRequirementType(contentLine, section);
    const importance = getImportance(contentLine, requirementType);
    let foundSkill = false;

    for (const definition of skillDefinitions) {
      const aliases = [definition.name, ...(definition.aliases ?? [])];
      const allOccurrences = aliases.flatMap((alias) => findOccurrences(contentLine, alias));
      const occurrences = [...new Map(allOccurrences.map((item) => [`${item.start}:${item.end}`, item])).values()]
        .filter((item, index, all) => !all.some((other, otherIndex) =>
          otherIndex !== index && other.start <= item.start && other.end >= item.end && other.end - other.start > item.end - item.start
        ));
      if (occurrences.length === 0) continue;
      if (
        (definition.name === "Spring" && /\bspring\s+(?:boot|mvc)\b/i.test(contentLine))
        || (definition.name === "React" && /\breact\s+native\b/i.test(contentLine))
        || (definition.name === "Oracle" && /\boracle\s+database\b/i.test(contentLine))
      ) continue;

      foundSkill = true;
      record(
        definition.name,
        definition.category,
        "skill",
        line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ""),
        section.label,
        requirementType,
        importance,
        occurrences.length
      );
    }

    const experienceMatches = contentLine.match(/\b\d+\+?\s+years?(?:\s+of\s+(?:professional\s+)?experience)?\b/gi) ?? [];
    for (const match of experienceMatches) {
      record(match, "other", "experience", line, section.label, requirementType, importance);
    }

    const educationMatches = contentLine.match(/(?:bachelor'?s|master'?s|associate'?s|ph\.?d\.?|doctoral|diploma|degree|equivalent experience)[^\n.;]*/gi) ?? [];
    for (const match of educationMatches) {
      record(match.trim(), "other", "education", line, section.label, requirementType, importance);
    }

    const certificationMatches = contentLine.match(/(?:[A-Z][A-Za-z0-9.+#-]*(?:\s+[A-Z][A-Za-z0-9.+#-]*){0,5}\s+certification|(?:certifications?|certificates?|licenses?|licences?)(?:\s+(?:in|for|such as)\s+[^,.;]{2,80})?)/gi) ?? [];
    for (const match of certificationMatches) {
      record(match.trim(), "other", "certification", line, section.label, requirementType, importance);
    }

    const content = contentLine.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
    if (section.kind === "responsibility" && content.length >= 12) {
      record(content, "other", "responsibility", content, section.label, requirementType, importance);
    } else if (
      !foundSkill
      && !experienceMatches.length
      && !educationMatches.length
      && !certificationMatches.length
      && ["mandatory", "preferred", "optional"].includes(section.kind)
      && content.length >= 12
    ) {
      record(content, "other", "qualification", content, section.label, requirementType, importance);
    }
  }

  return [...requirements.values()];
}
