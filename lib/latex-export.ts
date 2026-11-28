import type { Resume } from "@/lib/resume";
import { getResumeTemplate, normalizeSectionOrder, type ResumeSectionId } from "@/lib/resume-templates";

export function escapeLatex(value: string) {
  return value.replace(/[\\{}$&#_%^~]/g, (character) => {
    if (character === "\\") return "\\textbackslash{}";
    if (character === "^") return "\\textasciicircum{}";
    if (character === "~") return "\\textasciitilde{}";
    return `\\${character}`;
  });
}

export function createLatexResume(resume: Resume, templateId?: string) {
  const template = getResumeTemplate(templateId);
  const lines: Record<ResumeSectionId, string[]> = {
    summary: resume.summary ? [escapeLatex(resume.summary)] : [],
    experience: resume.experience.flatMap((item) => [
      `\\textbf{${escapeLatex([item.role, item.company].filter(Boolean).join(" | "))}}${item.startDate || item.endDate ? ` \\hfill ${escapeLatex([item.startDate, item.endDate].filter(Boolean).join(" -- "))}` : ""}`,
      ...[...item.bullets, ...item.responsibilities, ...item.achievements].filter(Boolean).map(escapeLatex),
      ...(item.technologies.length ? [`Technologies: ${escapeLatex(item.technologies.join(", "))}`] : [])
    ]),
    internships: resume.internships.flatMap((item) => [
      `\\textbf{${escapeLatex([item.position, item.organization].filter(Boolean).join(" | "))}}${item.duration ? ` \\hfill ${escapeLatex(item.duration)}` : ""}`,
      ...[...item.responsibilities, ...item.outcomes].filter(Boolean).map(escapeLatex),
      ...(item.technologies.length ? [`Technologies: ${escapeLatex(item.technologies.join(", "))}`] : [])
    ]),
    skills: Object.entries(resume.skills)
      .filter(([, values]) => values.length > 0)
      .map(([category, values]) => `\\textbf{${escapeLatex(category.replace(/([A-Z])/g, " $1"))}:} ${escapeLatex([...new Set(values)].join(", "))}`),
    projects: resume.projects.flatMap((item) => [
      `\\textbf{${escapeLatex([item.name, item.tech].filter(Boolean).join(" | "))}}${item.duration ? ` \\hfill ${escapeLatex(item.duration)}` : ""}`,
      ...[item.description, item.link, ...item.responsibilities, ...item.achievements].filter(Boolean).map(escapeLatex)
    ]),
    education: resume.education.map((item) =>
      escapeLatex([item.degree, item.field, item.institution, item.location, item.year, item.gpa && `GPA ${item.gpa}`, item.percentage].filter(Boolean).join(" | "))
    ),
    certifications: resume.certifications.map((item) =>
      escapeLatex([item.name, item.issuer, item.year || item.date, item.credentialUrl].filter(Boolean).join(" | "))
    ),
    achievements: resume.achievements.map(escapeLatex),
    awards: resume.awards.map(escapeLatex),
    publications: resume.publications.map(escapeLatex),
    languages: resume.languages.map(escapeLatex),
    volunteerExperience: resume.volunteerExperience.map(escapeLatex),
    leadership: resume.leadership.map(escapeLatex),
    additionalInformation: resume.additionalInformation.map(escapeLatex),
    customSections: resume.customSections.flatMap((section) => [
      `\\subsection*{${escapeLatex(section.heading)}}`,
      ...section.content.map(escapeLatex)
    ])
  };
  const sectionNames: Record<ResumeSectionId, string> = {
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
  const order = normalizeSectionOrder(template, resume.sectionOrder);
  const content = order.flatMap((section) => {
    const sectionLines = lines[section];
    if (!sectionLines.length) return [];
    if (section === "customSections") return sectionLines.map((line) => `${line}\n`);
    const rendered = sectionLines.map((line) => `\\noindent ${line}\\\\`).join("\n");
    return [`\\section*{${escapeLatex(sectionNames[section])}}\n${rendered}\n`];
  });
  const contact = [
    resume.personal.email,
    resume.personal.phone,
    resume.personal.location,
    resume.personal.linkedin,
    resume.personal.github,
    resume.personal.portfolio,
    resume.personal.website
  ].filter(Boolean).map(escapeLatex).join(" \\textbar{} ");

  return [
    "\\documentclass[10pt]{article}",
    "\\usepackage[margin=0.65in]{geometry}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage{hyperref}",
    "\\usepackage{enumitem}",
    "\\setlist{nosep,leftmargin=*}",
    "\\setlength{\\parindent}{0pt}",
    "\\begin{document}",
    `\\begin{center}\\textbf{\\Large ${escapeLatex(resume.personal.name || "Your Name")}}\\\\`,
    `${contact}\\end{center}`,
    ...content,
    "\\end{document}",
    ""
  ].join("\n");
}
