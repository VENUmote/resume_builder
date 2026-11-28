import { z } from "zod";

export const ResumeSchema = z.object({
  personal: z.object({
    name: z.string().default(""),
    email: z.string().default(""),
    phone: z.string().default(""),
    linkedin: z.string().default(""),
    github: z.string().default(""),
    location: z.string().default(""),
    portfolio: z.string().default(""),
    website: z.string().default("")
  }).default({
    name: "", email: "", phone: "", linkedin: "", github: "", location: "", portfolio: "", website: ""
  }),
  summary: z.string().default(""),
  sectionOrder: z.array(z.string()).default([]),
  experience: z.array(z.object({
    company: z.string().default(""),
    role: z.string().default(""),
    location: z.string().default(""),
    employmentType: z.string().default(""),
    startDate: z.string().default(""),
    endDate: z.string().default(""),
    bullets: z.array(z.string()).default([]),
    responsibilities: z.array(z.string()).default([]),
    achievements: z.array(z.string()).default([]),
    technologies: z.array(z.string()).default([])
  })).default([]),
  internships: z.array(z.object({
    organization: z.string().default(""),
    position: z.string().default(""),
    location: z.string().default(""),
    duration: z.string().default(""),
    responsibilities: z.array(z.string()).default([]),
    technologies: z.array(z.string()).default([]),
    outcomes: z.array(z.string()).default([])
  })).default([]),
  education: z.array(z.object({
    institution: z.string().default(""),
    degree: z.string().default(""),
    field: z.string().default(""),
    location: z.string().default(""),
    year: z.string().default(""),
    startYear: z.string().default(""),
    gpa: z.string().default(""),
    percentage: z.string().default(""),
    coursework: z.array(z.string()).default([]),
    academicAchievements: z.array(z.string()).default([])
  })).default([]),
  skills: z.object({
    technical: z.array(z.string()).default([]),
    soft: z.array(z.string()).default([]),
    tools: z.array(z.string()).default([]),
    programmingLanguages: z.array(z.string()).default([]),
    frameworks: z.array(z.string()).default([]),
    libraries: z.array(z.string()).default([]),
    databases: z.array(z.string()).default([]),
    cloud: z.array(z.string()).default([]),
    testingTools: z.array(z.string()).default([]),
    platforms: z.array(z.string()).default([]),
    domain: z.array(z.string()).default([])
  }).default({
    technical: [], soft: [], tools: [], programmingLanguages: [], frameworks: [],
    libraries: [], databases: [], cloud: [], testingTools: [], platforms: [], domain: []
  }),
  projects: z.array(z.object({
    name: z.string().default(""),
    tech: z.string().default(""),
    description: z.string().default(""),
    link: z.string().default(""),
    githubLink: z.string().default(""),
    demoLink: z.string().default(""),
    duration: z.string().default(""),
    responsibilities: z.array(z.string()).default([]),
    achievements: z.array(z.string()).default([])
  })).default([]),
  certifications: z.array(z.object({
    name: z.string().default(""),
    issuer: z.string().default(""),
    year: z.string().default(""),
    date: z.string().default(""),
    credentialUrl: z.string().default("")
  })).default([]),
  achievements: z.array(z.string()).default([]),
  awards: z.array(z.string()).default([]),
  publications: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  volunteerExperience: z.array(z.string()).default([]),
  leadership: z.array(z.string()).default([]),
  additionalInformation: z.array(z.string()).default([]),
  customSections: z.array(z.object({
    heading: z.string().min(1),
    content: z.array(z.string()).default([])
  })).default([]),
  atsScore: z.number().int().min(0).max(100).default(0),
  matchedKeywords: z.array(z.string()).default([]),
  missingKeywords: z.array(z.string()).default([])
});

export type Resume = z.infer<typeof ResumeSchema>;

export const emptyResume: Resume = ResumeSchema.parse({});

export const MasterProfileSchema = z.object({
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  fileSize: z.number().int().positive(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  originalText: z.string().min(1),
  originalResume: ResumeSchema,
  confirmedResume: ResumeSchema,
  extractionConfidence: z.number().min(0).max(1),
  warnings: z.array(z.string()).default([]),
  confirmedAt: z.string().nullable().default(null),
  version: z.number().int().positive().default(1),
  importedAt: z.string().datetime()
});

export type MasterProfile = z.infer<typeof MasterProfileSchema>;

export const ResumeImportResultSchema = z.object({
  profile: MasterProfileSchema,
  profileId: z.string().nullable(),
  resume: ResumeSchema,
  parsing: z.object({
    usedOCR: z.boolean(),
    usedAI: z.boolean(),
    sectionHeadings: z.array(z.string())
  }),
  persisted: z.boolean(),
  persistenceWarning: z.string().optional()
});

export type ResumeImportResult = z.infer<typeof ResumeImportResultSchema>;

export function resumeText(resume: Resume): string {
  return [
    resume.personal.name, resume.personal.email, resume.personal.phone,
    resume.personal.linkedin, resume.personal.github, resume.personal.location,
    resume.personal.portfolio, resume.personal.website, resume.summary,
    ...resume.experience.flatMap((item) => [item.company, item.role, item.location, item.employmentType, ...item.bullets, ...item.responsibilities, ...item.achievements, ...item.technologies]),
    ...resume.internships.flatMap((item) => [item.organization, item.position, item.location, item.duration, ...item.responsibilities, ...item.technologies, ...item.outcomes]),
    ...resume.education.flatMap((item) => [item.institution, item.degree, item.field, item.location, item.year, item.startYear, item.gpa, item.percentage, ...item.coursework, ...item.academicAchievements]),
    ...Object.values(resume.skills).flat(),
    ...resume.projects.flatMap((item) => [item.name, item.tech, item.description, item.link, item.githubLink, item.demoLink, item.duration, ...item.responsibilities, ...item.achievements]),
    ...resume.certifications.flatMap((item) => [item.name, item.issuer, item.year, item.date, item.credentialUrl]),
    ...resume.achievements, ...resume.awards, ...resume.publications, ...resume.languages,
    ...resume.volunteerExperience, ...resume.leadership, ...resume.additionalInformation,
    ...resume.customSections.flatMap((section) => [section.heading, ...section.content])
  ].filter(Boolean).join(" ");
}
