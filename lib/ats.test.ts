import { analyzeATS, keywordMatches } from "@/lib/ats";
import { emptyResume, ResumeSchema } from "@/lib/resume";

describe("ATS analysis", () => {
  it("returns an integer score between zero and one hundred", () => {
    const result = analyzeATS(emptyResume, "React.js developer with TypeScript skills");
    expect(Number.isInteger(result.score)).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("flags missing contact information", () => {
    const result = analyzeATS(emptyResume, "");
    expect(result.issues.join(" ")).toMatch(/email address/i);
  });

  it("flags multi-column templates", () => {
    const result = analyzeATS(emptyResume, "", { templateColumns: 3 });
    expect(result.issues.join(" ")).toMatch(/single-column/i);
    expect(result.categories.find((item) => item.name === "ATS formatting")?.score).toBe(0);
  });

  it("matches React.js and ReactJS variants", () => {
    expect(keywordMatches("React.js", "Built interfaces using ReactJS")).toBe(true);
  });

  it("allows two-page resumes for experienced candidates", () => {
    const experienced = ResumeSchema.parse({
      ...emptyResume,
      experience: [{ company: "Example", role: "Engineer", location: "", startDate: "Jan 2018", endDate: "Present", bullets: ["Improved service reliability"] }]
    });
    const result = analyzeATS(experienced, "Engineer with 8 years of experience");
    expect(result.categories.find((item) => item.name === "Resume length")?.score).toBe(10);
  });
});
