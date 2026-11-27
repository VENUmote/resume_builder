import { analyzeResumeVariants, recommendResumeVariants } from "@/lib/resume-variants";
import { emptyResume, ResumeSchema } from "@/lib/resume";

describe("JD-driven resume versions", () => {
  const jobDescription = "Java Developer role requiring Java, Spring Boot, REST APIs, SQL, and automated testing.";

  it("recommends four ATS-friendly templates with distinct layouts for the target role", () => {
    const resume = ResumeSchema.parse({
      ...emptyResume,
      education: [{ institution: "Example University", degree: "BSc", field: "Computer Science", year: "2025" }],
      skills: { ...emptyResume.skills, programmingLanguages: ["Java"], frameworks: ["Spring Boot"] },
      projects: [{ name: "Java service", tech: "Java, Spring Boot", description: "", link: "" }]
    });
    const variants = recommendResumeVariants(resume, "Java Developer", jobDescription, 4);

    expect(variants).toHaveLength(4);
    expect(new Set(variants.map((template) => template.id)).size).toBe(4);
    expect(new Set(variants.map((template) => template.layout)).size).toBe(4);
    expect(variants.every((template) => template.atsCompatibility === "ATS-Friendly")).toBe(true);
    expect(variants.some((template) => /java|software|fresher/i.test(template.name))).toBe(true);
  });

  it("calculates every version score from its resume and JD, not its visual design", () => {
    const resume = ResumeSchema.parse({
      ...emptyResume,
      personal: { ...emptyResume.personal, name: "Alex Example", email: "alex@example.com", phone: "555-0100", linkedin: "linkedin.com/in/alex" },
      summary: "Java developer building Spring Boot services.",
      experience: [{ company: "Example", role: "Developer", location: "", employmentType: "", startDate: "Jan 2022", endDate: "Present", bullets: ["Built Java services with Spring Boot"] }],
      education: [{ institution: "Example University", degree: "BSc", field: "Computer Science", location: "", year: "2021", startYear: "", gpa: "", percentage: "", coursework: [], academicAchievements: [] }],
      skills: { ...emptyResume.skills, programmingLanguages: ["Java"], frameworks: ["Spring Boot"] }
    });
    const templates = recommendResumeVariants(resume, "Java Developer", jobDescription, 3);
    const variants = analyzeResumeVariants(resume, jobDescription, templates);

    expect(variants).toHaveLength(3);
    expect(variants.every((variant) => Number.isInteger(variant.ats.score) && variant.ats.score >= 0 && variant.ats.score <= 100)).toBe(true);
    expect(new Set(variants.map((variant) => variant.ats.score)).size).toBe(1);
    expect(variants[0].ats.matchedKeywords).toContain("Spring Boot");
  });
});
