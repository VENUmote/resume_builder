"use client";

import { Fragment, type FocusEvent, type ReactNode } from "react";
import type { Resume } from "@/lib/resume";
import { getResumeTemplate, normalizeSectionOrder, type ResumeSectionId } from "@/lib/resume-templates";

function InlineResumeText({ value, editable, onCommit, className }: {
  value: string;
  editable: boolean;
  onCommit?: (value: string) => void;
  className?: string;
}) {
  function commit(event: FocusEvent<HTMLElement>) {
    const updated = event.currentTarget.textContent ?? "";
    if (updated !== value) onCommit?.(updated);
  }
  return <span
    contentEditable={editable}
    suppressContentEditableWarning
    onBlur={editable ? commit : undefined}
    className={`${className ?? ""} ${editable ? "cursor-text rounded-sm outline-none hover:bg-amber-50 focus:bg-amber-50 focus:ring-1 focus:ring-amber-300" : ""}`}
  >{value}</span>;
}

export default function ResumePreview({ resume, template = "classic", editable = false, onTextEdit }: {
  resume: Resume;
  template?: string;
  editable?: boolean;
  onTextEdit?: (path: string, value: string) => void;
}) {
  const selectedTemplate = getResumeTemplate(template);
  const sectionOrder = normalizeSectionOrder(selectedTemplate, resume.sectionOrder);
  const skillGroups = Object.entries(resume.skills)
    .map(([key, entries]) => ({
      key,
      category: key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()),
      skills: [...new Set(entries.filter(Boolean))]
    }))
    .filter((group) => group.skills.length > 0);

  const sections: Record<ResumeSectionId, ReactNode> = {
    summary: resume.summary ? <section><h2>Professional Summary</h2><p><InlineResumeText value={resume.summary} editable={editable} onCommit={(value) => onTextEdit?.("summary", value)} /></p></section> : null,
    experience: resume.experience.length > 0 ? <section><h2>Experience</h2>
      {resume.experience.map((item, index) => <div key={`${item.company}-${index}`} className="mb-3">
        <div className="flex flex-wrap justify-between gap-1">
          <p className="font-bold"><InlineResumeText value={item.role} editable={editable} onCommit={(value) => onTextEdit?.(`experience:${index}:role`, value)} />{item.company ? <> | <InlineResumeText value={item.company} editable={editable} onCommit={(value) => onTextEdit?.(`experience:${index}:company`, value)} /></> : null}</p>
          <p><InlineResumeText value={[item.startDate, item.endDate].filter(Boolean).join(" – ")} editable={editable} onCommit={(value) => onTextEdit?.(`experience:${index}:dates`, value)} /></p>
        </div>
        {item.location && <p className="text-stone-600"><InlineResumeText value={item.location} editable={editable} onCommit={(value) => onTextEdit?.(`experience:${index}:location`, value)} /></p>}
        <ul>{[...item.bullets, ...item.responsibilities, ...item.achievements].filter(Boolean).map((bullet, bulletIndex) => <li key={bulletIndex}><InlineResumeText value={bullet} editable={editable} onCommit={(value) => onTextEdit?.(`experience:${index}:bullet:${bulletIndex}`, value)} /></li>)}</ul>
        {item.technologies.length > 0 && <p><strong>Technologies:</strong> <InlineResumeText value={item.technologies.join(", ")} editable={editable} onCommit={(value) => onTextEdit?.(`experience:${index}:technologies`, value)} /></p>}
      </div>)}
    </section> : null,
    internships: resume.internships.length > 0 ? <section><h2>Internships</h2>
      {resume.internships.map((item, index) => <div key={`${item.organization}-${index}`} className="mb-3">
        <p className="font-bold"><InlineResumeText value={item.position} editable={editable} onCommit={(value) => onTextEdit?.(`internship:${index}:position`, value)} />{item.organization ? <> | <InlineResumeText value={item.organization} editable={editable} onCommit={(value) => onTextEdit?.(`internship:${index}:organization`, value)} /></> : null}{item.duration ? <> | <InlineResumeText value={item.duration} editable={editable} onCommit={(value) => onTextEdit?.(`internship:${index}:duration`, value)} /></> : null}</p>
        <ul>{[...item.responsibilities, ...item.outcomes].filter(Boolean).map((line, lineIndex) => <li key={lineIndex}><InlineResumeText value={line} editable={editable} onCommit={(value) => onTextEdit?.(`internship:${index}:bullet:${lineIndex}`, value)} /></li>)}</ul>
        {item.technologies.length > 0 && <p><strong>Technologies:</strong> <InlineResumeText value={item.technologies.join(", ")} editable={editable} onCommit={(value) => onTextEdit?.(`internship:${index}:technologies`, value)} /></p>}
      </div>)}
    </section> : null,
    skills: skillGroups.length > 0 ? <section><h2>Skills</h2>
      {skillGroups.map((group) => <p key={group.category}><strong>{group.category}:</strong> <InlineResumeText value={group.skills.join(", ")} editable={editable} onCommit={(value) => onTextEdit?.(`skills:${group.key}`, value)} /></p>)}
    </section> : null,
    projects: resume.projects.length > 0 ? <section><h2>Projects</h2>
      {resume.projects.map((item, index) => <div key={`${item.name}-${index}`} className="mb-2">
        <p><strong><InlineResumeText value={item.name} editable={editable} onCommit={(value) => onTextEdit?.(`project:${index}:name`, value)} /></strong>{item.tech ? <> | <InlineResumeText value={item.tech} editable={editable} onCommit={(value) => onTextEdit?.(`project:${index}:tech`, value)} /></> : null}{item.duration ? ` | ${item.duration}` : ""}{item.description ? <> — <InlineResumeText value={item.description} editable={editable} onCommit={(value) => onTextEdit?.(`project:${index}:description`, value)} /></> : null}{item.link ? ` | ${item.link}` : ""}</p>
        {[...item.responsibilities, ...item.achievements].length > 0 && <ul>{[...item.responsibilities, ...item.achievements].map((line, lineIndex) => <li key={lineIndex}><InlineResumeText value={line} editable={editable} onCommit={(value) => onTextEdit?.(`project:${index}:bullet:${lineIndex}`, value)} /></li>)}</ul>}
      </div>)}
    </section> : null,
    education: resume.education.length > 0 ? <section><h2>Education</h2>
      {resume.education.map((item, index) => <div key={`${item.institution}-${index}`} className="mb-2">
        <p><strong><InlineResumeText value={item.institution} editable={editable} onCommit={(value) => onTextEdit?.(`education:${index}:institution`, value)} /></strong>{[item.degree, item.field, item.location, item.year, item.gpa && `GPA ${item.gpa}`, item.percentage].filter(Boolean).map((value) => ` | ${value}`)}</p>
        {item.coursework.length > 0 && <p><strong>Coursework:</strong> {item.coursework.join(", ")}</p>}
        {item.academicAchievements.length > 0 && <ul>{item.academicAchievements.map((achievement, i) => <li key={i}><InlineResumeText value={achievement} editable={editable} onCommit={(value) => onTextEdit?.(`education:${index}:achievement:${i}`, value)} /></li>)}</ul>}
      </div>)}
    </section> : null,
    certifications: resume.certifications.length > 0 ? <section><h2>Certifications</h2>
      {resume.certifications.map((item, index) => <p key={`${item.name}-${index}`}><InlineResumeText value={[item.name, item.issuer, item.year || item.date, item.credentialUrl].filter(Boolean).join(" | ")} editable={editable} onCommit={(value) => onTextEdit?.(`certification:${index}`, value)} /></p>)}
    </section> : null,
    achievements: resume.achievements.length > 0 ? <section><h2>Achievements</h2><ul>{resume.achievements.map((item, index) => <li key={index}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`list:achievements:${index}`, value)} /></li>)}</ul></section> : null,
    awards: resume.awards.length > 0 ? <section><h2>Awards</h2><ul>{resume.awards.map((item, index) => <li key={index}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`list:awards:${index}`, value)} /></li>)}</ul></section> : null,
    publications: resume.publications.length > 0 ? <section><h2>Publications</h2><ul>{resume.publications.map((item, index) => <li key={index}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`list:publications:${index}`, value)} /></li>)}</ul></section> : null,
    languages: resume.languages.length > 0 ? <section><h2>Languages</h2><p><InlineResumeText value={resume.languages.join(", ")} editable={editable} onCommit={(value) => onTextEdit?.("languages", value)} /></p></section> : null,
    volunteerExperience: resume.volunteerExperience.length > 0 ? <section><h2>Volunteer Experience</h2><ul>{resume.volunteerExperience.map((item, index) => <li key={index}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`list:volunteerExperience:${index}`, value)} /></li>)}</ul></section> : null,
    leadership: resume.leadership.length > 0 ? <section><h2>Leadership</h2><ul>{resume.leadership.map((item, index) => <li key={index}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`list:leadership:${index}`, value)} /></li>)}</ul></section> : null,
    additionalInformation: resume.additionalInformation.length > 0 ? <section><h2>Additional Information</h2><ul>{resume.additionalInformation.map((item, index) => <li key={index}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`list:additionalInformation:${index}`, value)} /></li>)}</ul></section> : null,
    customSections: resume.customSections.map((section, index) =>
      <section key={`${section.heading}-${index}`}><h2><InlineResumeText value={section.heading} editable={editable} onCommit={(value) => onTextEdit?.(`custom:${index}:heading`, value)} /></h2><ul>{section.content.map((item, lineIndex) => <li key={lineIndex}><InlineResumeText value={item} editable={editable} onCommit={(value) => onTextEdit?.(`custom:${index}:content:${lineIndex}`, value)} /></li>)}</ul></section>
    )
  };

  const contactFields = [
    ["email", resume.personal.email], ["phone", resume.personal.phone], ["location", resume.personal.location],
    ["linkedin", resume.personal.linkedin], ["github", resume.personal.github],
    ["portfolio", resume.personal.portfolio], ["website", resume.personal.website]
  ] as const;
  const contactItems = contactFields.filter(([, value]) => value);

  return (
    <article className={`resume-paper template-family-${selectedTemplate.family} template-layout-${selectedTemplate.layout} template-palette-${selectedTemplate.palette} mx-auto min-h-[900px] max-w-[760px] p-10 shadow-card`}>
      <header className="border-b border-stone-200 pb-4">
        <h1><InlineResumeText value={resume.personal.name || "Your Name"} editable={editable} onCommit={(value) => onTextEdit?.("personal:name", value)} /></h1>
        <p className="mt-2 text-[10px] text-stone-600">
          {contactItems.length
            ? contactItems.map(([field, value], index) => <Fragment key={field}>{index > 0 ? "  |  " : ""}<InlineResumeText value={value} editable={editable} onCommit={(next) => onTextEdit?.(`personal:${field}`, next)} /></Fragment>)
            : "Email  |  Phone  |  Location  |  LinkedIn"}
        </p>
      </header>
      {sectionOrder.map((section) => <Fragment key={section}>{sections[section]}</Fragment>)}
    </article>
  );
}
