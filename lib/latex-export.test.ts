import { createLatexResume, escapeLatex } from "@/lib/latex-export";
import { emptyResume, ResumeSchema } from "@/lib/resume";

describe("safe LaTeX source export", () => {
  it("escapes LaTeX metacharacters in candidate-provided content", () => {
    expect(escapeLatex("A&B_50% #{role}")).toBe("A\\&B\\_50\\% \\#\\{role\\}");
  });

  it("exports editable text in a structured document and escapes command-looking input", () => {
    const resume = ResumeSchema.parse({
      ...emptyResume,
      personal: { ...emptyResume.personal, name: "Alex \\input{secret}" },
      summary: "Builds C++ systems & APIs.",
      skills: { ...emptyResume.skills, technical: ["TypeScript"] },
      sectionOrder: ["skills", "summary"]
    });
    const document = createLatexResume(resume, "software-engineer");

    expect(document).toContain("\\documentclass[10pt]{article}");
    expect(document).toContain("\\section*{Skills}");
    expect(document).toContain("\\section*{Professional Summary}");
    expect(document).toContain("\\textbackslash{}input\\{secret\\}");
    expect(document).toContain("C++ systems \\& APIs.");
    expect(document).not.toContain("\\input{secret}");
  });
});
