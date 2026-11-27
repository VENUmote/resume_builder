const families = [
  { id: "classic", name: "Classic", note: "Traditional section rules and clear hierarchy" },
  { id: "executive", name: "Executive", note: "Confident heading and polished spacing" },
  { id: "modern", name: "Modern", note: "Contemporary accent and generous whitespace" },
  { id: "compact", name: "Compact", note: "Space-conscious for dense work histories" },
  { id: "editorial", name: "Editorial", note: "Refined serif headings with readable body text" },
  { id: "minimal", name: "Minimal", note: "Quiet typography and restrained dividers" },
  { id: "technical", name: "Technical", note: "Direct, structured style for technical roles" },
  { id: "elegant", name: "Elegant", note: "Balanced whitespace and subtle accents" }
] as const;

const palettes = [
  { id: "slate", name: "Slate", accent: "#475569" },
  { id: "navy", name: "Navy", accent: "#1e3a8a" },
  { id: "teal", name: "Teal", accent: "#0f766e" },
  { id: "blue", name: "Blue", accent: "#2563eb" },
  { id: "burgundy", name: "Burgundy", accent: "#9f1239" }
] as const;

export const resumeTemplates = families.flatMap((family) =>
  palettes.map((palette) => ({
    id: `${family.id}-${palette.id}`,
    name: `${family.name} · ${palette.name}`,
    family: family.id,
    familyName: family.name,
    palette: palette.id,
    paletteName: palette.name,
    accent: palette.accent,
    note: family.note
  }))
);

export type ResumeTemplateId = typeof resumeTemplates[number]["id"];

const legacyTemplateIds: Record<string, ResumeTemplateId> = {
  classic: "classic-slate",
  modern: "modern-teal",
  compact: "compact-slate",
  serif: "editorial-burgundy",
  minimal: "minimal-slate"
};

export function getResumeTemplate(id?: string | null) {
  const resolvedId = id ? legacyTemplateIds[id] ?? id : "classic-slate";
  return resumeTemplates.find((template) => template.id === resolvedId) ?? resumeTemplates[0];
}

export function isResumeTemplateId(id: unknown): id is ResumeTemplateId {
  return typeof id === "string" && resumeTemplates.some((template) => template.id === id);
}
