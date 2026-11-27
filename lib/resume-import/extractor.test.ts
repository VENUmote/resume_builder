import { extractResumeFromText } from "@/lib/resume-import/extractor";

const resumeText = `Jordan Lee
jordan.lee@example.com | +1 555 010 1234 | Austin, TX
https://linkedin.com/in/jordanlee

PROFESSIONAL SUMMARY
Frontend engineer building accessible React applications.

PROFESSIONAL EXPERIENCE
Frontend Engineer at Brightside Software
Jan 2022 – Present
- Built React and TypeScript interfaces.
- Improved accessibility for customer workflows.
Software Developer at Northwind
Jun 2019 – Dec 2021
- Delivered JavaScript features and tests.

ACADEMIC BACKGROUND
University of Texas at Austin
Bachelor of Science, Computer Science
2019

PROJECTS
Open Source Dashboard
- Built a dashboard using React and PostgreSQL.
https://github.com/jordanlee/dashboard
Portfolio Site
- Designed and deployed a personal website.

CERTIFICATIONS
AWS Certified Developer, issued by Amazon 2023 https://example.com/credential

AWARDS
- Dean's List 2018

COMMUNITY NOTES:
Volunteered at the local code club.`;

describe("resume extraction", () => {
  it("normalizes heading variations and preserves repeated records and links", () => {
    const result = extractResumeFromText(resumeText);
    expect(result.resume.personal.name).toBe("Jordan Lee");
    expect(result.resume.personal.email).toBe("jordan.lee@example.com");
    expect(result.resume.personal.linkedin).toContain("linkedin.com/in/jordanlee");
    expect(result.resume.experience).toHaveLength(2);
    expect(result.resume.projects).toHaveLength(2);
    expect(result.resume.projects[0].githubLink).toContain("github.com/jordanlee/dashboard");
    expect(result.resume.education[0].degree).toContain("Bachelor of Science");
    expect(result.resume.certifications[0].credentialUrl).toContain("example.com/credential");
    expect(result.resume.awards).toContain("Dean's List 2018");
    expect(result.resume.customSections[0].heading).toBe("COMMUNITY NOTES");
    expect(result.warnings).toEqual([]);
  });

  it("does not return an empty profile when headings are unknown", () => {
    const result = extractResumeFromText("ALEX MORGAN\nalex@example.com\nUnique content with an unusual section layout.");
    expect(result.resume.personal.name).toBe("ALEX MORGAN");
    expect(result.resume.personal.email).toBe("alex@example.com");
    expect(result.extractionConfidence).toBeGreaterThan(0);
    expect(result.warnings).toContain("No standard section headings were detected. Review the original text and extracted fields.");
  });

  it("rejects empty document text instead of creating an empty resume", () => {
    expect(() => extractResumeFromText("  \n ")).toThrow(/No readable text/);
  });
});
