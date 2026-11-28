import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { NextResponse } from "next/server";
import { ResumeSchema } from "@/lib/resume";
import { getResumeTemplate, normalizeSectionOrder, type ResumeSectionId } from "@/lib/resume-templates";

function section(title: string, lines: Paragraph[], accent: string) {
  if (!lines.length) return [];
  return [
    new Paragraph({
      children: [new TextRun({ text: title.toUpperCase(), bold: true, color: accent, size: 22 })],
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 100 }
    }),
    ...lines
  ];
}

function bulletParagraphs(lines: string[]) {
  return lines.map((line) => new Paragraph({
    text: line,
    bullet: { level: 0 },
    indent: { left: 360, hanging: 180 }
  }));
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ResumeSchema.safeParse(body?.resume);
  if (!parsed.success) return NextResponse.json({ error: "Resume data is invalid." }, { status: 400 });
  const resume = parsed.data;
  const template = getResumeTemplate(typeof body?.template === "string" ? body.template : undefined);
  const sectionOrder = normalizeSectionOrder(template, resume.sectionOrder);
  const accent = template.accent.slice(1);
  const alignment = template.layout === "centered" ? AlignmentType.CENTER : AlignmentType.LEFT;
  const sections: Record<ResumeSectionId, Paragraph[]> = {
    summary: section("Professional Summary", resume.summary ? [new Paragraph(resume.summary)] : [], accent),
    experience: section("Experience", resume.experience.flatMap((item) => [
      new Paragraph({ children: [new TextRun({ text: `${item.role}${item.company ? ` | ${item.company}` : ""}`, bold: true })] }),
      ...bulletParagraphs([...item.bullets, ...item.responsibilities, ...item.achievements]),
      ...(item.technologies.length ? [new Paragraph(`Technologies: ${item.technologies.join(", ")}`)] : [])
    ]), accent),
    internships: section("Internships", resume.internships.flatMap((item) => [
      new Paragraph({ children: [new TextRun({ text: `${item.position}${item.organization ? ` | ${item.organization}` : ""}`, bold: true })] }),
      ...bulletParagraphs([...item.responsibilities, ...item.outcomes]),
      ...(item.technologies.length ? [new Paragraph(`Technologies: ${item.technologies.join(", ")}`)] : [])
    ]), accent),
    skills: section("Skills", [...new Set(Object.values(resume.skills).flat())].length
      ? [new Paragraph([...new Set(Object.values(resume.skills).flat())].join(", "))]
      : [], accent),
    projects: section("Projects", resume.projects.flatMap((item) => [
      new Paragraph({ children: [new TextRun({ text: `${item.name}${item.tech ? ` | ${item.tech}` : ""}${item.duration ? ` | ${item.duration}` : ""}: `, bold: true }), new TextRun(`${item.description}${item.link ? ` | ${item.link}` : ""}`)] }),
      ...bulletParagraphs([...item.responsibilities, ...item.achievements])
    ]), accent),
    education: section("Education", resume.education.flatMap((item) => [
      new Paragraph([item.degree, item.field, item.institution, item.location, item.year, item.startYear, item.gpa, item.percentage].filter(Boolean).join(" | ")),
      ...bulletParagraphs([...item.coursework.map((course) => `Coursework: ${course}`), ...item.academicAchievements])
    ]), accent),
    certifications: section("Certifications", resume.certifications.map((item) =>
      new Paragraph([item.name, item.issuer, item.year, item.credentialUrl].filter(Boolean).join(" | "))
    ), accent),
    achievements: section("Achievements", bulletParagraphs(resume.achievements), accent),
    awards: section("Awards", bulletParagraphs(resume.awards), accent),
    publications: section("Publications", bulletParagraphs(resume.publications), accent),
    languages: section("Languages", bulletParagraphs(resume.languages), accent),
    volunteerExperience: section("Volunteer Experience", bulletParagraphs(resume.volunteerExperience), accent),
    leadership: section("Leadership", bulletParagraphs(resume.leadership), accent),
    additionalInformation: section("Additional Information", bulletParagraphs(resume.additionalInformation), accent),
    customSections: resume.customSections.flatMap((custom) => section(custom.heading, bulletParagraphs(custom.content), accent))
  };
  const paragraphs: Paragraph[] = [
    new Paragraph({
      children: [new TextRun({ text: resume.personal.name || "Your Name", bold: true, color: accent, size: 32 })],
      heading: HeadingLevel.TITLE,
      alignment
    }),
    new Paragraph({ alignment, children: [new TextRun([
      resume.personal.email, resume.personal.phone, resume.personal.location,
      resume.personal.linkedin, resume.personal.github, resume.personal.portfolio, resume.personal.website
    ].filter(Boolean).join(" | "))] }),
    ...sectionOrder.flatMap((id) => sections[id])
  ];
  const document = new Document({
    styles: { default: { document: { run: { font: template.fontFamily, size: 22 } } } },
    sections: [{ properties: {}, children: paragraphs }]
  });
  const buffer = await Packer.toBuffer(document);
  const safePart = (value: string) => value.trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  const jobTitle = typeof body?.jobTitle === "string" ? body.jobTitle : "";
  const safeName = [safePart(resume.personal.name || "Resume"), safePart(jobTitle), "Resume"].filter(Boolean).join("_");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${safeName}_Resume.docx"`
    }
  });
}
