export type ResumeSectionId =
  | "summary"
  | "experience"
  | "internships"
  | "skills"
  | "projects"
  | "education"
  | "certifications"
  | "achievements"
  | "awards"
  | "publications"
  | "languages"
  | "volunteerExperience"
  | "leadership"
  | "additionalInformation"
  | "customSections";

type CategoryDefinition = {
  id: string;
  name: string;
  careerLevel: string;
  industry: string;
  pageLength: "One page" | "Two pages";
  order: ResumeSectionId[];
  names: string[];
};

const categoryDefinitions: CategoryDefinition[] = [
  {
    id: "students",
    name: "Students",
    careerLevel: "Student",
    industry: "Education",
    pageLength: "One page",
    order: ["summary", "education", "skills", "projects", "internships", "certifications", "achievements", "awards", "publications", "languages", "volunteerExperience", "leadership", "additionalInformation", "customSections", "experience"],
    names: [
      "Student Classic", "Student Academic", "Student Minimal", "Student Technical",
      "Student Project Focus", "Student Internship", "Student Campus Placement", "Student Modern Professional"
    ]
  },
  {
    id: "freshers",
    name: "Freshers",
    careerLevel: "Fresher / Entry level",
    industry: "Early career",
    pageLength: "One page",
    order: ["summary", "skills", "projects", "internships", "education", "certifications", "achievements", "experience", "awards", "languages", "additionalInformation", "customSections", "publications", "volunteerExperience", "leadership"],
    names: [
      "Fresher ATS Classic", "Fresher Professional", "Fresher Modern", "Fresher Software Developer",
      "Fresher Java Developer", "Fresher Python Developer", "Fresher Full Stack Developer",
      "Fresher Data Analyst", "Fresher Computer Science Graduate", "Fresher Engineering Graduate"
    ]
  },
  {
    id: "software-it",
    name: "Software & IT",
    careerLevel: "Professional",
    industry: "Software & IT",
    pageLength: "Two pages",
    order: ["summary", "skills", "experience", "projects", "certifications", "education", "achievements", "internships", "awards", "publications", "languages", "leadership", "additionalInformation", "customSections", "volunteerExperience"],
    names: [
      "Software Engineer", "Java Developer", "Python Developer", "Full Stack Developer",
      "Frontend Developer", "Backend Developer", "React Developer", "DevOps Engineer",
      "Cloud Engineer", "Data Engineer"
    ]
  },
  {
    id: "data-ai",
    name: "Data & AI",
    careerLevel: "Professional",
    industry: "Data, AI & Emerging Technology",
    pageLength: "Two pages",
    order: ["summary", "skills", "projects", "experience", "education", "certifications", "achievements", "internships", "publications", "awards", "languages", "additionalInformation", "customSections", "leadership", "volunteerExperience"],
    names: [
      "Data Analyst", "Data Scientist", "Machine Learning Engineer", "AI Engineer",
      "Business Intelligence Analyst", "Cybersecurity Analyst"
    ]
  },
  {
    id: "non-technical",
    name: "Non-Technical",
    careerLevel: "Professional",
    industry: "Business & Operations",
    pageLength: "Two pages",
    order: ["summary", "experience", "skills", "achievements", "education", "certifications", "internships", "awards", "leadership", "languages", "volunteerExperience", "additionalInformation", "customSections", "projects", "publications"],
    names: [
      "Business Analyst", "Digital Marketing", "HR Professional", "Sales Executive",
      "Finance Professional", "Operations Executive", "Customer Support Professional"
    ]
  },
  {
    id: "experienced",
    name: "Experienced & Senior",
    careerLevel: "Experienced / Senior",
    industry: "Leadership & Management",
    pageLength: "Two pages",
    order: ["summary", "experience", "leadership", "achievements", "skills", "projects", "education", "certifications", "awards", "internships", "publications", "languages", "volunteerExperience", "additionalInformation", "customSections"],
    names: [
      "Experienced Professional", "Senior Software Engineer", "Technical Lead", "Project Manager",
      "Product Manager", "Engineering Manager", "Senior Executive", "Executive Leadership"
    ]
  },
  {
    id: "special-purpose",
    name: "Special Purpose",
    careerLevel: "Varies by candidate",
    industry: "Career development",
    pageLength: "Two pages",
    order: ["summary", "experience", "skills", "projects", "education", "internships", "certifications", "achievements", "leadership", "awards", "publications", "languages", "volunteerExperience", "additionalInformation", "customSections"],
    names: [
      "Career Change", "Career Gap Friendly", "Internship Application",
      "Academic Research", "International Professional", "One-Page Compact ATS", "Creative Portfolio"
    ]
  }
];

const layouts = [
  { id: "classic", name: "Classic", note: "Traditional typography with clear section rules" },
  { id: "executive", name: "Executive", note: "Leadership-first hierarchy and confident headings" },
  { id: "modern", name: "Modern", note: "Contemporary type scale with balanced whitespace" },
  { id: "compact", name: "Compact", note: "Space-conscious spacing for concise content" },
  { id: "editorial", name: "Editorial", note: "Serif headings and a refined academic feel" },
  { id: "minimal", name: "Minimal", note: "Quiet typography with restrained dividers" },
  { id: "technical", name: "Technical", note: "Skills-forward structure for technical roles" },
  { id: "academic", name: "Academic", note: "Education and research sections emphasized" },
  { id: "centered", name: "Centered", note: "Centered identity header with a simple text flow" },
  { id: "skills-first", name: "Skills first", note: "Skills appear immediately after the summary" },
  { id: "projects-first", name: "Projects first", note: "Projects receive priority for early-career profiles" },
  { id: "creative", name: "Creative", note: "Color-forward visual hierarchy; not recommended for strict ATS parsing" }
] as const;

const palettes = [
  { id: "navy", name: "Navy", accent: "#1e3a8a" },
  { id: "black", name: "Black", accent: "#171717" },
  { id: "charcoal", name: "Charcoal", accent: "#374151" },
  { id: "blue", name: "Blue", accent: "#1d4ed8" },
  { id: "green", name: "Dark Green", accent: "#166534" },
  { id: "burgundy", name: "Burgundy", accent: "#881337" },
  { id: "grey", name: "Grey", accent: "#4b5563" }
] as const;

export type TemplateCompatibility =
  | "ATS-Friendly"
  | "ATS-Compatible with Caveats"
  | "Visual / Creative — Not Recommended for Strict ATS Parsing";

function getSectionOrder(category: CategoryDefinition, layoutId: string): ResumeSectionId[] {
  const order = [...category.order];
  if (layoutId === "skills-first" || layoutId === "technical") {
    return order.includes("skills")
      ? [order[0], "skills", ...order.filter((section, index) => section !== order[0] && section !== "skills" && index > 0)]
      : order;
  }
  if (layoutId === "projects-first" && order.includes("projects")) {
    return [order[0], "projects", ...order.filter((section) => section !== order[0] && section !== "projects")];
  }
  if (layoutId === "academic" && order.includes("education")) {
    return [order[0], "education", ...order.filter((section) => section !== order[0] && section !== "education")];
  }
  if (layoutId === "executive" && order.includes("leadership")) {
    return [order[0], "experience", "leadership", "achievements", ...order.filter((section) => !["summary", "experience", "leadership", "achievements"].includes(section))];
  }
  return order;
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const layoutOverrides: Record<string, string> = {
  "Student Classic": "classic",
  "Student Academic": "academic",
  "Student Minimal": "minimal",
  "Student Technical": "technical",
  "Student Project Focus": "projects-first",
  "Student Internship": "compact",
  "Student Campus Placement": "centered",
  "Student Modern Professional": "modern",
  "Fresher ATS Classic": "classic",
  "Fresher Modern": "modern",
  "Fresher Software Developer": "technical",
  "Fresher Java Developer": "skills-first",
  "Fresher Python Developer": "projects-first",
  "Fresher Full Stack Developer": "skills-first",
  "Fresher Data Analyst": "projects-first",
  "Fresher Computer Science Graduate": "academic",
  "Fresher Engineering Graduate": "compact",
  "Java Developer": "skills-first",
  "Python Developer": "projects-first",
  "Full Stack Developer": "modern",
  "Frontend Developer": "centered",
  "Backend Developer": "compact",
  "React Developer": "projects-first",
  "DevOps Engineer": "executive",
  "Cloud Engineer": "technical",
  "Data Engineer": "skills-first",
  "Data Analyst": "projects-first",
  "Data Scientist": "academic",
  "Machine Learning Engineer": "technical",
  "AI Engineer": "modern",
  "Business Intelligence Analyst": "minimal",
  "Cybersecurity Analyst": "compact",
  "Career Change": "minimal",
  "Career Gap Friendly": "classic",
  "Internship Application": "centered",
  "Academic Research": "academic",
  "International Professional": "editorial",
  "One-Page Compact ATS": "compact",
  "Creative Portfolio": "creative"
};
const usedDesignPairs = new Set<string>();

function chooseDesign(name: string, index: number) {
  const preferredLayout = layoutOverrides[name] ?? layouts[index % layouts.length].id;
  const layoutCandidates = [
    layouts.find((layout) => layout.id === preferredLayout)!,
    ...layouts.filter((layout) => layout.id !== preferredLayout)
  ];
  for (const layout of layoutCandidates) {
    for (let offset = 0; offset < palettes.length; offset++) {
      const palette = palettes[(index + offset) % palettes.length];
      const designKey = `${layout.id}:${palette.id}`;
      if (!usedDesignPairs.has(designKey)) {
        usedDesignPairs.add(designKey);
        return { layout, palette };
      }
    }
  }
  return { layout: layouts[0], palette: palettes[0] };
}

let templateIndex = 0;
export const resumeTemplates = categoryDefinitions.flatMap((category) =>
  category.names.map((name, categoryIndex) => {
    const index = templateIndex++;
    const { layout, palette } = chooseDesign(name, index);
    const pageLength = name === "One-Page Compact ATS" ? "One page" : category.pageLength;
    const compatibility: TemplateCompatibility = name === "Creative Portfolio"
      ? "Visual / Creative — Not Recommended for Strict ATS Parsing"
      : "ATS-Friendly";
    const roles = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const tags = [...new Set([category.id, category.name.toLowerCase(), category.industry.toLowerCase(), ...roles])];
    return {
      id: slugify(name),
      name,
      category: category.name,
      categoryId: category.id,
      careerLevel: category.careerLevel,
      industry: category.industry,
      roles,
      tags,
      description: `${layout.note}. Designed for ${category.careerLevel.toLowerCase()} candidates in ${category.industry}.`,
      layout: layout.id,
      family: layout.id,
      layoutName: layout.name,
      palette: palette.id,
      paletteName: palette.name,
      accent: palette.accent,
      fontFamily: layout.id === "editorial" || layout.id === "academic" ? "Times New Roman" : "Arial",
      sectionOrder: getSectionOrder(category, layout.id),
      recommendedLength: pageLength,
      atsCompatibility: compatibility,
      categoryIndex,
      releaseOrder: index
    };
  })
);

export type ResumeTemplate = typeof resumeTemplates[number];
export type ResumeTemplateId = ResumeTemplate["id"];

export function normalizeSectionOrder(template: ResumeTemplate, customOrder: string[] = []) {
  const knownSections = new Set<ResumeSectionId>(template.sectionOrder);
  const ordered = customOrder.filter((section): section is ResumeSectionId =>
    knownSections.has(section as ResumeSectionId)
  );
  return [...new Set([...ordered, ...template.sectionOrder])];
}

const legacyNames: Record<string, string> = {
  classic: "Student Classic",
  modern: "Fresher Modern",
  compact: "One-Page Compact ATS",
  serif: "Academic Research",
  minimal: "Student Minimal"
};
const legacyLayoutAliases: Record<string, string> = {
  editorial: "academic",
  elegant: "centered"
};
const legacyPaletteAliases: Record<string, string> = {
  slate: "grey",
  teal: "green"
};
const legacyFallbackNames: Record<string, string> = {
  executive: "Executive Leadership",
  editorial: "Academic Research",
  technical: "Student Technical",
  elegant: "Student Modern Professional"
};
const legacyLayouts = ["classic", "executive", "modern", "compact", "editorial", "minimal", "technical", "elegant"];
const legacyPalettes = ["slate", "navy", "teal", "blue", "burgundy"];
const legacyTemplateIds: Record<string, string> = {};

for (const layout of legacyLayouts) {
  for (const palette of legacyPalettes) {
    const legacyId = `${layout}-${palette}`;
    const preferredName = legacyNames[layout] ?? legacyFallbackNames[layout] ?? "Student Classic";
    const layoutId = legacyLayoutAliases[layout] ?? layout;
    const paletteId = legacyPaletteAliases[palette] ?? palette;
    const matchingLayout = resumeTemplates.find((template) => template.layout === layoutId && template.palette === paletteId);
    const resolved = matchingLayout ?? resumeTemplates.find((template) => template.id === slugify(preferredName));
    legacyTemplateIds[legacyId] = resolved?.id ?? resumeTemplates[0].id;
  }
}
legacyTemplateIds.classic = slugify(legacyNames.classic);
legacyTemplateIds.modern = slugify(legacyNames.modern);
legacyTemplateIds.compact = slugify(legacyNames.compact);
legacyTemplateIds.serif = slugify(legacyNames.serif);
legacyTemplateIds.minimal = slugify(legacyNames.minimal);
legacyTemplateIds["classic-slate"] = slugify("Student Classic");
legacyTemplateIds["modern-teal"] = slugify("Fresher Modern");
legacyTemplateIds["compact-slate"] = slugify("One-Page Compact ATS");
legacyTemplateIds["serif-burgundy"] = slugify("Academic Research");
legacyTemplateIds["minimal-slate"] = slugify("Student Minimal");

export function getResumeTemplate(id?: string | null): ResumeTemplate {
  const resolvedId = id ? legacyTemplateIds[id] ?? id : resumeTemplates[0].id;
  return resumeTemplates.find((template) => template.id === resolvedId) ?? resumeTemplates[0];
}

export function isResumeTemplateId(id: unknown): id is ResumeTemplateId {
  return typeof id === "string" && resumeTemplates.some((template) => template.id === id);
}

export const templateFilters = [
  { id: "all", name: "All Templates" },
  { id: "students", name: "Students" },
  { id: "freshers", name: "Freshers" },
  { id: "experienced", name: "Experienced" },
  { id: "software-it", name: "Software & IT" },
  { id: "data-ai", name: "Data & AI" },
  { id: "non-technical", name: "Non-Technical" },
  { id: "management", name: "Management" },
  { id: "career-change", name: "Career Change" },
  { id: "ats-friendly", name: "ATS-Friendly" },
  { id: "visual-creative", name: "Visual / Creative" },
  { id: "one-page", name: "One Page" },
  { id: "two-pages", name: "Two Pages" },
  { id: "minimal", name: "Minimal" },
  { id: "modern", name: "Modern" },
  { id: "classic", name: "Classic" }
] as const;

export type TemplateFilterId = typeof templateFilters[number]["id"];

export const templateSortOptions = [
  { id: "popular", name: "Most Popular" },
  { id: "recommended", name: "Recommended" },
  { id: "ats", name: "ATS-Friendly First" },
  { id: "recent", name: "Recently Added" },
  { id: "alphabetical", name: "Alphabetical" }
] as const;

export type TemplateSortId = typeof templateSortOptions[number]["id"];

export function matchesTemplateFilter(template: ResumeTemplate, filter: TemplateFilterId) {
  switch (filter) {
    case "all": return true;
    case "management": return /manager|executive|lead|project manager|product manager/i.test(template.name);
    case "career-change": return template.name === "Career Change";
    case "ats-friendly": return template.atsCompatibility === "ATS-Friendly";
    case "visual-creative": return template.atsCompatibility.startsWith("Visual / Creative");
    case "one-page": return template.recommendedLength === "One page";
    case "two-pages": return template.recommendedLength === "Two pages";
    case "minimal": return template.layout === "minimal";
    case "modern": return template.layout === "modern";
    case "classic": return template.layout === "classic";
    default: return template.categoryId === filter;
  }
}

export function getTemplateRecommendationScore(template: ResumeTemplate, context: string) {
  const words = new Set(context.toLowerCase().match(/[a-z0-9+#.]+/g) ?? []);
  const matches = [...template.tags, ...template.roles, template.industry.toLowerCase()]
    .filter((term) => words.has(term.toLowerCase())).length;
  return matches + (template.atsCompatibility === "ATS-Friendly" ? 0.1 : 0);
}

export function getTemplateRecommendationReason(template: ResumeTemplate, context: string) {
  const normalized = context.toLowerCase();
  const roleMatch = template.roles.find((role) => normalized.includes(role));
  if (roleMatch) return `Role keywords match “${roleMatch}”.`;
  if (normalized.includes(template.categoryId.replace("-", " "))) return `Fits the ${template.category.toLowerCase()} career category.`;
  return `A ${template.layoutName.toLowerCase()} structure for ${template.careerLevel.toLowerCase()} candidates.`;
}
