import { emptyResume, ResumeSchema } from "@/lib/resume";
import { mergeVerifiedExtraction } from "@/lib/resume-import/validator";

describe("extraction fact validation", () => {
  it("filters ungrounded AI claims and keeps every deterministic source record", () => {
    const source = `Jordan Lee
Experience
Frontend Engineer at Brightside
Jan 2022 – Present
- Built React interfaces.
Skills
React, TypeScript`;
    const original = ResumeSchema.parse({
      ...emptyResume,
      personal: { ...emptyResume.personal, name: "Jordan Lee" },
      experience: [{
        role: "Frontend Engineer",
        company: "Brightside",
        startDate: "Jan 2022",
        endDate: "Present",
        bullets: ["Built React interfaces."]
      }],
      skills: { ...emptyResume.skills, technical: ["React", "TypeScript"] }
    });
    const candidate = ResumeSchema.parse({
      ...original,
      experience: [
        ...original.experience,
        { company: "Invented Inc", role: "Staff Engineer", bullets: ["Reduced latency by 99%"] }
      ],
      skills: { ...original.skills, frameworks: ["Spring Boot"] },
      certifications: [{ name: "Invented Certification", issuer: "Fake Board" }]
    });

    const result = mergeVerifiedExtraction(candidate, original, source);
    expect(result.resume.experience).toHaveLength(1);
    expect(result.resume.experience[0].bullets).toContain("Built React interfaces.");
    expect(result.resume.skills.frameworks).toEqual([]);
    expect(result.resume.certifications).toEqual([]);
    expect(result.warning).toMatch(/could not be verified/i);
  });
});
