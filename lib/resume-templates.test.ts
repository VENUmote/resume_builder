import { getResumeTemplate, isResumeTemplateId, resumeTemplates } from "@/lib/resume-templates";

describe("resume template catalog", () => {
  it("provides 40 unique template choices", () => {
    expect(resumeTemplates).toHaveLength(40);
    expect(new Set(resumeTemplates.map((template) => template.id)).size).toBe(40);
  });

  it("keeps legacy saved template identifiers compatible", () => {
    expect(getResumeTemplate("classic").id).toBe("classic-slate");
    expect(getResumeTemplate("serif").id).toBe("editorial-burgundy");
    expect(getResumeTemplate("unknown").id).toBe("classic-slate");
  });

  it("validates only catalog template ids", () => {
    expect(isResumeTemplateId("executive-navy")).toBe(true);
    expect(isResumeTemplateId("custom-layout")).toBe(false);
  });
});
