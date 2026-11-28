"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, CircleHelp, FileText, Gauge, GripVertical, LoaderCircle, Redo2, Sparkles, Undo2, Upload, X } from "lucide-react";
import ResumePreview from "@/components/ResumePreview";
import NarsawaLogo from "@/components/NarsawaLogo";
import { analyzeATS } from "@/lib/ats";
import { emptyResume, ResumeImportResultSchema, ResumeSchema, type Resume, type ResumeImportResult } from "@/lib/resume";
import { addVerifiedRequirements, analyzeSkillMatches, applyConfirmedRequirements, hasEquivalentSkill, type ConfirmedRequirement, type SkillMatchStatus } from "@/lib/skill-matching";
import { isSkillRequirement, resumeSkillCategoryForJD, type JDRequirement } from "@/lib/jd-requirements";
import {
  getResumeTemplate,
  getTemplateRecommendationReason,
  getTemplateRecommendationScore,
  isResumeTemplateId,
  matchesTemplateFilter,
  normalizeSectionOrder,
  resumeTemplates,
  templateFilters,
  templateSortOptions,
  type ResumeTemplate,
  type TemplateFilterId,
  type TemplateSortId
} from "@/lib/resume-templates";

const sampleJD = `Product-minded Frontend Engineer
About the role
We are looking for a frontend engineer with 3+ years of experience to build accessible, performant web applications with React, TypeScript, Next.js, and modern CSS. You will collaborate with product, design, and backend teams in an agile environment.

What you'll do
- Build responsive user interfaces and reusable component systems
- Improve web performance, accessibility, and Core Web Vitals
- Write maintainable code and automated tests with Jest and Playwright
- Contribute to code reviews and mentor teammates

What we're looking for
- Strong JavaScript, React, TypeScript, HTML, and CSS skills
- Experience with REST APIs, Git, CI/CD, and cloud platforms
- Familiarity with design systems and accessibility (WCAG)
- Clear communication and problem-solving skills
- Bachelor's degree in Computer Science or equivalent experience`;

const sampleTemplateResume = ResumeSchema.parse({
  personal: { name: "Sample Candidate", email: "sample@example.com", phone: "(555) 010-0000", location: "Sample City" },
  summary: "SAMPLE CONTENT: A short, role-focused professional summary. Replace this illustrative text with your own verified experience.",
  experience: [{
    company: "Example Company",
    role: "Sample Software Engineer",
    location: "Remote",
    startDate: "Jan 2023",
    endDate: "Present",
    bullets: ["Example achievement bullet showing a clear action and result."],
    technologies: ["Sample technology"]
  }],
  education: [{ institution: "Example University", degree: "Bachelor of Science", field: "Computer Science", year: "2022" }],
  skills: { technical: ["Sample skill", "Example skill"], tools: ["Sample tool"] },
  projects: [{ name: "Sample Project", tech: "Example stack", description: "Illustrative project details, not a candidate claim." }]
});

const sectionLabels: Record<ResumeTemplate["sectionOrder"][number], string> = {
  summary: "Professional Summary",
  experience: "Experience",
  internships: "Internships",
  skills: "Skills",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
  awards: "Awards",
  publications: "Publications",
  languages: "Languages",
  volunteerExperience: "Volunteer Experience",
  leadership: "Leadership",
  additionalInformation: "Additional Information",
  customSections: "Additional Sections"
};

function TemplateThumbnail({ template, resume }: { template: ResumeTemplate; resume: Resume }) {
  const skills = Object.entries(resume.skills)
    .map(([category, items]) => `${category.replace(/([A-Z])/g, " $1")}: ${items.join(", ")}`)
    .filter((line) => !line.endsWith(": "));
  const previewSections = template.sectionOrder.flatMap<{
    section: ResumeTemplate["sectionOrder"][number];
    heading?: string;
    lines: string[];
  }>((section) => {
    if (section === "summary" && resume.summary) return [{ section, lines: [resume.summary] }];
    if (section === "experience" && resume.experience.length) {
      const item = resume.experience[0];
      return [{ section, lines: [`${item.role}${item.company ? ` | ${item.company}` : ""}`, ...item.bullets.slice(0, 1)] }];
    }
    if (section === "internships" && resume.internships.length) {
      const item = resume.internships[0];
      return [{ section, lines: [`${item.position}${item.organization ? ` | ${item.organization}` : ""}`, ...item.responsibilities.slice(0, 1)] }];
    }
    if (section === "skills" && skills.length) return [{ section, lines: skills.slice(0, 2) }];
    if (section === "projects" && resume.projects.length) {
      const item = resume.projects[0];
      return [{ section, lines: [`${item.name}${item.tech ? ` | ${item.tech}` : ""}`, item.description].filter(Boolean) }];
    }
    if (section === "education" && resume.education.length) {
      const item = resume.education[0];
      return [{ section, lines: [`${item.degree} ${item.field}`.trim(), `${item.institution}${item.year ? ` | ${item.year}` : ""}`].filter(Boolean) }];
    }
    if (section === "certifications" && resume.certifications.length) return [{ section, lines: resume.certifications.slice(0, 2).map((item) => item.name) }];
    if (section === "achievements" && resume.achievements.length) return [{ section, lines: resume.achievements.slice(0, 2) }];
    if (section === "awards" && resume.awards.length) return [{ section, lines: resume.awards.slice(0, 2) }];
    if (section === "publications" && resume.publications.length) return [{ section, lines: resume.publications.slice(0, 2) }];
    if (section === "languages" && resume.languages.length) return [{ section, lines: [resume.languages.join(", ")] }];
    if (section === "volunteerExperience" && resume.volunteerExperience.length) return [{ section, lines: resume.volunteerExperience.slice(0, 2) }];
    if (section === "leadership" && resume.leadership.length) return [{ section, lines: resume.leadership.slice(0, 2) }];
    if (section === "additionalInformation" && resume.additionalInformation.length) return [{ section, lines: resume.additionalInformation.slice(0, 2) }];
    if (section === "customSections" && resume.customSections.length) {
      return resume.customSections.slice(0, 2).map((item) => ({ section, heading: item.heading, lines: item.content.slice(0, 2) }));
    }
    return [];
  }).slice(0, 3);

  return <div aria-label={`${template.name} live resume preview`} className="template-thumbnail">
    <div className={`template-thumbnail-paper resume-paper template-family-${template.layout} template-layout-${template.layout} template-palette-${template.palette}`}>
      <header><h1>{resume.personal.name || "Your name"}</h1>
        <p>{[resume.personal.email, resume.personal.phone, resume.personal.location].filter(Boolean).join(" | ") || "Your contact details"}</p>
      </header>
      {previewSections.length
        ? previewSections.map(({ section, heading, lines }) => <section key={`${section}-${heading ?? ""}`}>
          <h2>{heading || sectionLabels[section]}</h2>
          <ul>{lines.map((line, index) => <li key={`${line}-${index}`}>{line}</li>)}</ul>
        </section>)
        : <section><h2>Resume preview</h2><p>Your verified resume details will appear in this layout.</p></section>}
    </div>
  </div>;
}

type Analysis = {
  jobTitle: string;
  company: string;
  location: string;
  experience: string;
  skills: { keyword: string; count: number }[];
  requirements: JDRequirement[];
  requiredSkills: string[];
  preferredSkills: string[];
  analysisSource: "ai" | "rules";
  analysisWarning: string;
};
type SavedJobDescription = {
  id: string;
  jobTitle: string;
  company: string;
  location: string;
  experience: string;
  description: string;
  savedAt: string;
};
type AccountJobDescription = {
  id: string;
  title: string | null;
  company: string | null;
  location: string | null;
  experience: string | null;
  content: string;
  createdAt: string;
};
type GeneratedVariant = {
  templateId: string;
  name: string;
  category: string;
  careerLevel: string;
  compatibility: string;
  recommendationReason: string;
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  savedResumeId?: string;
  resume?: Resume;
};
const aiEditableFields = [
  "summary", "skills", "experience", "internships", "projects", "education",
  "certifications", "achievements", "awards", "publications", "languages",
  "volunteerExperience", "leadership", "additionalInformation", "customSections"
] as const;
type AIEditableField = typeof aiEditableFields[number];
type EditingMode = "auto" | "manual" | "assist";
const aiEditableFieldLabels: Record<AIEditableField, string> = {
  summary: "Professional summary",
  skills: "Skills",
  experience: "Experience",
  internships: "Internships",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
  awards: "Awards",
  publications: "Publications",
  languages: "Languages",
  volunteerExperience: "Volunteer experience",
  leadership: "Leadership",
  additionalInformation: "Additional information",
  customSections: "Custom sections"
};
function formatAIField(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}
function isGeneratedVariant(value: unknown): value is GeneratedVariant {
  if (typeof value !== "object" || value === null) return false;
  const variant = value as Record<string, unknown>;
  return isResumeTemplateId(variant.templateId)
    && typeof variant.name === "string"
    && typeof variant.category === "string"
    && typeof variant.careerLevel === "string"
    && typeof variant.compatibility === "string"
    && typeof variant.recommendationReason === "string"
    && typeof variant.atsScore === "number"
    && Number.isInteger(variant.atsScore)
    && variant.atsScore >= 0
    && variant.atsScore <= 100
    && Array.isArray(variant.matchedKeywords)
    && variant.matchedKeywords.every((keyword) => typeof keyword === "string")
    && Array.isArray(variant.missingKeywords)
    && variant.missingKeywords.every((keyword) => typeof keyword === "string")
    && (variant.savedResumeId === undefined || typeof variant.savedResumeId === "string")
    && (variant.resume === undefined || ResumeSchema.safeParse(variant.resume).success);
}
function isAccountJobDescription(value: unknown): value is AccountJobDescription {
  return typeof value === "object" && value !== null
    && "id" in value && typeof value.id === "string"
    && "title" in value && (typeof value.title === "string" || value.title === null)
    && "company" in value && (typeof value.company === "string" || value.company === null)
    && "location" in value && (typeof value.location === "string" || value.location === null)
    && "experience" in value && (typeof value.experience === "string" || value.experience === null)
    && "content" in value && typeof value.content === "string"
    && "createdAt" in value && typeof value.createdAt === "string";
}
const skillStatusLabels: Record<SkillMatchStatus, string> = {
  verified_match: "Verified",
  partial_match: "Partial",
  needs_confirmation: "Confirm import",
  related_skill: "Related",
  missing: "Missing"
};
const skillStatusStyles: Record<SkillMatchStatus, string> = {
  verified_match: "bg-[#edf7ef] text-green",
  partial_match: "bg-blue-50 text-blue-700",
  needs_confirmation: "bg-violet-50 text-violet-700",
  related_skill: "bg-amber-50 text-amber-700",
  missing: "bg-rose-50 text-rose-700"
};
function Field({ label, value, onChange, placeholder = "", type = "text" }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string;
}) {
  return <label className="block text-xs font-semibold text-ink">{label}
    <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}
      className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-green focus:ring-2 focus:ring-green/10" />
  </label>;
}

function ListField({ label, values, onChange, placeholder = "" }: {
  label: string; values: string[]; onChange: (values: string[]) => void; placeholder?: string;
}) {
  return <label className="block text-xs font-semibold text-ink">{label}
    <textarea value={values.join("\n")} onChange={(event) => onChange(event.target.value.split("\n").filter((line) => line.length > 0))}
      placeholder={placeholder} className="mt-1.5 min-h-16 w-full resize-y rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green" />
  </label>;
}

export default function Home({ initialResume, initialJobDescription, resumeId, initialTemplate, initialVariantGroupId }: {
  initialResume?: Resume;
  initialJobDescription?: string;
  resumeId?: string;
  initialTemplate?: string;
  initialVariantGroupId?: string;
}) {
  const [resume, setResume] = useState<Resume>(initialResume ?? emptyResume);
  const [jobDescription, setJobDescription] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [experienceRequirements, setExperienceRequirements] = useState("");
  const [savedJobDescriptions, setSavedJobDescriptions] = useState<SavedJobDescription[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [generatedVariants, setGeneratedVariants] = useState<GeneratedVariant[]>([]);
  const [activeVariantId, setActiveVariantId] = useState("");
  const [isEditingGeneratedVersion, setIsEditingGeneratedVersion] = useState(false);
  const [autoUpgradeRevision, setAutoUpgradeRevision] = useState(0);
  const [sourceAtsScore, setSourceAtsScore] = useState<number | null>(null);
  const [template, setTemplate] = useState(() => getResumeTemplate(initialTemplate).id);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);
  const [templateQuery, setTemplateQuery] = useState("");
  const [templateFilter, setTemplateFilter] = useState<TemplateFilterId>("all");
  const [templateSort, setTemplateSort] = useState<TemplateSortId>("popular");
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [paperSize, setPaperSize] = useState<"A4" | "Letter">("Letter");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [modal, setModal] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showAccountSavePrompt, setShowAccountSavePrompt] = useState(false);
  const [showEditor, setShowEditor] = useState(true);
  const [savedId, setSavedId] = useState(resumeId);
  const [pendingImport, setPendingImport] = useState<ResumeImportResult | null>(null);
  const [reviewingImport, setReviewingImport] = useState(false);
  const [resumeBeforeImport, setResumeBeforeImport] = useState<Resume | null>(null);
  const [importStage, setImportStage] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<Record<string, boolean>>({});
  const [skillEvidence, setSkillEvidence] = useState<Record<string, string>>({});
  const [skillProjects, setSkillProjects] = useState<Record<string, string>>({});
  const [addedSkills, setAddedSkills] = useState<Record<string, boolean>>({});
  const [draggedSection, setDraggedSection] = useState<string | null>(null);
  const [editingMode, setEditingMode] = useState<EditingMode>("manual");
  const [aiBaselineResume, setAiBaselineResume] = useState<Resume | null>(null);
  const [pendingAIResume, setPendingAIResume] = useState<Resume | null>(null);
  const [optimizationSource, setOptimizationSource] = useState<"ai" | "rules" | null>(null);
  const [aiFieldDecisions, setAIFieldDecisions] = useState<Partial<Record<AIEditableField, "applied" | "rejected">>>({});
  const [aiFieldDrafts, setAIFieldDrafts] = useState<Partial<Record<AIEditableField, string>>>({});
  const [editingAIField, setEditingAIField] = useState<AIEditableField | null>(null);
  const [aiAssistSource, setAIAssistSource] = useState("");
  const [aiAssistInstruction, setAIAssistInstruction] = useState("Make this more professional while preserving its facts.");
  const [aiAssistPath, setAIAssistPath] = useState("summary");
  const [aiAssistSuggestions, setAIAssistSuggestions] = useState<string[]>([]);
  const [aiAssistDrafts, setAIAssistDrafts] = useState<Record<number, string>>({});
  const undoHistory = useRef<Resume[]>([]);
  const redoHistory = useRef<Resume[]>([]);
  const resumeHistoryCurrent = useRef(resume);
  const autoUpgradeStartedRevision = useRef(0);
  const [, setHistoryRevision] = useState(0);

  useEffect(() => {
    if (JSON.stringify(resumeHistoryCurrent.current) === JSON.stringify(resume)) return;
    undoHistory.current.push(resumeHistoryCurrent.current);
    if (undoHistory.current.length > 50) undoHistory.current.shift();
    redoHistory.current = [];
    resumeHistoryCurrent.current = resume;
    setHistoryRevision((revision) => revision + 1);
  }, [resume]);

  function undoResumeEdit() {
    const previous = undoHistory.current.pop();
    if (!previous) return;
    redoHistory.current.push(resumeHistoryCurrent.current);
    resumeHistoryCurrent.current = previous;
    setResume(previous);
    setHistoryRevision((revision) => revision + 1);
    setSaved(false);
  }

  function redoResumeEdit() {
    const next = redoHistory.current.pop();
    if (!next) return;
    undoHistory.current.push(resumeHistoryCurrent.current);
    resumeHistoryCurrent.current = next;
    setResume(next);
    setHistoryRevision((revision) => revision + 1);
    setSaved(false);
  }

  function reorderResumeSection(source: string, target: string) {
    if (!source || source === target) return;
    const order = normalizeSectionOrder(selectedTemplate, resume.sectionOrder);
    const sourceIndex = order.indexOf(source as ResumeTemplate["sectionOrder"][number]);
    const targetIndex = order.indexOf(target as ResumeTemplate["sectionOrder"][number]);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const next = [...order];
    next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, source as ResumeTemplate["sectionOrder"][number]);
    setResume((current) => ({ ...current, sectionOrder: next }));
    setSaved(false);
  }

  function shiftResumeSection(section: string, offset: number) {
    const order = normalizeSectionOrder(selectedTemplate, resume.sectionOrder);
    const index = order.indexOf(section as ResumeTemplate["sectionOrder"][number]);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= order.length) return;
    reorderResumeSection(section, order[target]);
  }

  function getResumeTextAtPath(sourceResume: Resume, path: string): string {
    const [section, first, field, second] = path.split(":");
    if (section === "summary") return sourceResume.summary;
    if (section === "personal") return sourceResume.personal[first as keyof Resume["personal"]] ?? "";
    if (section === "experience") {
      const item = sourceResume.experience[Number(first)];
      if (!item) return "";
      if (field === "role") return item.role;
      if (field === "bullet") return [...item.bullets, ...item.responsibilities, ...item.achievements][Number(second)] ?? "";
      if (field === "dates") return [item.startDate, item.endDate].filter(Boolean).join(" – ");
      if (field === "company" || field === "location") return item[field];
      if (field === "technologies") return item.technologies.join(", ");
    }
    if (section === "project") {
      const item = sourceResume.projects[Number(first)];
      if (!item) return "";
      if (field === "bullet") return [...item.responsibilities, ...item.achievements][Number(second)] ?? "";
      if (field === "description" || field === "name" || field === "tech") return item[field];
    }
    if (section === "internship") {
      const item = sourceResume.internships[Number(first)];
      if (!item) return "";
      if (field === "bullet") return [...item.responsibilities, ...item.outcomes][Number(second)] ?? "";
      if (field === "position" || field === "organization" || field === "duration") return item[field];
    }
    if (section === "skills") return sourceResume.skills[first as keyof Resume["skills"]].join(", ");
    if (section === "education") {
      const item = sourceResume.education[Number(first)];
      if (field === "achievement") return item?.academicAchievements[Number(second)] ?? "";
      return item?.institution ?? "";
    }
    if (section === "certification") {
      const item = sourceResume.certifications[Number(first)];
      return item ? [item.name, item.issuer, item.year || item.date, item.credentialUrl].filter(Boolean).join(" | ") : "";
    }
    if (section === "list") return sourceResume[first as "achievements" | "awards" | "publications" | "volunteerExperience" | "leadership" | "additionalInformation"]?.[Number(field)] ?? "";
    if (section === "languages") return sourceResume.languages.join(", ");
    if (section === "custom") {
      const item = sourceResume.customSections[Number(first)];
      if (field === "heading") return item?.heading ?? "";
      if (field === "content") return item?.content[Number(second)] ?? "";
    }
    return "";
  }

  function replaceResumeText(path: string, text: string) {
    const [section, first, field, second] = path.split(":");
    setResume((current) => {
      if (section === "summary") return { ...current, summary: text };
      if (section === "personal") return {
        ...current,
        personal: { ...current.personal, [first]: text }
      };
      if (section === "experience") {
        const index = Number(first);
        const experience = current.experience.map((item, itemIndex) => {
          if (itemIndex !== index) return item;
          if (field === "role") return { ...item, role: text };
          if (field === "company" || field === "location") return { ...item, [field]: text };
          if (field === "dates") {
            const [startDate = "", ...endDate] = text.split(/\s+[–-]\s+/);
            return { ...item, startDate: startDate.trim(), endDate: endDate.join(" – ").trim() };
          }
          if (field === "technologies") return { ...item, technologies: text.split(",").map((value) => value.trim()).filter(Boolean) };
          if (field === "bullet") {
            const bulletIndex = Number(second);
            if (bulletIndex < item.bullets.length) return { ...item, bullets: item.bullets.map((bullet, i) => i === bulletIndex ? text : bullet) };
            const responsibilityIndex = bulletIndex - item.bullets.length;
            if (responsibilityIndex < item.responsibilities.length) return { ...item, responsibilities: item.responsibilities.map((bullet, i) => i === responsibilityIndex ? text : bullet) };
            const achievementIndex = responsibilityIndex - item.responsibilities.length;
            return { ...item, achievements: item.achievements.map((bullet, i) => i === achievementIndex ? text : bullet) };
          }
          return item;
        });
        return { ...current, experience };
      }
      if (section === "project") return {
        ...current,
        projects: current.projects.map((project, index) => {
          if (index !== Number(first)) return project;
          if (field === "bullet") {
            const bulletIndex = Number(second);
            if (bulletIndex < project.responsibilities.length) return { ...project, responsibilities: project.responsibilities.map((line, i) => i === bulletIndex ? text : line) };
            const achievementIndex = bulletIndex - project.responsibilities.length;
            return { ...project, achievements: project.achievements.map((line, i) => i === achievementIndex ? text : line) };
          }
          if (field === "description" || field === "name" || field === "tech") return { ...project, [field]: text };
          return project;
        })
      };
      if (section === "internship") return {
        ...current,
        internships: current.internships.map((internship, index) => {
          if (index !== Number(first)) return internship;
          if (field === "bullet") {
            const bulletIndex = Number(second);
            if (bulletIndex < internship.responsibilities.length) return { ...internship, responsibilities: internship.responsibilities.map((line, i) => i === bulletIndex ? text : line) };
            const outcomeIndex = bulletIndex - internship.responsibilities.length;
            return { ...internship, outcomes: internship.outcomes.map((line, i) => i === outcomeIndex ? text : line) };
          }
          if (field === "technologies") return { ...internship, technologies: text.split(",").map((value) => value.trim()).filter(Boolean) };
          if (field === "position" || field === "organization" || field === "duration") return { ...internship, [field]: text };
          return internship;
        })
      };
      if (section === "skills") return {
        ...current,
        skills: { ...current.skills, [first]: text.split(",").map((value) => value.trim()).filter(Boolean) }
      };
      if (section === "education") return {
        ...current,
        education: current.education.map((item, index) => {
          if (index !== Number(first)) return item;
          if (field === "achievement") return {
            ...item,
            academicAchievements: item.academicAchievements.map((achievement, achievementIndex) => achievementIndex === Number(second) ? text : achievement)
          };
          return { ...item, institution: text };
        })
      };
      if (section === "certification") {
        const [name = "", issuer = "", year = "", credentialUrl = ""] = text.split("|").map((value) => value.trim());
        return { ...current, certifications: current.certifications.map((item, index) => index === Number(first)
          ? { ...item, name, issuer, year: /^\d{4}$/.test(year) ? year : item.year, date: /^\d{4}$/.test(year) ? item.date : year, credentialUrl }
          : item) };
      }
      if (section === "list") {
        const listKey = first as "achievements" | "awards" | "publications" | "volunteerExperience" | "leadership" | "additionalInformation";
        return { ...current, [listKey]: current[listKey].map((line, index) => index === Number(field) ? text : line) };
      }
      if (section === "languages") return { ...current, languages: text.split(",").map((value) => value.trim()).filter(Boolean) };
      if (section === "custom") return {
        ...current,
        customSections: current.customSections.map((custom, index) => {
          if (index !== Number(first)) return custom;
          if (field === "heading") return { ...custom, heading: text };
          if (field === "content") return { ...custom, content: custom.content.map((line, lineIndex) => lineIndex === Number(second) ? text : line) };
          return custom;
        })
      };
      return current;
    });
    setSaved(false);
  }

  async function generateAIAutoEdit() {
    if (jobDescription.trim().length < 30) {
      setNotice("Add and analyze a job description before requesting an AI edit.");
      return;
    }
    if (!hasResumeDetails) {
      setNotice("Add or import resume information before requesting an AI edit.");
      return;
    }
    if (reviewingImport) {
      setNotice("Confirm the imported profile before generating AI suggestions.");
      return;
    }
    setBusy("ai-edit");
    setNotice("");
    try {
      const response = await fetch("/api/resume/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate an AI edit.");
      const suggestion = ResumeSchema.safeParse(data.resume);
      if (!suggestion.success) throw new Error("AI returned resume content in an invalid format.");
      setAiBaselineResume(resume);
      setPendingAIResume(suggestion.data);
      setAIFieldDecisions({});
      setAIFieldDrafts({});
      setEditingAIField(null);
      setEditingMode("auto");
      const source = data.optimizationSource === "ai" ? "ai" : "rules";
      setOptimizationSource(source);
      setNotice(data.optimizationWarning || "Review the original and suggested content below. Nothing changes in the resume until you apply a suggestion.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not generate an AI edit.");
    } finally {
      setBusy("");
    }
  }

  function applyAIField(field: AIEditableField) {
    if (!pendingAIResume) return;
    let value: unknown = pendingAIResume[field];
    if (aiFieldDrafts[field] !== undefined) {
      try {
        value = field === "summary" ? aiFieldDrafts[field] : JSON.parse(aiFieldDrafts[field]);
      } catch {
        setNotice("The edited suggestion is not valid JSON. Correct it before applying.");
        return;
      }
    }
    const validated = ResumeSchema.safeParse({ ...resume, [field]: value });
    if (!validated.success) {
      setNotice(`The edited ${aiEditableFieldLabels[field].toLowerCase()} suggestion is invalid.`);
      return;
    }
    setResume(validated.data);
    setAIFieldDecisions((current) => ({ ...current, [field]: "applied" }));
    setEditingAIField(null);
    setSaved(false);
    setNotice(`${aiEditableFieldLabels[field]} suggestion applied. Review the live preview.`);
  }

  function applyAllAIChanges() {
    if (!pendingAIResume || !aiBaselineResume) return;
    const next = { ...resume } as Resume;
    for (const field of aiEditableFields) {
      if (aiFieldDecisions[field] !== "rejected" && JSON.stringify(aiBaselineResume[field]) !== JSON.stringify(pendingAIResume[field])) {
        let value: unknown = pendingAIResume[field];
        if (aiFieldDrafts[field] !== undefined) {
          try {
            value = field === "summary" ? aiFieldDrafts[field] : JSON.parse(aiFieldDrafts[field]);
          } catch {
            setNotice(`The edited ${aiEditableFieldLabels[field].toLowerCase()} suggestion is not valid JSON. Correct it or apply suggestions individually.`);
            return;
          }
        }
        Object.assign(next, { [field]: value });
      }
    }
    const validated = ResumeSchema.safeParse(next);
    if (!validated.success) {
      setNotice("AI suggestions could not be applied because the combined resume data is invalid.");
      return;
    }
    setResume(validated.data);
    setAIFieldDecisions((current) => Object.fromEntries(aiEditableFields.map((field) => [field, current[field] === "rejected" ? "rejected" : "applied"])));
    setSaved(false);
    setNotice("All AI suggestions were applied. Review your resume before exporting.");
  }

  function rejectAllAIChanges() {
    setPendingAIResume(null);
    setAiBaselineResume(null);
    setAIFieldDecisions({});
    setAIFieldDrafts({});
    setNotice("All pending AI suggestions were rejected. Your resume was not changed.");
  }

  async function requestAIAssist() {
    if (!aiAssistSource.trim()) {
      setNotice("Select a resume section and provide the text you want AI to improve.");
      return;
    }
    setBusy("ai-assist");
    setNotice("");
    try {
      const response = await fetch("/api/resume/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: aiAssistSource,
          instruction: aiAssistInstruction,
          jobTitle: analysis?.jobTitle || jobTitle,
          jobDescription
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate AI assistance.");
      if (!Array.isArray(data.suggestions) || !data.suggestions.every((suggestion: unknown) => typeof suggestion === "string")) {
        throw new Error("AI returned suggestions in an invalid format.");
      }
      setAIAssistSuggestions(data.suggestions);
      setAIAssistDrafts({});
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not generate AI assistance.");
    } finally {
      setBusy("");
    }
  }

  function chooseAIAssistTarget(path: string) {
    setAIAssistPath(path);
    setAIAssistSource(getResumeTextAtPath(resume, path));
    setAIAssistSuggestions([]);
    setAIAssistDrafts({});
  }

  useEffect(() => {
    if (initialResume) {
      setResume(initialResume);
      setJobDescription(initialJobDescription ?? "");
      setSavedId(resumeId);
      setTemplate(getResumeTemplate(initialTemplate).id);
      return;
    }
    try {
      const savedResume = localStorage.getItem("forma-resume");
      const savedJD = localStorage.getItem("forma-jd");
      const savedTemplate = localStorage.getItem("forma-template");
      if (savedResume) setResume(JSON.parse(savedResume));
      if (savedJD) setJobDescription(savedJD);
      if (savedTemplate) setTemplate(getResumeTemplate(savedTemplate).id);
      const savedVariants = localStorage.getItem("forma-resume-variants");
      if (savedVariants) {
        const draft: unknown = JSON.parse(savedVariants);
        if (typeof draft === "object" && draft !== null) {
          const record = draft as Record<string, unknown>;
          const parsedResume = ResumeSchema.safeParse(record.resume);
          const variants = Array.isArray(record.variants) ? record.variants.filter(isGeneratedVariant) : [];
          if (parsedResume.success && variants.length >= 3 && variants.length <= 5) {
            setResume(parsedResume.data);
            setGeneratedVariants(variants);
            setActiveVariantId(typeof record.activeTemplateId === "string" ? record.activeTemplateId : variants[0].templateId);
            setJobDescription(typeof record.jobDescription === "string" ? record.jobDescription : savedJD ?? "");
            setTemplate(getResumeTemplate(typeof record.activeTemplateId === "string" ? record.activeTemplateId : savedTemplate).id);
            if (typeof record.jobTitle === "string") setJobTitle(record.jobTitle);
            if (typeof record.company === "string") setCompany(record.company);
            if (typeof record.jobLocation === "string") setJobLocation(record.jobLocation);
            if (typeof record.sourceAtsScore === "number") setSourceAtsScore(record.sourceAtsScore);
          }
        }
      }
    } catch { setNotice("Saved draft could not be loaded."); }
  }, [initialJobDescription, initialResume, initialTemplate, resumeId]);

  useEffect(() => {
    if (!initialVariantGroupId) return;
    const groupId = initialVariantGroupId;
    let active = true;
    async function loadVariants() {
      try {
        const response = await fetch(`/api/resumes?groupId=${encodeURIComponent(groupId)}`);
        if (!response.ok) throw new Error("Could not load this resume version history.");
        const data = await response.json();
        if (!Array.isArray(data.variants)) throw new Error("The saved version history has an invalid format.");
        const variants: GeneratedVariant[] = data.variants.map((item: {
          id: string;
          title: string;
          template: string;
          atsScore: number;
          data: Resume;
        }) => {
          const variantResume = ResumeSchema.parse(item.data);
          const score = analyzeATS(variantResume, initialJobDescription ?? "");
          const selectedTemplate = getResumeTemplate(item.template);
          return {
            templateId: selectedTemplate.id,
            name: selectedTemplate.name,
            category: selectedTemplate.category,
            careerLevel: selectedTemplate.careerLevel,
            compatibility: selectedTemplate.atsCompatibility,
            recommendationReason: item.title,
            atsScore: Number.isInteger(item.atsScore) ? item.atsScore : score.score,
            matchedKeywords: score.matchedKeywords,
            missingKeywords: score.missingKeywords,
            savedResumeId: item.id,
            resume: variantResume
          };
        });
        if (active) {
          setGeneratedVariants(variants);
          const currentVersion = variants.find((variant) => variant.savedResumeId === resumeId);
          if (currentVersion) setActiveVariantId(currentVersion.templateId);
        }
      } catch (error) {
        console.error("Could not load saved resume versions", error);
        if (active) setNotice(error instanceof Error ? error.message : "Could not load this resume version history.");
      }
    }
    void loadVariants();
    return () => { active = false; };
  }, [initialJobDescription, initialVariantGroupId, resumeId]);

  useEffect(() => {
    if (!activeVariantId || !isEditingGeneratedVersion) return;
    setGeneratedVariants((current) => current.map((variant) =>
      variant.templateId === activeVariantId ? { ...variant, resume } : variant
    ));
  }, [activeVariantId, isEditingGeneratedVersion, resume]);

  function chooseTemplate(templateId: string, activateGeneratedVersion = false) {
    const selected = getResumeTemplate(templateId);
    setTemplate(selected.id);
    setActiveVariantId(generatedVariants.some((variant) => variant.templateId === selected.id) ? selected.id : "");
    setIsEditingGeneratedVersion(activateGeneratedVersion && generatedVariants.some((variant) => variant.templateId === selected.id));
    setSaved(false);
    try {
      localStorage.setItem("forma-template", selected.id);
      setNotice("");
    } catch (error) {
      console.error("Could not save the selected template on this device", error);
      setNotice("Template selected for this session, but could not be saved on this device.");
    }
    setShowTemplateGallery(false);
  }

  function persistVariantDraft(
    variants: GeneratedVariant[],
    draftResume: Resume,
    draftJobDescription: string,
    activeTemplateId: string,
    originalScore: number | null
  ) {
    localStorage.setItem("forma-resume", JSON.stringify(draftResume));
    localStorage.setItem("forma-jd", draftJobDescription);
    localStorage.setItem("forma-template", activeTemplateId);
    localStorage.setItem("forma-resume-variants", JSON.stringify({
      resume: draftResume,
      jobDescription: draftJobDescription,
      jobTitle: analysis?.jobTitle || jobTitle,
      company: analysis?.company || company,
      jobLocation: analysis?.location || jobLocation,
      activeTemplateId,
      sourceAtsScore: originalScore,
      variants
    }));
  }

  function clearVariantDraft() {
    try {
      localStorage.removeItem("forma-resume-variants");
    } catch (error) {
      console.error("Could not clear the outdated local version draft", error);
    }
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        localStorage.setItem("forma-resume", JSON.stringify(resume));
        localStorage.setItem("forma-jd", jobDescription);
        localStorage.setItem("forma-template", template);
        if (generatedVariants.length >= 3) {
          persistVariantDraft(generatedVariants, resume, jobDescription, template, sourceAtsScore);
        } else {
          clearVariantDraft();
        }
      } catch (error) {
        console.error("Could not autosave the resume draft on this device", error);
        setNotice("Autosave could not write to this device. Use Save draft or sign in to keep your work.");
      }
    }, 600);
    return () => window.clearTimeout(timeout);
  }, [activeVariantId, analysis, company, generatedVariants, jobDescription, jobLocation, jobTitle, resume, sourceAtsScore, template]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("forma-jd-library");
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error("Saved job descriptions have an invalid format.");
      const valid = parsed.filter((item): item is SavedJobDescription =>
        Boolean(item)
        && typeof item.id === "string"
        && typeof item.jobTitle === "string"
        && typeof item.company === "string"
        && typeof item.location === "string"
        && typeof item.experience === "string"
        && typeof item.description === "string"
        && typeof item.savedAt === "string"
      );
      setSavedJobDescriptions(valid.slice(0, 20));
    } catch (error) {
      console.error("Could not load saved job descriptions", error);
      setNotice("Saved job descriptions could not be loaded.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAccountJobDescriptions() {
      try {
        const response = await fetch("/api/job-descriptions");
        if (response.status === 401) return;
        if (!response.ok) throw new Error("Could not load job descriptions from your account.");
        const data = await response.json();
        if (!Array.isArray(data.jobDescriptions)) throw new Error("The account returned an invalid saved job list.");
        const accountJobs: SavedJobDescription[] = data.jobDescriptions
          .filter(isAccountJobDescription)
          .map((item: AccountJobDescription) => ({
            id: item.id,
            jobTitle: item.title || "Untitled role",
            company: item.company || "",
            location: item.location || "",
            experience: item.experience || "",
            description: item.content,
            savedAt: item.createdAt
          }));
        if (active) {
          setSavedJobDescriptions((current) => {
            const existing = new Set(current.map((item) => item.id));
            const merged = [...current, ...accountJobs.filter((item) => !existing.has(item.id))].slice(0, 20);
            try {
              localStorage.setItem("forma-jd-library", JSON.stringify(merged));
            } catch (error) {
              console.error("Could not cache account job descriptions on this device", error);
            }
            return merged;
          });
        }
      } catch (error) {
        console.error("Could not load account job descriptions", error);
        if (active) setNotice("Could not load saved job descriptions from your account. Device-saved descriptions remain available.");
      }
    }

    void loadAccountJobDescriptions();
    return () => { active = false; };
  }, []);

  const ats = useMemo(() => analyzeATS(resume, jobDescription), [resume, jobDescription]);
  const recommendationContext = useMemo(() => [
    jobTitle,
    jobDescription,
    ...Object.values(resume.skills).flat(),
    ...resume.experience.flatMap((item) => [item.role, item.company, ...item.technologies]),
    ...resume.projects.flatMap((item) => [item.name, item.tech])
  ].filter(Boolean).join(" "), [jobDescription, jobTitle, resume]);
  const visibleTemplates = useMemo(() => {
    const query = templateQuery.trim().toLowerCase();
    const filtered = resumeTemplates.filter((item) => {
      if (!matchesTemplateFilter(item, templateFilter)) return false;
      if (!query) return true;
      return [
        item.name, item.category, item.careerLevel, item.industry, item.description,
        item.layoutName, ...item.roles, ...item.tags
      ].join(" ").toLowerCase().includes(query);
    });
    const score = (item: ResumeTemplate) => getTemplateRecommendationScore(item, recommendationContext);
    return filtered.sort((a, b) => {
      if (templateSort === "recommended") return score(b) - score(a) || a.releaseOrder - b.releaseOrder;
      if (templateSort === "ats") return a.atsCompatibility.localeCompare(b.atsCompatibility) || a.name.localeCompare(b.name);
      if (templateSort === "recent") return b.releaseOrder - a.releaseOrder;
      if (templateSort === "alphabetical") return a.name.localeCompare(b.name);
      return a.releaseOrder - b.releaseOrder;
    });
  }, [recommendationContext, templateFilter, templateQuery, templateSort]);
  const selectedTemplate = getResumeTemplate(template);
  const signInCallbackUrl = savedId ? `/builder/${savedId}` : "/builder/new";
  const previewTemplate = previewTemplateId ? getResumeTemplate(previewTemplateId) : null;
  const hasResumeDetails = Boolean(
    resume.personal.name || resume.summary || resume.experience.length || resume.education.length ||
    resume.projects.length || Object.values(resume.skills).some((skills) => skills.length)
  );
  useEffect(() => {
    if (
      !autoUpgradeRevision ||
      autoUpgradeStartedRevision.current === autoUpgradeRevision ||
      !analysis ||
      !hasResumeDetails ||
      reviewingImport ||
      busy
    ) return;
    autoUpgradeStartedRevision.current = autoUpgradeRevision;
    void generateResumeVariants();
  }, [analysis, autoUpgradeRevision, busy, hasResumeDetails, reviewingImport]);
  const aiFieldChanges = useMemo(() => {
    if (!pendingAIResume || !aiBaselineResume) return [];
    return aiEditableFields
      .filter((field) => JSON.stringify(aiBaselineResume[field]) !== JSON.stringify(pendingAIResume[field]))
      .map((field) => ({
        field,
        original: aiBaselineResume[field],
        suggestion: pendingAIResume[field]
      }));
  }, [aiBaselineResume, pendingAIResume]);
  const aiAssistTargets = useMemo(() => [
    { path: "summary", label: "Professional summary" },
    ...resume.experience.flatMap((item, index) => [
      { path: `experience:${index}:role`, label: `Experience ${index + 1} — role` },
      ...[...item.bullets, ...item.responsibilities, ...item.achievements].map((_, bulletIndex) => ({
        path: `experience:${index}:bullet:${bulletIndex}`,
        label: `Experience ${index + 1} — bullet ${bulletIndex + 1}`
      }))
    ]),
    ...resume.projects.map((project, index) => ({ path: `project:${index}:description`, label: `Project ${index + 1} — ${project.name || "description"}` })),
    ...resume.internships.flatMap((internship, index) => internship.responsibilities.map((_, lineIndex) => ({
      path: `internship:${index}:bullet:${lineIndex}`,
      label: `Internship ${index + 1} — bullet ${lineIndex + 1}`
    }))),
    ...resume.customSections.flatMap((section, index) => section.content.map((_, lineIndex) => ({
      path: `custom:${index}:content:${lineIndex}`,
      label: `${section.heading} — item ${lineIndex + 1}`
    })))
  ], [resume]);
  function updatePersonal(key: keyof Resume["personal"], value: string) {
    setResume((current) => ({ ...current, personal: { ...current.personal, [key]: value } }));
  }
  function updateExperience(index: number, patch: Partial<Resume["experience"][number]>) {
    setResume((current) => ({ ...current, experience: current.experience.map((item, i) => i === index ? { ...item, ...patch } : item) }));
  }
  async function analyzeJD() {
    setBusy("analyze"); setNotice("");
    try {
      const response = await fetch("/api/jd/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: jobDescription, jobTitle, company, location: jobLocation, experience: experienceRequirements })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setAnalysis(data);
      setAutoUpgradeRevision((revision) => revision + 1);
      setGeneratedVariants([]);
      setActiveVariantId("");
      setSourceAtsScore(null);
      clearVariantDraft();
      setSelectedSkills({});
      setSkillEvidence({});
      setSkillProjects({});
      setAddedSkills({});
      setJobTitle(data.jobTitle || jobTitle);
      setCompany(data.company || company);
      setJobLocation(data.location || jobLocation);
      setExperienceRequirements(data.experience || experienceRequirements);
      if (!reviewingImport) {
        const supportedSkills = data.requirements
          .filter(isSkillRequirement)
          .map((requirement: JDRequirement) => ({ keyword: requirement.keyword, category: requirement.category }));
        setResume((current) => addVerifiedRequirements(current, supportedSkills));
      }
      setNotice(data.analysisWarning || (hasResumeDetails
        ? "Job description analyzed. Preparing a factual, ATS-focused resume upgrade for your review."
        : "Job description analyzed. Add or upload your resume to prepare an automatic upgrade."));
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not analyze the job description."); }
    finally { setBusy(""); }
  }
  async function uploadJobDescription(file?: File) {
    if (!file) return;
    setBusy("jd-upload"); setNotice("");
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/jd/parse", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not read the job-description file.");
      if (typeof data.text !== "string" || !data.text.trim()) throw new Error("No readable job-description text was found.");
      setJobDescription(data.text);
      setJobTitle("");
      setCompany("");
      setJobLocation("");
      setExperienceRequirements("");
      setAnalysis(null);
      setSelectedSkills({});
      setSkillEvidence({});
      setSkillProjects({});
      setAddedSkills({});
      setNotice(`Loaded ${file.name}${data.usedOCR ? " using OCR" : ""}. Review the text, then analyze it.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not read the job-description file.");
    } finally {
      setBusy("");
    }
  }
  function loadSavedJobDescription(id: string) {
    const saved = savedJobDescriptions.find((item) => item.id === id);
    if (!saved) return;
    setJobDescription(saved.description);
    setJobTitle(saved.jobTitle);
    setCompany(saved.company);
    setJobLocation(saved.location);
    setExperienceRequirements(saved.experience);
    setAnalysis(null);
    setSelectedSkills({});
    setSkillEvidence({});
    setSkillProjects({});
    setAddedSkills({});
    setNotice("Saved job description loaded. Analyze it to refresh the requirement matches.");
  }
  async function saveJobDescription() {
    if (jobDescription.trim().length < 30) {
      setNotice("Add a complete job description before saving it.");
      return;
    }

    const saved: SavedJobDescription = {
      id: crypto.randomUUID(),
      jobTitle: jobTitle.trim() || analysis?.jobTitle || "Untitled role",
      company: company.trim(),
      location: jobLocation.trim(),
      experience: experienceRequirements.trim(),
      description: jobDescription.trim(),
      savedAt: new Date().toISOString()
    };
    const updated = [saved, ...savedJobDescriptions].slice(0, 20);
    try {
      localStorage.setItem("forma-jd-library", JSON.stringify(updated));
      setSavedJobDescriptions(updated);
    } catch (error) {
      console.error("Could not save this job description on the device", error);
      setNotice("This job description could not be saved on this device.");
      return;
    }

    setBusy("save-jd");
    let syncMessage = "";
    try {
      const response = await fetch("/api/job-descriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: saved.jobTitle,
          company: saved.company,
          location: saved.location,
          experience: saved.experience,
          content: saved.description
        })
      });
      if (response.status === 401) {
        syncMessage = "Job description saved on this device. Sign in to sync it to your dashboard.";
      } else if (!response.ok) {
        const data = await response.json();
        syncMessage = `Saved on this device; account sync failed: ${data.error || "Could not save to your account."}`;
      } else {
        const data = await response.json();
        if (typeof data.id === "string") {
          const synced = updated.map((item) => item.id === saved.id ? { ...item, id: data.id } : item);
          setSavedJobDescriptions(synced);
          try {
            localStorage.setItem("forma-jd-library", JSON.stringify(synced));
          } catch (error) {
            console.error("Could not cache the account job description locally", error);
            syncMessage = "Job description saved to your account, but the device copy could not be updated.";
          }
        }
        if (!syncMessage) syncMessage = "Job description saved on this device and to your account.";
      }
    } catch (error) {
      console.error("Could not sync saved job description", error);
      syncMessage = "Job description saved on this device, but account sync failed. Check your connection and sign-in.";
    } finally {
      setBusy("");
    }
    setNotice(syncMessage);
  }
  function updateSkillEvidence(keyword: string, details: string) {
    setSkillEvidence((current) => ({ ...current, [keyword]: details }));
  }
  async function applySelectedSkills() {
    const selected = questionMatches.filter((match) => selectedSkills[match.keyword]);
    if (selected.length === 0) {
      setNotice("Select the skills you genuinely have before adding them.");
      return;
    }

    const missingEvidence = selected.filter((match) => !skillEvidence[match.keyword]?.trim());
    if (missingEvidence.length > 0) {
      setNotice(`Add a real example for each selected skill: ${missingEvidence.map((match) => match.keyword).join(", ")}.`);
      return;
    }

    const confirmedRequirements: ConfirmedRequirement[] = [];
    for (const match of selected) {
      const requirement = analysis?.requirements.find((item) => item.keyword === match.keyword);
      if (!requirement || !isSkillRequirement(requirement)) {
        setNotice(`Could not find a skill category for ${match.keyword}. Reanalyze the job description.`);
        return;
      }
      confirmedRequirements.push({
        keyword: match.keyword,
        details: skillEvidence[match.keyword]?.trim() ?? "",
        category: resumeSkillCategoryForJD(requirement.category),
        ...(skillProjects[match.keyword] !== undefined && skillProjects[match.keyword] !== ""
          ? { projectIndex: Number(skillProjects[match.keyword]) }
          : {})
      });
    }

    const updatedResume = applyConfirmedRequirements(resume, confirmedRequirements);
    setResume(updatedResume);
    if (pendingImport && !reviewingImport) {
      setPendingImport((current) => {
        if (!current) return current;
        const confirmedResume = applyConfirmedRequirements(current.profile.confirmedResume, confirmedRequirements);
        return {
          ...current,
          resume: confirmedResume,
          profile: { ...current.profile, confirmedResume }
        };
      });
    }
    try {
      localStorage.setItem("forma-resume", JSON.stringify(updatedResume));
      localStorage.setItem("forma-jd", jobDescription);
    } catch (error) {
      console.error("Could not save confirmed skills on this device", error);
      setNotice("Skills were added to the current resume, but could not be saved on this device. Use Save draft and try again.");
      return;
    }

    if (savedId) {
      try {
        const response = await fetch("/api/resumes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: savedId,
            resume: updatedResume,
            jobDescription,
            template,
            title: `${updatedResume.personal.name || "Untitled"} Resume`
          })
        });
        if (response.ok) {
          const result = await response.json();
          setSavedId(result.id);
          setShowAccountSavePrompt(false);
        } else if (response.status !== 401) {
          const result = await response.json();
          throw new Error(result.error || "Could not sync confirmed skills to your account.");
        }
      } catch (error) {
        console.error("Could not sync confirmed skills to the account", error);
        setNotice("Skills were added and saved on this device, but account sync failed. Use Save draft to retry.");
        return;
      }
    }
    setSelectedSkills({});
    setSkillProjects({});
    setAddedSkills((current) => {
      const next = { ...current };
      for (const match of selected) next[match.keyword] = true;
      return next;
    });
    const linkedProjects = confirmedRequirements.filter((requirement) => requirement.projectIndex !== undefined).length;
    setNotice(`${selected.length} confirmed ${selected.length === 1 ? "skill was" : "skills were"} added to the resume${linkedProjects ? ` and linked to ${linkedProjects} ${linkedProjects === 1 ? "project" : "projects"}` : ""}. Review the preview before exporting.`);
  }
  function toggleAllUnverifiedSkills() {
    const selectAll = questionMatches.some((match) => !selectedSkills[match.keyword]);
    setSelectedSkills((current) => questionMatches.reduce(
      (next, match) => ({ ...next, [match.keyword]: selectAll }),
      current
    ));
    setNotice("");
  }
  async function uploadResume(file?: File) {
    if (!file) return;
    setBusy("upload"); setNotice("");
    setImportStage(`Uploading ${file.name}…`);
    const form = new FormData(); form.set("file", file);
    try {
      setImportStage("Reading the document, extracting sections, and validating the profile…");
      const response = await fetch("/api/resume/parse", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const parsed = ResumeImportResultSchema.safeParse(data);
      if (!parsed.success) throw new Error("Resume extraction returned an invalid profile. Your current resume has not been changed.");
      const imported = parsed.data;
      setPendingImport(imported);
      setReviewingImport(false);
      setResumeBeforeImport(null);
      setImportStage("Extraction complete. Review the original text and fields before using them.");
      setNotice(imported.persistenceWarning || "");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not import that resume."); }
    finally { setBusy(""); }
  }
  function reviewImport() {
    if (!pendingImport) return;
    setResumeBeforeImport(resume);
    setResume(pendingImport.profile.confirmedResume);
    setReviewingImport(true);
    setShowEditor(true);
    setNotice("Review and correct the extracted fields below. The previous working resume is kept until you confirm.");
  }
  function discardImport() {
    if (reviewingImport && resumeBeforeImport) setResume(resumeBeforeImport);
    setPendingImport(null);
    setReviewingImport(false);
    setResumeBeforeImport(null);
    setImportStage("");
    setNotice("");
  }
  async function confirmImport() {
    if (!pendingImport) return;
    setBusy("profile"); setNotice("");
    try {
      const confirmedResume = ResumeSchema.parse(resume);
      let version = pendingImport.profile.version + 1;
      if (pendingImport.persisted && pendingImport.profileId) {
        const response = await fetch("/api/resume/master-profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId: pendingImport.profileId, confirmedResume })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not save your Master Profile corrections.");
        version = data.version;
      } else {
        localStorage.setItem("forma-master-profile", JSON.stringify({
          ...pendingImport.profile,
          confirmedResume,
          confirmedAt: new Date().toISOString(),
          version
        }));
        localStorage.setItem("forma-resume", JSON.stringify(confirmedResume));
        localStorage.setItem("forma-jd", jobDescription);
        localStorage.setItem("forma-template", template);
        if (generatedVariants.length >= 3) {
          persistVariantDraft(generatedVariants, resume, jobDescription, template, sourceAtsScore);
        } else {
          clearVariantDraft();
        }
        setShowAccountSavePrompt(true);
      }
      setPendingImport(null);
      setReviewingImport(false);
      setResumeBeforeImport(null);
      setImportStage("Master Profile confirmed");
      setAutoUpgradeRevision((revision) => revision + 1);
      setNotice(pendingImport.persisted
        ? `Master Profile confirmed and saved as version ${version}. The original upload remains preserved.`
        : "Master Profile confirmed locally. Sign in to save the uploaded resume, edited resume, and chosen template to your account.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not confirm the extracted profile.");
    } finally {
      setBusy("");
    }
  }
  async function generateResumeVariants() {
    if (!analysis) {
      setNotice("Analyze the job description before generating tailored versions.");
      return;
    }
    if (reviewingImport) {
      setNotice("Confirm the imported profile before generating tailored versions.");
      return;
    }
    const originalAtsScore = analyzeATS(resume, jobDescription).score;
    setBusy("variants"); setNotice("");
    try {
      const response = await fetch("/api/resume/variants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription, jobTitle: analysis?.jobTitle || jobTitle, count: 4 })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const tailoredResume = ResumeSchema.safeParse(data.resume);
      if (!tailoredResume.success) throw new Error("The generator returned resume content in an invalid format.");
      if (!Array.isArray(data.variants) || data.variants.length < 3) throw new Error("The generator did not return at least three resume versions.");
      setAiBaselineResume(resume);
      setPendingAIResume(tailoredResume.data);
      setAIFieldDecisions({});
      setAIFieldDrafts({});
      setEditingAIField(null);
      setEditingMode("auto");
      const source = data.optimizationSource === "ai" ? "ai" : "rules";
      setOptimizationSource(source);
      const variants: GeneratedVariant[] = data.variants.map((variant: {
        templateId: string;
        name: string;
        category: string;
        careerLevel: string;
        compatibility: string;
        recommendationReason: string;
        ats: { score: number; matchedKeywords: string[]; missingKeywords: string[] };
      }) => ({
        templateId: variant.templateId,
        name: variant.name,
        category: variant.category,
        careerLevel: variant.careerLevel,
        compatibility: variant.compatibility,
        recommendationReason: variant.recommendationReason,
        atsScore: variant.ats.score,
        matchedKeywords: variant.ats.matchedKeywords,
        missingKeywords: variant.ats.missingKeywords,
        resume: tailoredResume.data
      }));
      setGeneratedVariants(variants);
      setActiveVariantId(variants[0].templateId);
      setIsEditingGeneratedVersion(false);
      setTemplate(variants[0].templateId);
      setSourceAtsScore(originalAtsScore);
      setSavedId(undefined);
      try {
        persistVariantDraft(variants, tailoredResume.data, jobDescription, variants[0].templateId, originalAtsScore);
        setNotice(data.optimizationWarning || "Four role-matched versions are ready. Review the suggested changes below; your current resume remains unchanged until you apply a suggestion or select a version.");
      } catch (error) {
        console.error("Could not save generated variants on this device", error);
        setNotice("Versions were generated, but this browser could not save the local draft. Keep this page open or sign in before leaving.");
      }
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not generate tailored resume versions."); }
    finally { setBusy(""); }
  }
  async function saveAllVariants() {
    if (generatedVariants.length < 3) return;
    setBusy("save-variants");
    setNotice("");
    let localDraftSaved = true;
    try {
      try {
        persistVariantDraft(generatedVariants, resume, jobDescription, template, sourceAtsScore);
      } catch (error) {
        localDraftSaved = false;
        console.error("Could not preserve the local version draft before account save", error);
      }
      const response = await fetch("/api/resumes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume,
          jobDescription,
          jobTitle: analysis?.jobTitle || jobTitle,
          company: analysis?.company || company,
          location: analysis?.location || jobLocation,
          variants: generatedVariants.map((variant) => ({
            templateId: variant.templateId,
            resume: variant.resume ?? resume
          }))
        })
      });
      const data = await response.json();
      if (response.status === 401) {
        setShowAccountSavePrompt(true);
        setNotice(localDraftSaved
          ? "Sign in to save all generated versions to your account."
          : "Sign-in is required, and this browser could not preserve the local draft. Keep this page open while signing in.");
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not save resume versions.");
      const savedByTemplate = new Map<string, { id: string; atsScore: number }>(
        data.variants.map((variant: { id: string; template: string; atsScore: number }) => [variant.template, variant])
      );
      setGeneratedVariants((current) => current.map((variant) => {
        const savedVariant = savedByTemplate.get(variant.templateId);
        return savedVariant
          ? { ...variant, savedResumeId: savedVariant.id, atsScore: savedVariant.atsScore }
          : variant;
      }));
      const activeSavedId = savedByTemplate.get(template)?.id;
      if (activeSavedId) setSavedId(activeSavedId);
      setShowAccountSavePrompt(false);
      setNotice(`Saved all ${data.variants.length} tailored resume versions to your account.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save resume versions.");
    } finally {
      setBusy("");
    }
  }
  async function saveResume() {
    try {
      const response = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: savedId, resume, jobDescription, template, title: `${resume.personal.name || "Untitled"} Resume` })
      });
      if (response.ok) {
        const result = await response.json();
        setSavedId(result.id);
        setShowAccountSavePrompt(false);
      } else if (response.status === 401) {
        setNotice("Saved on this device. Sign in to sync it to your dashboard.");
        setShowAccountSavePrompt(true);
      } else {
        const result = await response.json();
        throw new Error(result.error || "Could not save your resume.");
      }
      localStorage.setItem("forma-resume", JSON.stringify(resume));
      localStorage.setItem("forma-jd", jobDescription);
      localStorage.setItem("forma-template", template);
      if (generatedVariants.length >= 3) {
        persistVariantDraft(generatedVariants, resume, jobDescription, template, sourceAtsScore);
      } else {
        clearVariantDraft();
      }
      const items = JSON.parse(localStorage.getItem("forma-history") ?? "[]") as { name: string; score: number; savedAt: string }[];
      const item = { name: resume.personal.name || "Untitled resume", score: ats.score, savedAt: new Date().toISOString() };
      localStorage.setItem("forma-history", JSON.stringify([item, ...items.filter((entry) => entry.name !== item.name)].slice(0, 5)));
      setSaved(true); window.setTimeout(() => setSaved(false), 1800);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save your resume."); }
  }
  async function downloadDocx() {
    setBusy("export");
    try {
      const response = await fetch("/api/export/docx", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resume, template, jobTitle: analysis?.jobTitle || jobDescription.split(/\r?\n/).find((line) => line.trim()) || "" }) });
      if (!response.ok) { const result = await response.json(); throw new Error(result.error); }
      const blob = await response.blob();
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(blob);
      anchor.download = `${filenameBase()}.docx`;
      anchor.click(); URL.revokeObjectURL(anchor.href); setModal(false);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not export the Word document."); }
    finally { setBusy(""); }
  }
  async function downloadLatex() {
    setBusy("latex");
    try {
      const response = await fetch("/api/export/latex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume,
          template,
          jobTitle: analysis?.jobTitle || jobTitle
        })
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not export LaTeX source.");
      }
      const blob = await response.blob();
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(blob);
      anchor.download = `${filenameBase()}.tex`;
      anchor.click();
      URL.revokeObjectURL(anchor.href);
      setModal(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not export LaTeX source.");
    } finally {
      setBusy("");
    }
  }
  function printResume() {
    document.title = filenameBase();
    setModal(false);
    window.setTimeout(() => window.print(), 100);
  }
  function filenameBase() {
    const safePart = (value: string) => value.trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
    const title = analysis?.jobTitle || jobDescription.split(/\r?\n/).find((line) => line.trim()) || "";
    return [safePart(resume.personal.name || "Resume"), safePart(title), "Resume"].filter(Boolean).join("_");
  }

  const frequency = analysis?.skills ?? ats.keywordFrequency;
  const verifiedProfile = reviewingImport && resumeBeforeImport ? resumeBeforeImport : resume;
  const unconfirmedProfile = reviewingImport ? resume : pendingImport?.profile.originalResume;
  const requirements = analysis?.requirements ?? [];
  const skillRequirements = requirements.filter(isSkillRequirement);
  const skillMatches = useMemo(
    () => analyzeSkillMatches(skillRequirements, verifiedProfile, unconfirmedProfile),
    [skillRequirements, verifiedProfile, unconfirmedProfile]
  );
  const questionMatches = skillMatches.filter((match) =>
    ["missing", "partial_match", "needs_confirmation", "related_skill"].includes(match.status)
    && !addedSkills[match.keyword]
  );
  const projectSkillGaps = skillMatches.filter((match) => {
    const requirement = requirements.find((item) => item.keyword === match.keyword);
    return requirement && isSkillRequirement(requirement)
      && requirement.category !== "soft_skill"
      && requirement.category !== "other"
      && match.status !== "verified_match";
  });
  const projectBrief = projectSkillGaps.length
    ? `Suggested practice project for ${jobTitle || "the target role"}\n\nPlan and build a small portfolio project that lets you practice: ${projectSkillGaps.map((match) => match.keyword).join(", ")}.\n\nThis is a project idea, not completed experience. Add it to your resume only after you have built it, and describe your actual work and results.`
    : "";
  async function copyProjectBrief() {
    try {
      await navigator.clipboard.writeText(projectBrief);
      setNotice("JD-aligned project brief copied. It is a practice idea, not a completed resume project.");
    } catch (error) {
      console.error("Could not copy the JD project brief", error);
      setNotice("Could not copy the project brief. Select and copy the text instead.");
    }
  }
  const selectedSkillMatches = questionMatches.filter((match) => selectedSkills[match.keyword]);
  const selectedMissingEvidence = selectedSkillMatches.filter((match) => !skillEvidence[match.keyword]?.trim());
  const matchedRequirementCount = skillMatches.filter((match) => match.status === "verified_match").length;
  const percentColor = ats.score >= 80 ? "text-green" : ats.score >= 60 ? "text-amber-600" : "text-rose-600";
  return (
    <main className="narsawa-builder min-h-screen">
      <div className="no-print">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight"><NarsawaLogo /></Link>
            <div className="hidden items-center gap-3 text-xs text-muted md:flex"><a href="/dashboard" className="font-semibold hover:text-green">Dashboard</a><a href={`/signin?callbackUrl=${encodeURIComponent("/")}`} className="rounded-full bg-lime/50 px-3 py-1.5 font-semibold text-green">Sign in</a><span className="grid h-8 w-8 place-items-center rounded-full bg-stone-100 font-bold text-ink">{resume.personal.name.charAt(0) || "Y"}</span></div>
          </div>
        </header>
        <section className="mx-auto max-w-[1440px] px-6 pb-5 pt-9">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-green">Your next opportunity starts here</p>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-[38px]">Make your experience <span className="text-green">impossible to miss.</span></h1>
              <p className="mt-2 max-w-2xl text-sm text-muted">Shape your story around the role. Get clear, practical feedback before you apply.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={undoResumeEdit} disabled={!undoHistory.current.length} aria-label="Undo resume edit"
                className="rounded-xl border border-stone-200 bg-white p-2.5 text-sm shadow-sm hover:border-green disabled:cursor-not-allowed disabled:opacity-40">
                <Undo2 size={16} />
              </button>
              <button type="button" onClick={redoResumeEdit} disabled={!redoHistory.current.length} aria-label="Redo resume edit"
                className="rounded-xl border border-stone-200 bg-white p-2.5 text-sm shadow-sm hover:border-green disabled:cursor-not-allowed disabled:opacity-40">
                <Redo2 size={16} />
              </button>
              <button type="button" title={`Selected: ${selectedTemplate.name}`} aria-expanded={showTemplateGallery} onClick={() => setShowTemplateGallery((open) => !open)} className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:border-green">
                Choose template ({resumeTemplates.length})
              </button>
              <button onClick={saveResume} className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:border-green">{saved ? <><Check className="mr-1 inline" size={15} /> Saved</> : "Save draft"}</button>
              <button onClick={() => setModal(true)} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green"><ArrowDownToLine className="mr-1.5 inline" size={16} /> Export</button>
            </div>
          </div>
          {showTemplateGallery && <section aria-label="Choose a resume template" className="mt-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div><p className="text-lg font-bold">Choose a Resume That Tells Your Story</p><p className="mt-1 text-xs text-muted">Explore {resumeTemplates.length} professional designs matched to your career stage and job goals.</p></div>
              <button type="button" aria-label="Close template gallery" onClick={() => setShowTemplateGallery(false)}><X size={15} /></button>
            </div>
            <div className="mb-4 grid gap-2 md:grid-cols-[minmax(0,1fr)_220px_190px]">
              <label className="text-[11px] font-semibold">Search templates
                <input value={templateQuery} onChange={(event) => setTemplateQuery(event.target.value)} placeholder="Name, role, industry, or style"
                  className="mt-1 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-green" />
              </label>
              <label className="text-[11px] font-semibold">Category
                <select value={templateFilter} onChange={(event) => setTemplateFilter(event.target.value as TemplateFilterId)}
                  className="mt-1 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-normal">
                  {templateFilters.map((filter) => <option key={filter.id} value={filter.id}>{filter.name}</option>)}
                </select>
              </label>
              <label className="text-[11px] font-semibold">Sort by
                <select value={templateSort} onChange={(event) => setTemplateSort(event.target.value as TemplateSortId)}
                  className="mt-1 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-normal">
                  {templateSortOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
                </select>
              </label>
            </div>
            <p className="mb-2 text-[10px] text-muted" role="status">{visibleTemplates.length} templates · Selecting one updates the live preview without changing your resume content.</p>
            {visibleTemplates.length === 0
              ? <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-muted">No templates match those filters. Try another search or category.</p>
              : <div className="grid max-h-[520px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">
                {visibleTemplates.map((item) => {
                  const selected = item.id === template;
                  const recommendationScore = getTemplateRecommendationScore(item, recommendationContext);
                  const recommended = Boolean(recommendationContext.trim()) && recommendationScore > 0.1;
                  return <article key={item.id} className={`template-choice-card rounded-xl border p-3 ${selected ? "border-green ring-1 ring-green" : "border-stone-200"}`}>
                    <TemplateThumbnail template={item} resume={resume} />
                    <div className="mt-2 flex flex-wrap gap-1">
                      <span className="rounded-full bg-green/10 px-2 py-0.5 text-[9px] font-semibold text-green">{item.atsCompatibility}</span>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[9px] text-muted">{item.recommendedLength}</span>
                      {recommended && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-blue-700">Recommended</span>}
                    </div>
                    <div className="mt-2 flex items-start justify-between gap-2">
                      <div><h3 className="text-xs font-bold">{item.name}</h3><p className="mt-0.5 text-[10px] text-muted">{item.category} · {item.careerLevel}</p></div>
                      <span className="shrink-0 rounded-md px-2 py-1 text-[9px] font-semibold" style={{ color: item.accent, backgroundColor: `${item.accent}12` }}>{item.paletteName}</span>
                    </div>
                    <p className="mt-2 min-h-8 text-[10px] leading-4 text-muted">{item.description}</p>
                    {recommended && <p className="mt-1 text-[10px] text-blue-700">{getTemplateRecommendationReason(item, recommendationContext)}</p>}
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => setPreviewTemplateId(item.id)} className="flex-1 rounded-lg border border-stone-200 px-2 py-2 text-[10px] font-semibold hover:border-green">Preview</button>
                      <button type="button" aria-pressed={selected} onClick={() => chooseTemplate(item.id)} className="flex-1 rounded-lg bg-green px-2 py-2 text-[10px] font-semibold text-white hover:bg-[#1d6549]">
                        {selected ? "Selected" : "Use template"}
                      </button>
                    </div>
                  </article>;
                })}
              </div>}
          </section>}
          <div className="mt-7 flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-green text-white">1</span><span className="text-ink">Job description</span><ArrowRight size={14} className="mx-1" />
            <span className="grid h-7 w-7 place-items-center rounded-full bg-green text-white">2</span><span className="text-ink">Your experience</span><ArrowRight size={14} className="mx-1" />
            <span className="grid h-7 w-7 place-items-center rounded-full bg-stone-200">3</span><span>Review & export</span>
          </div>
        </section>
        <section className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-5 px-6 pb-12 xl:grid-cols-[minmax(330px,0.78fr)_minmax(480px,1.22fr)]">
          <div className="space-y-4">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <div><p className="text-sm font-bold">Start with the job description</p><p className="mt-1 text-xs text-muted">We’ll surface the skills and language that matter.</p></div>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eff6ed] text-green"><FileText size={17} /></span>
              </div>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <Field label="Job title" value={jobTitle} onChange={setJobTitle} placeholder="Software Engineer" />
                <Field label="Company" value={company} onChange={setCompany} placeholder="Company name" />
                <Field label="Job location" value={jobLocation} onChange={setJobLocation} placeholder="Austin, TX or Remote" />
                <Field label="Experience requirements" value={experienceRequirements} onChange={setExperienceRequirements} placeholder="3+ years" />
              </div>
              {savedJobDescriptions.length > 0 && <label className="mb-3 block text-[11px] font-semibold">
                Load a saved job description
                <select defaultValue="" onChange={(event) => loadSavedJobDescription(event.target.value)} className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs">
                  <option value="">Choose a saved JD</option>
                  {savedJobDescriptions.map((saved) => <option key={saved.id} value={saved.id}>
                    {[saved.jobTitle, saved.company].filter(Boolean).join(" · ")} — {new Date(saved.savedAt).toLocaleDateString()}
                  </option>)}
                </select>
              </label>}
              <textarea value={jobDescription} onChange={(event) => { setJobDescription(event.target.value); setAnalysis(null); setGeneratedVariants([]); setActiveVariantId(""); setSourceAtsScore(null); clearVariantDraft(); setSelectedSkills({}); setSkillEvidence({}); setAddedSkills({}); }} placeholder="Paste the complete job description here…" className="h-40 w-full resize-y rounded-xl border border-stone-200 bg-paper p-3 text-sm leading-6 outline-none focus:border-green focus:ring-2 focus:ring-green/10" />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-muted">{jobDescription.trim().split(/\s+/).filter(Boolean).length} words</span>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => {
                    setJobDescription(sampleJD);
                    setJobTitle("Product-minded Frontend Engineer");
                    setCompany("");
                    setJobLocation("");
                    setExperienceRequirements("3+ years");
                    setAnalysis(null);
                    setGeneratedVariants([]);
                    setActiveVariantId("");
                    setSourceAtsScore(null);
                    clearVariantDraft();
                    setSelectedSkills({});
                    setSkillEvidence({});
                    setAddedSkills({});
                  }} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-green hover:bg-green/5">Use sample</button>
                  <label className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold hover:border-green">
                    {busy === "jd-upload" ? "Reading JD…" : "Upload JD"}
                    <input type="file" accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,.tif,.tiff" className="hidden" disabled={busy === "jd-upload"}
                      onChange={(event) => { void uploadJobDescription(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                  </label>
                  <button disabled={busy === "save-jd" || jobDescription.trim().length < 30} onClick={() => void saveJobDescription()}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold hover:border-green disabled:opacity-50">
                    {busy === "save-jd" ? "Saving…" : "Save JD"}
                  </button>
                  <button disabled={busy === "analyze" || busy === "jd-upload"} onClick={analyzeJD} className="rounded-lg bg-green px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1d6549] disabled:opacity-60">
                    {busy === "analyze" ? <LoaderCircle className="inline animate-spin" size={14} /> : <Sparkles className="mr-1 inline" size={13} />} Analyze & auto-upgrade
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-muted">Once analyzed, a resume-based, factual upgrade starts automatically. You review every AI change before applying it.</p>
              {analysis && <div className="mt-4 rounded-xl bg-[#f5f8f2] p-3.5">
                <div className="flex justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold">{analysis.jobTitle || "Role insights"}</p>
                    <p className="mt-1 text-[10px] text-muted">{[analysis.company, analysis.location, analysis.experience].filter(Boolean).join(" · ") || "Job details analyzed across the full description"}</p>
                  </div>
                  <button aria-label="Close insights" onClick={() => setAnalysis(null)}><X size={14} /></button>
                </div>
                <p className="mt-2 text-[10px] text-muted">{analysis.analysisSource === "ai" ? "AI-assisted analysis" : "Built-in full-text analysis"}</p>
                {analysis.analysisWarning && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[10px] leading-4 text-amber-900">{analysis.analysisWarning}</p>}
                <div className="mt-3 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">{skillRequirements.map((item) => <span key={item.keyword} className="rounded-full border border-green/10 bg-white px-2.5 py-1 text-[11px] text-green">{item.keyword}<span className="ml-1 text-muted">×{item.count}</span></span>)}</div>
                <div className="mt-4 rounded-lg border border-stone-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold">JD requirement match</p>
                    <span className="text-[10px] text-muted">
                      {skillMatches.length ? `${matchedRequirementCount}/${skillMatches.length} skills matched` : "No skill requirements found"}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-muted">
                    Skills already supported by your verified resume are added to the appropriate skill group. For every other skill, select only what you genuinely have and provide an example. Education and certifications require manual review.
                  </p>
                  {requirements.length > 0 ? <div className="mt-2 max-h-96 space-y-2 overflow-y-auto pr-1">
                    {requirements.map((requirement) => {
                      const match = skillMatches.find((item) => item.keyword === requirement.keyword);
                      const status = match ? skillStatusLabels[match.status] : "Manual review";
                      const statusStyle = match ? skillStatusStyles[match.status] : "bg-stone-100 text-muted";
                      return <div key={requirement.keyword} className="flex items-center gap-1.5 text-[10px]">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold">{requirement.keyword}</span>
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 text-muted">{requirement.category.replace(/_/g, " ")}</span>
                            <span className={`rounded px-1.5 py-0.5 ${requirement.importance === "critical" ? "bg-rose-100 text-rose-800" : requirement.importance === "high" ? "bg-amber-100 text-amber-800" : requirement.importance === "medium" ? "bg-blue-50 text-blue-700" : "bg-stone-100 text-muted"}`}>{requirement.importance}</span>
                            <span className={`rounded px-1.5 py-0.5 ${requirement.requirementType === "mandatory" ? "bg-blue-50 text-blue-700" : requirement.requirementType === "preferred" ? "bg-violet-50 text-violet-700" : "bg-stone-100 text-muted"}`}>{requirement.requirementType}</span>
                            <span className={`rounded px-1.5 py-0.5 ${statusStyle}`}>{status}</span>
                          </div>
                          {requirement.exactWording.length > 0 && <details className="mt-1 text-muted">
                            <summary className="cursor-pointer">JD wording and context</summary>
                            <ul className="mt-1 space-y-1 pl-3">
                              {requirement.exactWording.map((wording, index) => <li key={`${wording}-${index}`}>“{wording}”</li>)}
                            </ul>
                            <p className="mt-1">Context: {requirement.context.join(" · ")}</p>
                          </details>}
                          {match?.evidence && <p className="mt-1 text-muted">{match.evidence}</p>}
                        </div>
                      </div>;
                    })}
                  </div> : <p className="mt-2 text-[10px] leading-4 text-muted">
                    No explicit requirements were identified. Review the complete description and add any additional requirements manually.
                  </p>}
                </div>
                <div className="mt-4 rounded-lg border border-green/20 bg-white p-3">
                  <p className="text-[11px] font-bold">Automatic JD upgrade</p>
                  <p className="mt-1 text-[10px] leading-4 text-muted">A JD-tailored proposal and four real resume previews are generated automatically. Existing evidence is aligned; missing skills stay in the confirmation list and are never invented.</p>
                  {busy === "variants" && <p className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-green" role="status"><LoaderCircle className="animate-spin" size={12} /> Matching your resume to this job description…</p>}
                  <button type="button" onClick={() => void generateResumeVariants()}
                    disabled={busy === "variants" || !hasResumeDetails || reviewingImport}
                    className="mt-3 flex w-full items-center justify-center rounded-lg bg-green px-3 py-2.5 text-[11px] font-semibold text-white hover:bg-[#1d6549] disabled:cursor-not-allowed disabled:opacity-50">
                    {busy === "variants" ? <LoaderCircle className="mr-1.5 animate-spin" size={13} /> : <Sparkles className="mr-1.5" size={13} />}
                    {busy === "variants" ? "Preparing your upgrade…" : generatedVariants.length ? "Regenerate tailored options" : "Retry automatic upgrade"}
                  </button>
                </div>
              </div>}
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-bold">Your experience</p><p className="mt-1 text-xs text-muted">Start with a resume or build one section by section.</p></div>
              </div>
              <div
                id="resume-upload"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); void uploadResume(event.dataTransfer.files[0]); }}
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-stone-300 bg-paper px-4 py-3"
              >
                <div className="flex items-center gap-2 text-xs text-muted">
                  {busy === "upload" ? <LoaderCircle className="animate-spin text-green" size={16} /> : <Upload className="text-green" size={16} />}
                  <span>{busy === "upload" ? importStage : "Drop a resume here or browse — PDF, DOCX, TXT, PNG, JPG, WEBP, TIFF (10 MB max)"}</span>
                </div>
                <label className="cursor-pointer rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold hover:border-green">
                  Browse files
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,.tif,.tiff"
                    className="hidden"
                    disabled={busy === "upload"}
                    onChange={(event) => { void uploadResume(event.target.files?.[0]); event.currentTarget.value = ""; }}
                  />
                </label>
              </div>
              {pendingImport && <div className="mt-4 rounded-xl border border-green/20 bg-[#f7faf4] p-4" aria-live="polite">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold">Resume extracted — review before applying</p>
                    <p className="mt-1 text-[11px] text-muted">{pendingImport.profile.fileName} · {Math.round(pendingImport.profile.extractionConfidence * 100)}% extraction confidence{pendingImport.parsing.usedOCR ? " · OCR used" : ""}{pendingImport.parsing.usedAI ? " · AI-assisted extraction" : ""}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${pendingImport.persisted ? "bg-green/10 text-green" : "bg-amber-100 text-amber-800"}`}>
                    {pendingImport.persisted ? "Original saved to account" : "Not saved to account"}
                  </span>
                </div>
                <p className="mt-3 text-[11px] text-muted">
                  {pendingImport.profile.confirmedResume.experience.length} experience · {pendingImport.profile.confirmedResume.internships.length} internships · {pendingImport.profile.confirmedResume.education.length} education · {pendingImport.profile.confirmedResume.projects.length} projects · {pendingImport.profile.confirmedResume.certifications.length} certifications
                </p>
                {pendingImport.profile.warnings.length > 0 && <ul className="mt-3 space-y-1 text-[11px] text-amber-800">{pendingImport.profile.warnings.map((warning) => <li key={warning}>• {warning}</li>)}</ul>}
                <details className="mt-3">
                  <summary className="cursor-pointer text-[11px] font-semibold text-green">Show original extracted text</summary>
                  <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-3 text-[10px] leading-4 text-muted">{pendingImport.profile.originalText}</pre>
                </details>
                <div className="mt-3 flex flex-wrap gap-2">
                  {reviewingImport
                    ? <>
                      <button disabled={busy === "profile"} onClick={confirmImport} className="rounded-lg bg-green px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                        {busy === "profile" ? <LoaderCircle className="mr-1 inline animate-spin" size={13} /> : <Check className="mr-1 inline" size={13} />} Confirm corrected profile
                      </button>
                      <button onClick={discardImport} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold">Discard import</button>
                      <span className="self-center text-[10px] text-muted">Edit the extracted fields in the form before confirming.</span>
                    </>
                    : <>
                      <button onClick={reviewImport} className="rounded-lg bg-green px-3 py-2 text-xs font-semibold text-white">Review & edit fields</button>
                      <button onClick={discardImport} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold">Keep current resume</button>
                    </>}
                </div>
              </div>}
              <section className="mt-4 rounded-xl border border-stone-200 bg-white p-3" aria-label="Resume editing modes">
                <p className="text-xs font-bold">Choose how you want to edit</p>
                <p className="mt-1 text-[10px] leading-4 text-muted">Switch modes any time. AI edits are proposals and never replace your resume until you apply them.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <button type="button" onClick={() => { setEditingMode("auto"); void generateAIAutoEdit(); }}
                    className={`rounded-lg border p-3 text-left ${editingMode === "auto" ? "border-green bg-green/5" : "border-stone-200 hover:border-green"}`}>
                    <span className="block text-[11px] font-bold">AI Auto Edit</span>
                    <span className="mt-1 block text-[9px] leading-4 text-muted">Review suggested changes before applying</span>
                  </button>
                  <button type="button" onClick={() => { setEditingMode("manual"); setShowEditor(true); }}
                    className={`rounded-lg border p-3 text-left ${editingMode === "manual" ? "border-green bg-green/5" : "border-stone-200 hover:border-green"}`}>
                    <span className="block text-[11px] font-bold">Manual Edit</span>
                    <span className="mt-1 block text-[9px] leading-4 text-muted">Edit the form or click text in the preview</span>
                  </button>
                  <button type="button" onClick={() => {
                    setEditingMode("assist");
                    if (!aiAssistSource) setAIAssistSource(getResumeTextAtPath(resume, aiAssistPath));
                  }}
                    className={`rounded-lg border p-3 text-left ${editingMode === "assist" ? "border-green bg-green/5" : "border-stone-200 hover:border-green"}`}>
                    <span className="block text-[11px] font-bold">AI Assist</span>
                    <span className="mt-1 block text-[9px] leading-4 text-muted">Ask for alternatives for one selected section</span>
                  </button>
                </div>
              </section>
              {editingMode === "auto" && <section className="mt-3 rounded-xl border border-green/20 bg-[#f7faf4] p-3" aria-label="AI Auto-Edit">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><p className="text-xs font-bold">{optimizationSource === "rules" ? "Automatic Resume Upgrade" : "AI Auto-Edit Resume"}</p><p className="mt-1 text-[10px] text-muted">Produces a reviewable proposal using your resume and job description.</p></div>
                  <button type="button" onClick={() => void generateAIAutoEdit()} disabled={busy === "ai-edit" || busy === "variants"}
                    className="rounded-lg bg-green px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">
                    {busy === "ai-edit" ? "Preparing suggestions…" : pendingAIResume ? "Regenerate suggestions" : "Optimize my resume"}
                  </button>
                </div>
                {pendingAIResume && aiBaselineResume && <div className="mt-3 space-y-3">
                  <p className="text-[10px] leading-4 text-muted">Original content is kept until you apply a change. JSON sections can be edited before applying; reject any suggestion you do not want.</p>
                  {aiFieldChanges.length === 0
                    ? <p className="rounded-lg bg-white p-3 text-[11px] text-muted">No content changes were suggested. Review your resume and ATS findings.</p>
                    : aiFieldChanges.map(({ field, original, suggestion }) => {
                      const status = aiFieldDecisions[field];
                      const proposedText = aiFieldDrafts[field] ?? formatAIField(suggestion);
                      return <article key={field} className="rounded-lg border border-stone-200 bg-white p-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-[11px] font-bold">{aiEditableFieldLabels[field]}</h3>
                          {status && <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${status === "applied" ? "bg-green/10 text-green" : "bg-stone-100 text-muted"}`}>{status}</span>}
                        </div>
                        <div className="mt-2 grid gap-2 md:grid-cols-2">
                          <div><p className="mb-1 text-[9px] font-semibold text-rose-700">Original</p><pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-md bg-rose-50 p-2 text-[9px] leading-4">{formatAIField(original)}</pre></div>
                          <div><p className="mb-1 text-[9px] font-semibold text-green">{optimizationSource === "rules" ? "Automatic suggestion" : "AI suggestion"}</p>
                            {editingAIField === field
                              ? <textarea aria-label={`Edit AI suggestion for ${aiEditableFieldLabels[field]}`} value={proposedText} onChange={(event) => setAIFieldDrafts((current) => ({ ...current, [field]: event.target.value }))} className="min-h-28 w-full rounded-md border border-green/30 p-2 font-mono text-[9px] leading-4" />
                              : <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-md bg-green/5 p-2 text-[9px] leading-4">{proposedText}</pre>}
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button type="button" onClick={() => applyAIField(field)} disabled={status === "applied"} className="rounded-md bg-green px-2.5 py-1.5 text-[9px] font-semibold text-white disabled:opacity-50">{editingAIField === field ? "Apply edited suggestion" : "Apply"}</button>
                          <button type="button" onClick={() => { setEditingAIField(field); setAIFieldDrafts((current) => ({ ...current, [field]: current[field] ?? formatAIField(suggestion) })); }} className="rounded-md border border-stone-200 px-2.5 py-1.5 text-[9px] font-semibold">Edit before applying</button>
                          <button type="button" onClick={() => { setAIFieldDecisions((current) => ({ ...current, [field]: "rejected" })); setEditingAIField(null); }} disabled={status === "rejected"} className="rounded-md border border-stone-200 px-2.5 py-1.5 text-[9px] font-semibold disabled:opacity-50">Reject</button>
                          <button type="button" onClick={() => { setAIFieldDrafts((current) => ({ ...current, [field]: formatAIField(suggestion) })); setAIFieldDecisions((current) => ({ ...current, [field]: undefined })); }} className="rounded-md border border-stone-200 px-2.5 py-1.5 text-[9px] font-semibold">Reset edit</button>
                        </div>
                      </article>;
                    })}
                  {aiFieldChanges.length > 0 && <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={applyAllAIChanges} className="rounded-lg bg-green px-3 py-2 text-[10px] font-semibold text-white">Accept all remaining AI changes</button>
                    <button type="button" onClick={rejectAllAIChanges} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-[10px] font-semibold">Reject all AI changes</button>
                  </div>}
                </div>}
              </section>}
              {editingMode === "assist" && <section className="mt-3 rounded-xl border border-violet-200 bg-violet-50/50 p-3" aria-label="AI Assist">
                <p className="text-xs font-bold">AI Assist — improve one selected item</p>
                <p className="mt-1 text-[10px] leading-4 text-muted">Choose a field, refine the text and instruction, then apply one suggestion yourself. Unsupported claims remain prohibited.</p>
                <label className="mt-3 block text-[10px] font-semibold">Resume text to improve
                  <select value={aiAssistPath} onChange={(event) => chooseAIAssistTarget(event.target.value)} className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-[10px]">
                    {aiAssistTargets.map((target) => <option key={target.path} value={target.path}>{target.label}</option>)}
                  </select>
                </label>
                <textarea aria-label="Selected resume text" value={aiAssistSource} onChange={(event) => setAIAssistSource(event.target.value)} className="mt-2 min-h-20 w-full rounded-lg border border-stone-200 bg-white p-2.5 text-[10px] leading-4" />
                <label className="mt-2 block text-[10px] font-semibold">Tell AI what you want to change
                  <input value={aiAssistInstruction} onChange={(event) => setAIAssistInstruction(event.target.value)} placeholder="e.g. Make this more concise without changing its meaning" className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-[10px]" />
                </label>
                <button type="button" onClick={() => void requestAIAssist()} disabled={busy === "ai-assist"} className="mt-3 rounded-lg bg-violet-900 px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">
                  {busy === "ai-assist" ? "Generating options…" : "Suggest improvements"}
                </button>
                {aiAssistSuggestions.length > 0 && <div className="mt-3 space-y-2">
                  <p className="text-[10px] font-bold">Original text</p>
                  <p className="rounded-lg bg-white p-2 text-[10px] leading-4">{aiAssistSource}</p>
                  {aiAssistSuggestions.map((suggestion, index) => <div key={`${index}-${suggestion.slice(0, 20)}`} className="rounded-lg border border-stone-200 bg-white p-2">
                    <p className="mb-1 text-[9px] font-bold text-green">Suggestion {index + 1}</p>
                    <textarea aria-label={`Edit AI Assist suggestion ${index + 1}`} value={aiAssistDrafts[index] ?? suggestion} onChange={(event) => setAIAssistDrafts((current) => ({ ...current, [index]: event.target.value }))} className="min-h-14 w-full resize-y rounded border border-stone-100 p-2 text-[10px] leading-4" />
                    <button type="button" onClick={() => {
                      replaceResumeText(aiAssistPath, aiAssistDrafts[index] ?? suggestion);
                      setAIAssistSource(aiAssistDrafts[index] ?? suggestion);
                      setAIAssistSuggestions([]);
                      setNotice("AI Assist suggestion applied. Review the updated preview.");
                    }} className="mt-2 rounded-md bg-green px-2.5 py-1.5 text-[9px] font-semibold text-white">Apply this suggestion</button>
                  </div>)}
                </div>}
              </section>}
              <button onClick={() => setShowEditor(!showEditor)} className="mt-4 flex w-full items-center justify-between border-t border-stone-100 pt-4 text-left text-xs font-semibold text-muted">
                Guided resume details <ChevronDown className={`transition ${showEditor ? "rotate-180" : ""}`} size={16} />
              </button>
              {showEditor && <div className="mt-3 space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Full name" value={resume.personal.name} onChange={(v) => updatePersonal("name", v)} placeholder="Jordan Lee" />
                  <Field label="Email" type="email" value={resume.personal.email} onChange={(v) => updatePersonal("email", v)} placeholder="jordan@email.com" />
                  <Field label="Phone" value={resume.personal.phone} onChange={(v) => updatePersonal("phone", v)} placeholder="+1 555 010 1234" />
                  <Field label="Location" value={resume.personal.location} onChange={(v) => updatePersonal("location", v)} placeholder="Austin, TX" />
                  <Field label="LinkedIn" value={resume.personal.linkedin} onChange={(v) => updatePersonal("linkedin", v)} placeholder="linkedin.com/in/you" />
                  <Field label="GitHub" value={resume.personal.github} onChange={(v) => updatePersonal("github", v)} placeholder="github.com/you" />
                  <Field label="Portfolio" value={resume.personal.portfolio} onChange={(v) => updatePersonal("portfolio", v)} placeholder="yourportfolio.com" />
                  <Field label="Website" value={resume.personal.website} onChange={(v) => updatePersonal("website", v)} placeholder="yourwebsite.com" />
                </div>
                <label className="block text-xs font-semibold">Professional summary
                  <textarea value={resume.summary} onChange={(event) => setResume({ ...resume, summary: event.target.value })} placeholder="A concise introduction aligned to your target role…" className="mt-1.5 h-24 w-full resize-y rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-green" />
                </label>
                <div className="space-y-4">
                  {resume.experience.map((item, index) => <div key={index} className="rounded-xl border border-stone-100 bg-paper p-3.5">
                    <div className="mb-3 flex items-center justify-between"><span className="text-xs font-bold">Experience {index + 1}</span><button onClick={() => setResume({ ...resume, experience: resume.experience.filter((_, i) => i !== index) })} aria-label="Remove experience"><X size={15} /></button></div>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Role" value={item.role} onChange={(v) => updateExperience(index, { role: v })} placeholder="Frontend Engineer" />
                      <Field label="Company" value={item.company} onChange={(v) => updateExperience(index, { company: v })} placeholder="Company name" />
                      <Field label="Start date" value={item.startDate} onChange={(v) => updateExperience(index, { startDate: v })} placeholder="Jan 2022" />
                      <Field label="End date" value={item.endDate} onChange={(v) => updateExperience(index, { endDate: v })} placeholder="Present" />
                      <Field label="Location" value={item.location} onChange={(v) => updateExperience(index, { location: v })} placeholder="Austin, TX" />
                      <Field label="Employment type" value={item.employmentType} onChange={(v) => updateExperience(index, { employmentType: v })} placeholder="Full-time, contract…" />
                    </div>
                    <label className="mt-3 block text-xs font-semibold">Impact bullets <span className="font-normal text-muted">(one per line)</span>
                      <textarea value={item.bullets.join("\n")} onChange={(event) => updateExperience(index, { bullets: event.target.value.split("\n") })} placeholder="Built reusable React components used across 4 product teams" className="mt-1.5 h-24 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal outline-none focus:border-green" />
                    </label>
                    <label className="mt-3 block text-xs font-semibold">Technologies <input value={item.technologies.join(", ")} onChange={(event) => updateExperience(index, { technologies: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green" /></label>
                  </div>)}
                  <button onClick={() => setResume({ ...resume, experience: [...resume.experience, { company: "", role: "", location: "", employmentType: "", startDate: "", endDate: "", bullets: [""], responsibilities: [], achievements: [], technologies: [] }] })} className="w-full rounded-xl border border-dashed border-stone-300 py-2.5 text-xs font-semibold text-green hover:border-green">+ Add experience</button>
                </div>
                <section className="grid grid-cols-2 gap-3">
                  {(Object.keys(resume.skills) as (keyof Resume["skills"])[]).map((category) => <label key={category} className="block text-xs font-semibold capitalize">{category.replace(/([A-Z])/g, " $1")}
                    <input value={resume.skills[category].join(", ")} onChange={(event) => setResume({
                      ...resume,
                      skills: { ...resume.skills, [category]: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) }
                    })} placeholder="Separate skills with commas" className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-green" />
                  </label>)}
                </section>
                {resume.internships.map((item, index) => <section key={`internship-${index}`} className="rounded-xl border border-stone-100 bg-paper p-3.5">
                  <p className="mb-3 text-xs font-bold">Internship {index + 1}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Position" value={item.position} onChange={(value) => setResume({ ...resume, internships: resume.internships.map((entry, i) => i === index ? { ...entry, position: value } : entry) })} />
                    <Field label="Organization" value={item.organization} onChange={(value) => setResume({ ...resume, internships: resume.internships.map((entry, i) => i === index ? { ...entry, organization: value } : entry) })} />
                    <Field label="Duration" value={item.duration} onChange={(value) => setResume({ ...resume, internships: resume.internships.map((entry, i) => i === index ? { ...entry, duration: value } : entry) })} />
                    <button onClick={() => setResume({ ...resume, internships: resume.internships.filter((_, i) => i !== index) })} className="self-end pb-2.5 text-left text-xs text-rose-600">Remove internship</button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <ListField label="Responsibilities" values={item.responsibilities} onChange={(values) => setResume({ ...resume, internships: resume.internships.map((entry, i) => i === index ? { ...entry, responsibilities: values } : entry) })} />
                    <ListField label="Technologies" values={item.technologies} onChange={(values) => setResume({ ...resume, internships: resume.internships.map((entry, i) => i === index ? { ...entry, technologies: values } : entry) })} />
                  </div>
                </section>)}
                <button onClick={() => setResume({ ...resume, internships: [...resume.internships, { organization: "", position: "", location: "", duration: "", responsibilities: [], technologies: [], outcomes: [] }] })} className="w-full rounded-xl border border-dashed border-stone-300 py-2.5 text-xs font-semibold text-green">+ Add internship</button>
                <section className="space-y-3">
                  <p className="text-xs font-bold">Education</p>
                  {resume.education.map((item, index) => <div key={index} className="grid grid-cols-2 gap-3">
                    <Field label="Institution" value={item.institution} onChange={(v) => setResume({ ...resume, education: resume.education.map((entry, i) => i === index ? { ...entry, institution: v } : entry) })} placeholder="University" />
                    <Field label="Degree / field" value={`${item.degree}${item.field ? `, ${item.field}` : ""}`} onChange={(v) => { const [degree, ...field] = v.split(","); setResume({ ...resume, education: resume.education.map((entry, i) => i === index ? { ...entry, degree: degree.trim(), field: field.join(",").trim() } : entry) }); }} placeholder="B.S., Computer Science" />
                    <Field label="Year" value={item.year} onChange={(v) => setResume({ ...resume, education: resume.education.map((entry, i) => i === index ? { ...entry, year: v } : entry) })} placeholder="2022" />
                    <Field label="GPA / percentage" value={item.gpa || item.percentage} onChange={(v) => setResume({ ...resume, education: resume.education.map((entry, i) => i === index ? { ...entry, gpa: v, percentage: v.includes("%") ? v : entry.percentage } : entry) })} placeholder="3.8 / 4.0 or 87%" />
                    <ListField label="Coursework" values={item.coursework} onChange={(values) => setResume({ ...resume, education: resume.education.map((entry, i) => i === index ? { ...entry, coursework: values } : entry) })} />
                    <ListField label="Academic achievements" values={item.academicAchievements} onChange={(values) => setResume({ ...resume, education: resume.education.map((entry, i) => i === index ? { ...entry, academicAchievements: values } : entry) })} />
                    <button onClick={() => setResume({ ...resume, education: resume.education.filter((_, i) => i !== index) })} className="self-end pb-2.5 text-left text-xs text-rose-600">Remove education</button>
                  </div>)}
                  <button onClick={() => setResume({ ...resume, education: [...resume.education, { institution: "", degree: "", field: "", location: "", year: "", startYear: "", gpa: "", percentage: "", coursework: [], academicAchievements: [] }] })} className="text-xs font-semibold text-green">+ Add education</button>
                </section>
                <section className="space-y-3">
                  <p className="text-xs font-bold">Projects</p>
                  {resume.projects.map((item, index) => <div key={index} className="grid grid-cols-2 gap-3">
                    <Field label="Project" value={item.name} onChange={(v) => setResume({ ...resume, projects: resume.projects.map((entry, i) => i === index ? { ...entry, name: v } : entry) })} placeholder="Project name" />
                    <Field label="Technologies" value={item.tech} onChange={(v) => setResume({ ...resume, projects: resume.projects.map((entry, i) => i === index ? { ...entry, tech: v } : entry) })} placeholder="React, Node.js" />
                    <Field label="Description" value={item.description} onChange={(v) => setResume({ ...resume, projects: resume.projects.map((entry, i) => i === index ? { ...entry, description: v } : entry) })} placeholder="What you built and why" />
                    <Field label="Project link" value={item.link} onChange={(v) => setResume({ ...resume, projects: resume.projects.map((entry, i) => i === index ? { ...entry, link: v, githubLink: /github\.com/i.test(v) ? v : entry.githubLink, demoLink: /github\.com/i.test(v) ? entry.demoLink : v } : entry) })} placeholder="https://…" />
                    <button onClick={() => setResume({ ...resume, projects: resume.projects.filter((_, i) => i !== index) })} className="self-end pb-2.5 text-left text-xs text-rose-600">Remove project</button>
                  </div>)}
                  <button onClick={() => setResume({ ...resume, projects: [...resume.projects, { name: "", tech: "", description: "", link: "", githubLink: "", demoLink: "", duration: "", responsibilities: [], achievements: [] }] })} className="text-xs font-semibold text-green">+ Add project</button>
                </section>
                <section className="space-y-3">
                  <p className="text-xs font-bold">Certifications</p>
                  {resume.certifications.map((item, index) => <div key={index} className="grid grid-cols-2 gap-3">
                    <Field label="Certification" value={item.name} onChange={(v) => setResume({ ...resume, certifications: resume.certifications.map((entry, i) => i === index ? { ...entry, name: v } : entry) })} placeholder="Certification name" />
                    <Field label="Issuer / year" value={`${item.issuer}${item.year ? `, ${item.year}` : ""}`} onChange={(v) => { const [issuer, ...year] = v.split(","); setResume({ ...resume, certifications: resume.certifications.map((entry, i) => i === index ? { ...entry, issuer: issuer.trim(), year: year.join(",").trim() } : entry) }); }} placeholder="Issuer, 2024" />
                    <Field label="Credential URL" value={item.credentialUrl} onChange={(v) => setResume({ ...resume, certifications: resume.certifications.map((entry, i) => i === index ? { ...entry, credentialUrl: v } : entry) })} placeholder="https://…" />
                    <button onClick={() => setResume({ ...resume, certifications: resume.certifications.filter((_, i) => i !== index) })} className="text-left text-xs text-rose-600">Remove certification</button>
                  </div>)}
                  <button onClick={() => setResume({ ...resume, certifications: [...resume.certifications, { name: "", issuer: "", year: "", date: "", credentialUrl: "" }] })} className="text-xs font-semibold text-green">+ Add certification</button>
                </section>
                <section className="space-y-3">
                  <p className="text-xs font-bold">Other resume sections</p>
                  <ListField label="Achievements" values={resume.achievements} onChange={(values) => setResume({ ...resume, achievements: values })} />
                  <ListField label="Awards" values={resume.awards} onChange={(values) => setResume({ ...resume, awards: values })} />
                  <ListField label="Publications" values={resume.publications} onChange={(values) => setResume({ ...resume, publications: values })} />
                  <ListField label="Languages" values={resume.languages} onChange={(values) => setResume({ ...resume, languages: values })} />
                  <ListField label="Volunteer experience" values={resume.volunteerExperience} onChange={(values) => setResume({ ...resume, volunteerExperience: values })} />
                  <ListField label="Leadership and activities" values={resume.leadership} onChange={(values) => setResume({ ...resume, leadership: values })} />
                  <ListField label="Additional information" values={resume.additionalInformation} onChange={(values) => setResume({ ...resume, additionalInformation: values })} />
                  {resume.customSections.map((section, index) => <div key={`${section.heading}-${index}`} className="grid grid-cols-2 gap-3">
                    <Field label="Custom section heading" value={section.heading} onChange={(value) => setResume({ ...resume, customSections: resume.customSections.map((entry, i) => i === index ? { ...entry, heading: value } : entry) })} />
                    <ListField label="Custom section content" values={section.content} onChange={(values) => setResume({ ...resume, customSections: resume.customSections.map((entry, i) => i === index ? { ...entry, content: values } : entry) })} />
                  </div>)}
                </section>
              </div>}
            </section>
            {notice && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">{notice}</div>}
            {showAccountSavePrompt && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-950">
              <p>Guest mode lets you upload and preview. Sign in to save your imported resume and selected template to your account.</p>
              <Link href={`/signin?callbackUrl=${encodeURIComponent(signInCallbackUrl)}`} className="mt-2 inline-flex font-bold underline">Sign in to save resume and template</Link>
            </div>}
          </div>

          {generatedVariants.length > 0 && <section className="xl:col-span-2 xl:order-first rounded-2xl border border-green/20 bg-white p-5 shadow-card" aria-labelledby="generated-versions-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-green">Compare tailored options</p>
                <h2 id="generated-versions-heading" className="mt-1 text-lg font-bold">Recommended resume versions</h2>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-muted">All options use the same tailored candidate content and verified qualifications. ATS scores come from the same explainable analysis; template visuals do not increase the score.</p>
                {sourceAtsScore !== null && <p className="mt-2 text-xs font-semibold text-ink">Original ATS score: {sourceAtsScore} <span className="font-normal text-muted">→ Tailored score: {analyzeATS(resume, jobDescription).score}</span></p>}
              </div>
              <button type="button" onClick={() => void saveAllVariants()} disabled={busy === "save-variants"}
                className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-green disabled:opacity-50">
                {busy === "save-variants" ? "Saving versions…" : generatedVariants.every((variant) => variant.savedResumeId) ? "Save as new version group" : "Save all versions"}
              </button>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
              {generatedVariants.map((variant, index) => {
                const itemResume = variant.resume ?? resume;
                const itemATS = analyzeATS(itemResume, jobDescription);
                const itemTemplate = getResumeTemplate(variant.templateId);
                const selected = variant.templateId === activeVariantId;
                return <article key={variant.templateId} className={`template-choice-card rounded-xl border p-3 ${selected ? "border-green ring-1 ring-green" : "border-stone-200"}`}>
                  <TemplateThumbnail template={itemTemplate} resume={itemResume} />
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div><p className="text-xs font-bold">{index + 1}. {variant.name}</p><p className="mt-1 text-[10px] text-muted">{variant.category} · {variant.careerLevel}</p></div>
                    <span className="rounded-lg bg-green/10 px-2 py-1 text-xs font-bold text-green">{itemATS.score} ATS</span>
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-muted">{variant.recommendationReason}</p>
                  <p className="mt-2 text-[10px] font-semibold text-green">{variant.compatibility}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {itemATS.matchedKeywords.slice(0, 4).map((keyword) => <span key={keyword} className="rounded-full bg-green/10 px-2 py-0.5 text-[9px] text-green">{keyword}</span>)}
                    {itemATS.missingKeywords.slice(0, 3).map((keyword) => <span key={keyword} className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] text-amber-800">Missing: {keyword}</span>)}
                  </div>
                  <details className="mt-2 text-[10px]">
                    <summary className="cursor-pointer font-semibold text-muted">ATS score breakdown and suggestions</summary>
                    <div className="mt-2 space-y-1.5">
                      {itemATS.categories.map((category) => <p key={category.name} className="flex justify-between gap-2 text-muted">
                        <span>{category.name}</span><span className="font-semibold">{category.score}/{category.max}</span>
                      </p>)}
                      {itemATS.issues.slice(0, 3).map((issue) => <p key={issue} className="leading-4 text-amber-800">{issue}</p>)}
                    </div>
                  </details>
                  <button type="button" aria-pressed={selected} onClick={() => {
                    if (variant.resume) setResume(variant.resume);
                    chooseTemplate(variant.templateId, true);
                    if (variant.savedResumeId) setSavedId(variant.savedResumeId);
                  }} className={`mt-3 w-full rounded-lg px-3 py-2 text-[10px] font-semibold ${selected ? "bg-green text-white" : "border border-stone-200 hover:border-green"}`}>
                    {selected ? "Editing this version" : "Preview and edit"}
                  </button>
                </article>;
              })}
            </div>
          </section>}
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eff6ed] text-green"><Gauge size={17} /></span><div><p className="text-xs font-bold">Live ATS check</p><p className="text-[10px] text-muted">Updates as you edit</p></div></div>
              <div className="flex items-center gap-2">
                <details className="relative">
                  <summary className="cursor-pointer rounded-lg border border-stone-200 px-2.5 py-2 text-xs font-semibold hover:border-green">Arrange sections</summary>
                  <div className="absolute right-0 z-20 mt-2 max-h-80 w-72 space-y-1 overflow-y-auto rounded-xl border border-stone-200 bg-white p-2 shadow-xl">
                    <p className="px-2 py-1 text-[10px] leading-4 text-muted">Drag sections to reorder the live preview, DOCX, and LaTeX export.</p>
                    {normalizeSectionOrder(selectedTemplate, resume.sectionOrder).map((section, index, sections) => (
                      <div key={section}
                        draggable
                        onDragStart={() => setDraggedSection(section)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.preventDefault();
                          if (draggedSection) reorderResumeSection(draggedSection, section);
                          setDraggedSection(null);
                        }}
                        onDragEnd={() => setDraggedSection(null)}
                        className={`flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 ${draggedSection === section ? "border-green bg-green/5" : "hover:bg-stone-50"}`}>
                        <GripVertical size={14} className="shrink-0 cursor-grab text-muted" aria-hidden="true" />
                        <span className="min-w-0 flex-1 text-[11px] font-medium">{sectionLabels[section]}</span>
                        <button type="button" aria-label={`Move ${sectionLabels[section]} up`} disabled={index === 0}
                          onClick={() => shiftResumeSection(section, -1)} className="rounded px-1 text-xs disabled:opacity-30">↑</button>
                        <button type="button" aria-label={`Move ${sectionLabels[section]} down`} disabled={index === sections.length - 1}
                          onClick={() => shiftResumeSection(section, 1)} className="rounded px-1 text-xs disabled:opacity-30">↓</button>
                      </div>
                    ))}
                    <button type="button" onClick={() => {
                      setResume((current) => ({ ...current, sectionOrder: [] }));
                      setSaved(false);
                    }} className="mt-1 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-[10px] font-semibold hover:border-green">
                      Restore template section order
                    </button>
                  </div>
                </details>
                <label className="sr-only" htmlFor="paper">Paper size</label><select id="paper" value={paperSize} onChange={(event) => setPaperSize(event.target.value as "A4" | "Letter")} className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs">
                  <option value="Letter">Letter</option><option value="A4">A4</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_230px]">
              <div className="min-w-0 overflow-auto rounded-2xl border border-stone-200 bg-[#e9ece8] p-4 sm:p-6">
                <div className="mb-3 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted"><span>Live preview · {paperSize}</span><span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-green" /> Preview updates as you edit</span></div>
                <div className={paperSize === "A4" ? "mx-auto max-w-[690px]" : "mx-auto max-w-[760px]"}><ResumePreview resume={resume} template={template} editable={editingMode === "manual"} onTextEdit={replaceResumeText} /></div>
              </div>
              <aside className="space-y-4">
                <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between"><div><p className="text-xs font-bold">ATS readiness</p><p className="mt-1 text-[10px] text-muted">Evidence-based estimate, not a guarantee</p></div><CircleHelp size={15} className="text-muted" /></div>
                  <div className="my-4 flex items-center gap-3">
                    <div className={`text-4xl font-bold tracking-tight ${percentColor}`}>{ats.score}<span className="text-base">%</span></div>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100"><div className={`h-full rounded-full ${ats.score >= 80 ? "bg-green" : ats.score >= 60 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${ats.score}%` }} /></div>
                  </div>
                  <p className="mb-3 text-[10px] leading-4 text-muted">Scores are calculated from the resume and this JD; they are never forced to 100. Add a recommended skill only after confirming it is genuinely yours.</p>
                  <div className="space-y-2.5">{ats.categories.map((category) => <div key={category.name}>
                    <div className="flex justify-between text-[10px]"><span className="text-muted">{category.name}</span><span className="font-bold">{category.score}<span className="font-normal text-muted">/{category.max}</span></span></div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-green/70" style={{ width: `${category.score / category.max * 100}%` }} /></div>
                  </div>)}</div>
                  {ats.issues.length > 0 && <div className="mt-4 border-t border-stone-100 pt-3"><p className="mb-2 text-[10px] font-bold">A few things to strengthen</p><ul className="space-y-2">{ats.issues.slice(0, 4).map((issue) => <li key={issue} className="flex gap-1.5 text-[10px] leading-4 text-muted"><span className="mt-0.5 text-amber-600">•</span>{issue}</li>)}</ul></div>}
                </section>
                <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between"><p className="text-xs font-bold">JD keywords</p><span className="rounded-full bg-paper px-2 py-1 text-[9px] text-muted">{ats.matchedKeywords.length} matched</span></div>
                  {frequency.length ? <div className="mt-3 space-y-2">{frequency.slice(0, 9).map((item) => {
                    const match = skillMatches.find((entry) => hasEquivalentSkill(entry.keyword, item.keyword) || hasEquivalentSkill(item.keyword, entry.keyword));
                    const atsMatch = ats.matchedKeywords.some((word) => hasEquivalentSkill(word, item.keyword));
                    const label = match ? skillStatusLabels[match.status] : atsMatch ? "Matched" : "Keyword";
                    const style = match ? skillStatusStyles[match.status] : atsMatch ? "bg-[#edf7ef] text-green" : "bg-stone-100 text-muted";
                    return <div key={item.keyword} className="flex items-center justify-between gap-2 text-[10px]"><span className="truncate">{item.keyword}</span><span className={`shrink-0 rounded px-1.5 py-0.5 ${style}`}>{label}</span></div>;
                  })}</div> : <p className="mt-3 text-[10px] leading-4 text-muted">Paste a job description to see relevant terms here.</p>}
                  {ats.missingKeywords.length > 0 && <button onClick={() => void generateResumeVariants()} disabled={!analysis || !jobDescription.trim() || busy === "variants" || !hasResumeDetails || reviewingImport} className="mt-4 flex w-full items-center justify-center rounded-xl bg-ink px-3 py-2.5 text-[11px] font-semibold text-white hover:bg-green disabled:cursor-not-allowed disabled:opacity-50">
                    {busy === "variants" ? <LoaderCircle className="mr-1.5 animate-spin" size={13} /> : <Sparkles className="mr-1.5" size={13} />} Run JD auto-upgrade
                  </button>}
                </section>
                {questionMatches.length > 0 && <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold">Select skills to add</p>
                    <button type="button" onClick={toggleAllUnverifiedSkills} className="text-[10px] font-semibold text-green hover:underline">
                      {questionMatches.every((match) => selectedSkills[match.keyword]) ? "Clear selection" : "Select all"}
                    </button>
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-muted">
                    All JD skills that still need confirmation are listed. Select only skills you genuinely have, then add a real example for each before adding them to your resume.
                  </p>
                  <div className="mt-3 space-y-4">
                    {questionMatches.map((question) => {
                      const requirement = requirements.find((item) => item.keyword === question.keyword);
                      const importance = requirement?.importance ?? "high";
                      const requirementType = requirement?.requirementType ?? "mandatory";
                      const isSelected = selectedSkills[question.keyword] ?? false;
                      return <div key={question.keyword} className="border-t border-stone-100 pt-3 first:border-0 first:pt-0">
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2 text-[11px] font-semibold">
                            <input type="checkbox" checked={isSelected}
                              onChange={(event) => setSelectedSkills((current) => ({ ...current, [question.keyword]: event.target.checked }))}
                              className="mt-0.5 accent-[#28734f]" />
                            <span>{question.keyword}<span className="ml-1 font-normal text-muted">({skillStatusLabels[question.status]})</span></span>
                          </label>
                          <span className="flex shrink-0 gap-1">
                            <span className={`rounded px-1.5 py-0.5 text-[9px] ${importance === "critical" ? "bg-rose-100 text-rose-800" : importance === "high" ? "bg-amber-100 text-amber-800" : importance === "medium" ? "bg-blue-50 text-blue-700" : "bg-stone-100 text-muted"}`}>{importance}</span>
                            <span className={`rounded px-1.5 py-0.5 text-[9px] ${requirementType === "mandatory" ? "bg-blue-50 text-blue-700" : requirementType === "preferred" ? "bg-violet-50 text-violet-700" : "bg-stone-100 text-muted"}`}>{requirementType}</span>
                          </span>
                        </div>
                        {question.evidence && <p className="mt-1 pl-5 text-[10px] leading-4 text-muted">{question.evidence}</p>}
                        {isSelected && <textarea value={skillEvidence[question.keyword] ?? ""} onChange={(event) => updateSkillEvidence(question.keyword, event.target.value)}
                          aria-label={`Example experience for ${question.keyword}`}
                          placeholder={`Where did you use ${question.keyword}, and what did you do? Use a real example.`}
                          className="mt-2 min-h-16 w-full rounded-lg border border-stone-200 px-2.5 py-2 text-[10px] outline-none focus:border-green" />}
                        {isSelected && resume.projects.length > 0 && <label className="mt-2 block text-[10px] font-semibold text-ink">
                          Link this evidence to an existing project (optional)
                          <select
                            value={skillProjects[question.keyword] ?? ""}
                            onChange={(event) => setSkillProjects((current) => ({ ...current, [question.keyword]: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-[10px] font-normal outline-none focus:border-green"
                          >
                            <option value="">Keep evidence in additional information</option>
                            {resume.projects.map((project, index) => (
                              <option key={`${project.name}-${index}`} value={index}>{project.name || `Untitled project ${index + 1}`}</option>
                            ))}
                          </select>
                        </label>}
                      </div>;
                    })}
                  </div>
                  <p className="mt-3 text-[10px] leading-4 text-muted" role="status">
                    {!selectedSkillMatches.length
                      ? "Select a skill you genuinely have to enable this action."
                      : selectedMissingEvidence.length
                        ? `Add a real example for: ${selectedMissingEvidence.map((match) => match.keyword).join(", ")}.`
                        : "Confirmed skills will appear in the resume preview. You can also link their evidence to an existing project."}
                  </p>
                  <button onClick={applySelectedSkills} disabled={!selectedSkillMatches.length || selectedMissingEvidence.length > 0 || Boolean(busy)}
                    className="mt-4 w-full rounded-lg bg-green px-3 py-2.5 text-[11px] font-semibold text-white hover:bg-[#1d6549] disabled:cursor-not-allowed disabled:opacity-50">
                    {selectedSkillMatches.length ? `Add ${selectedSkillMatches.length} confirmed ${selectedSkillMatches.length === 1 ? "skill" : "skills"} to resume` : "Select skills to add"}
                  </button>
                </section>}
                {projectBrief && <section className="rounded-2xl border border-violet-200 bg-violet-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-violet-950">JD-aligned project idea</p>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[9px] text-violet-800">Practice only</span>
                  </div>
                  <p className="mt-2 text-[10px] font-semibold text-violet-950">{jobTitle || "Target-role"} portfolio project</p>
                  <p className="mt-1 text-[10px] leading-4 text-violet-900">Practice: {projectSkillGaps.map((match) => match.keyword).join(", ")}</p>
                  <p className="mt-2 text-[10px] leading-4 text-violet-800">This idea is not added as completed experience. Build it first, then add your actual work and results under Projects.</p>
                  <button type="button" onClick={copyProjectBrief} className="mt-3 w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-[10px] font-semibold text-violet-900 hover:bg-violet-100">
                    Copy project brief
                  </button>
                </section>}
              </aside>
            </div>
          </div>
        </section>
        {previewTemplate && <div className="fixed inset-0 z-[60] overflow-y-auto bg-ink/70 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewTemplateId(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="template-preview-heading" className="mx-auto my-2 max-w-6xl rounded-2xl bg-white p-4 shadow-2xl sm:my-8 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-wider text-green">Full template preview</p><h2 id="template-preview-heading" className="mt-1 text-xl font-bold">{previewTemplate.name}</h2></div>
              <button type="button" aria-label="Close template preview" onClick={() => setPreviewTemplateId(null)} className="rounded-lg p-2 hover:bg-stone-100"><X size={18} /></button>
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div className="min-w-0">
                {!hasResumeDetails && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Sample preview uses fictional content only. It will not be added to your resume.</p>}
                <div className="max-h-[70vh] overflow-auto rounded-xl bg-stone-100 p-3 sm:p-5">
                  <ResumePreview resume={hasResumeDetails ? resume : sampleTemplateResume} template={previewTemplate.id} />
                </div>
              </div>
              <aside className="space-y-4">
                <p className="text-sm leading-6 text-muted">{previewTemplate.description}</p>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-green/10 px-2.5 py-1 text-[10px] font-semibold text-green">{previewTemplate.atsCompatibility}</span>
                  <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px]">{previewTemplate.recommendedLength}</span>
                </div>
                <div><p className="text-xs font-bold">Recommended for</p><p className="mt-1 text-xs text-muted">{previewTemplate.careerLevel} · {previewTemplate.industry}</p></div>
                <div>
                  <p className="mb-2 text-xs font-bold">Customize color</p>
                  <div className="flex flex-wrap gap-2">
                    {resumeTemplates.filter((item) => item.layout === previewTemplate.layout).map((variant) =>
                      <button key={variant.id} type="button" aria-label={`${variant.paletteName} color`} aria-pressed={variant.id === previewTemplate.id}
                        onClick={() => setPreviewTemplateId(variant.id)} className={`h-8 w-8 rounded-full border-2 ${variant.id === previewTemplate.id ? "border-ink ring-2 ring-green" : "border-white ring-1 ring-stone-300"}`} style={{ backgroundColor: variant.accent }} />
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => { chooseTemplate(previewTemplate.id); setPreviewTemplateId(null); }}
                  className="w-full rounded-xl bg-green px-4 py-3 text-sm font-semibold text-white hover:bg-[#1d6549]">Use This Template</button>
                <button type="button" onClick={() => setPreviewTemplateId(null)} className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm font-semibold hover:border-green">Back to Templates</button>
              </aside>
            </div>
          </section>
        </div>}
        {modal && <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="export-heading" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between"><div><h2 id="export-heading" className="text-lg font-bold">Ready to take it with you?</h2><p className="mt-1 text-sm text-muted">Choose an editable Word file or print-ready PDF.</p></div><button aria-label="Close export dialog" onClick={() => setModal(false)}><X size={18} /></button></div>
            <div className="mt-5 grid gap-3">
              <button onClick={printResume} className="flex items-center justify-between rounded-xl border border-stone-200 p-4 text-left hover:border-green hover:bg-[#f8faf6]"><span><span className="block text-sm font-bold">PDF</span><span className="mt-1 block text-xs text-muted">Text-selectable · Save as PDF in print dialog</span></span><ArrowRight size={17} /></button>
              <button onClick={downloadDocx} disabled={busy === "export"} className="flex items-center justify-between rounded-xl border border-stone-200 p-4 text-left hover:border-green hover:bg-[#f8faf6] disabled:opacity-50"><span><span className="block text-sm font-bold">Word (.docx)</span><span className="mt-1 block text-xs text-muted">Editable document · ATS-friendly layout</span></span>{busy === "export" ? <LoaderCircle className="animate-spin" size={17} /> : <ArrowRight size={17} />}</button>
              <button onClick={downloadLatex} disabled={busy === "latex"} className="flex items-center justify-between rounded-xl border border-stone-200 p-4 text-left hover:border-green hover:bg-[#f8faf6] disabled:opacity-50"><span><span className="block text-sm font-bold">LaTeX source (.tex)</span><span className="mt-1 block text-xs text-muted">Editable source · no server-side compilation</span></span>{busy === "latex" ? <LoaderCircle className="animate-spin" size={17} /> : <ArrowRight size={17} />}</button>
            </div>
            <p className="mt-4 text-[10px] leading-4 text-muted">Always review your resume for accuracy. ATS scores are estimates and vary between employers.</p>
          </section>
        </div>}
      </div>
      <div className="print-only hidden"><ResumePreview resume={resume} template={template} /></div>
    </main>
  );
}
