import {
  getResumeTemplate,
  getTemplateRecommendationScore,
  isResumeTemplateId,
  matchesTemplateFilter,
  normalizeSectionOrder,
  resumeTemplates
} from "@/lib/resume-templates";

describe("resume template catalog", () => {
  it("provides 55+ distinct template choices with distinct layout and palette pairs", () => {
    expect(resumeTemplates.length).toBeGreaterThanOrEqual(55);
    expect(new Set(resumeTemplates.map((template) => template.id)).size).toBe(resumeTemplates.length);
    expect(new Set(resumeTemplates.map((template) => template.name)).size).toBe(resumeTemplates.length);
    expect(new Set(resumeTemplates.map((template) => `${template.layout}:${template.palette}`)).size).toBe(resumeTemplates.length);
  });

  it("keeps legacy saved template identifiers compatible", () => {
    expect(getResumeTemplate("classic").id).toBe("student-classic");
    expect(getResumeTemplate("serif").id).toBe("academic-research");
    expect(getResumeTemplate("classic-slate").id).toBe("student-classic");
    expect(getResumeTemplate("unknown").id).toBe("student-classic");
  });

  it("validates only catalog template ids", () => {
    expect(isResumeTemplateId("software-engineer")).toBe(true);
    expect(isResumeTemplateId("custom-layout")).toBe(false);
  });

  it("filters by category, page length, and layout style", () => {
    expect(matchesTemplateFilter(getResumeTemplate("student-classic"), "students")).toBe(true);
    expect(matchesTemplateFilter(getResumeTemplate("software-engineer"), "one-page")).toBe(false);
    expect(matchesTemplateFilter(getResumeTemplate("one-page-compact-ats"), "one-page")).toBe(true);
    expect(matchesTemplateFilter(getResumeTemplate("student-minimal"), "minimal")).toBe(true);
    expect(matchesTemplateFilter(getResumeTemplate("creative-portfolio"), "visual-creative")).toBe(true);
  });

  it("uses career-specific section order and labels the creative layout conservatively", () => {
    const projectFocus = getResumeTemplate("student-project-focus");
    const softwareRole = getResumeTemplate("software-engineer");
    expect(projectFocus.sectionOrder.indexOf("projects")).toBeLessThan(projectFocus.sectionOrder.indexOf("education"));
    expect(softwareRole.sectionOrder.indexOf("skills")).toBeLessThan(softwareRole.sectionOrder.indexOf("education"));
    expect(getResumeTemplate("creative-portfolio").atsCompatibility)
      .toBe("Visual / Creative — Not Recommended for Strict ATS Parsing");
  });

  it("ranks templates against target-role language", () => {
    expect(getTemplateRecommendationScore(getResumeTemplate("java-developer"), "Java Developer Spring Boot"))
      .toBeGreaterThan(getTemplateRecommendationScore(getResumeTemplate("finance-professional"), "Java Developer Spring Boot"));
  });

  it("normalizes custom section order and ignores duplicate or unsupported entries", () => {
    const template = getResumeTemplate("software-engineer");
    const order = normalizeSectionOrder(template, ["education", "skills", "education", "unknown"]);

    expect(order.slice(0, 3)).toEqual(["education", "skills", "summary"]);
    expect(new Set(order).size).toBe(template.sectionOrder.length);
  });
});
