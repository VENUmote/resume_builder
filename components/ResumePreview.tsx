"use client";

import type { Resume } from "@/lib/resume";
import { getResumeTemplate } from "@/lib/resume-templates";

export default function ResumePreview({ resume, template = "classic" }: { resume: Resume; template?: string }) {
  const selectedTemplate = getResumeTemplate(template);
  const skillGroups = Object.entries(resume.skills)
    .map(([category, entries]) => ({
      category: category.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()),
      skills: [...new Set(entries.filter(Boolean))]
    }))
    .filter((group) => group.skills.length > 0);
  return (
    <article className={`resume-paper template-family-${selectedTemplate.family} template-palette-${selectedTemplate.palette} mx-auto min-h-[900px] max-w-[760px] p-10 shadow-card`}>
      <header className="border-b border-stone-200 pb-4">
        <h1>{resume.personal.name || "Your Name"}</h1>
        <p className="mt-2 text-[10px] text-stone-600">
          {[resume.personal.email, resume.personal.phone, resume.personal.location, resume.personal.linkedin, resume.personal.github, resume.personal.portfolio, resume.personal.website].filter(Boolean).join("  |  ") || "Email  |  Phone  |  Location  |  LinkedIn"}
        </p>
      </header>
      {resume.summary && <section><h2>Professional Summary</h2><p>{resume.summary}</p></section>}
      {resume.experience.length > 0 && <section><h2>Experience</h2>
        {resume.experience.map((item, index) => <div key={`${item.company}-${index}`} className="mb-3">
          <div className="flex flex-wrap justify-between gap-1">
            <p className="font-bold">{item.role}{item.company ? ` | ${item.company}` : ""}</p>
            <p>{[item.startDate, item.endDate].filter(Boolean).join(" – ")}</p>
          </div>
          {(item.location) && <p className="text-stone-600">{item.location}</p>}
          <ul>{[...item.bullets, ...item.responsibilities, ...item.achievements].filter(Boolean).map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}</ul>
          {item.technologies.length > 0 && <p><strong>Technologies:</strong> {item.technologies.join(", ")}</p>}
        </div>)}
      </section>}
      {resume.internships.length > 0 && <section><h2>Internships</h2>
        {resume.internships.map((item, index) => <div key={`${item.organization}-${index}`} className="mb-3">
          <p className="font-bold">{item.position}{item.organization ? ` | ${item.organization}` : ""}{item.duration ? ` | ${item.duration}` : ""}</p>
          <ul>{[...item.responsibilities, ...item.outcomes].map((line, lineIndex) => <li key={lineIndex}>{line}</li>)}</ul>
          {item.technologies.length > 0 && <p><strong>Technologies:</strong> {item.technologies.join(", ")}</p>}
        </div>)}
      </section>}
      {resume.education.length > 0 && <section><h2>Education</h2>
        {resume.education.map((item, index) => <div key={`${item.institution}-${index}`} className="mb-2">
          <p><strong>{item.institution}</strong>{[item.degree, item.field, item.location, item.year, item.gpa && `GPA ${item.gpa}`, item.percentage].filter(Boolean).map((value) => ` | ${value}`)}</p>
          {item.coursework.length > 0 && <p><strong>Coursework:</strong> {item.coursework.join(", ")}</p>}
          {item.academicAchievements.length > 0 && <ul>{item.academicAchievements.map((achievement, i) => <li key={i}>{achievement}</li>)}</ul>}
        </div>)}
      </section>}
      {skillGroups.length > 0 && <section><h2>Skills</h2>
        {skillGroups.map((group) => <p key={group.category}><strong>{group.category}:</strong> {group.skills.join(", ")}</p>)}
      </section>}
      {resume.projects.length > 0 && <section><h2>Projects</h2>
        {resume.projects.map((item, index) => <div key={`${item.name}-${index}`} className="mb-2">
          <p><strong>{item.name}</strong>{item.tech ? ` | ${item.tech}` : ""}{item.duration ? ` | ${item.duration}` : ""}{item.description ? ` — ${item.description}` : ""}{item.link ? ` | ${item.link}` : ""}</p>
          {[...item.responsibilities, ...item.achievements].length > 0 && <ul>{[...item.responsibilities, ...item.achievements].map((line, i) => <li key={i}>{line}</li>)}</ul>}
        </div>)}
      </section>}
      {resume.certifications.length > 0 && <section><h2>Certifications</h2>
        {resume.certifications.map((item, index) => <p key={`${item.name}-${index}`}>{[item.name, item.issuer, item.year || item.date, item.credentialUrl].filter(Boolean).join(" | ")}</p>)}
      </section>}
      {resume.achievements.length > 0 && <section><h2>Achievements</h2><ul>{resume.achievements.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
      {resume.awards.length > 0 && <section><h2>Awards</h2><ul>{resume.awards.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
      {resume.publications.length > 0 && <section><h2>Publications</h2><ul>{resume.publications.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
      {resume.languages.length > 0 && <section><h2>Languages</h2><p>{resume.languages.join(", ")}</p></section>}
      {resume.volunteerExperience.length > 0 && <section><h2>Volunteer Experience</h2><ul>{resume.volunteerExperience.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
      {resume.leadership.length > 0 && <section><h2>Leadership</h2><ul>{resume.leadership.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
      {resume.additionalInformation.length > 0 && <section><h2>Additional Information</h2><ul>{resume.additionalInformation.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
      {resume.customSections.map((section, index) => <section key={`${section.heading}-${index}`}><h2>{section.heading}</h2><ul>{section.content.map((item, lineIndex) => <li key={lineIndex}>{item}</li>)}</ul></section>)}
    </article>
  );
}
