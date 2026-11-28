import { emptyResume } from "@/lib/resume";
import { tailorResumeWithRules } from "@/lib/resume-tailoring";

describe("rule-based resume tailoring", () => {
  it("prioritizes evidenced skills and projects without adding unsupported JD skills or claims", () => {
    const candidate = {
      ...emptyResume,
      summary: "Built web applications using ReactJS and TypeScript.",
      projects: [
        {
          name: "Data import tool",
          tech: "Python",
          description: "Automated CSV processing.",
          link: "",
          githubLink: "",
          demoLink: "",
          duration: "",
          responsibilities: [],
          achievements: []
        },
        {
          name: "Admin dashboard",
          tech: "ReactJS, TypeScript",
          description: "Built a responsive dashboard.",
          link: "",
          githubLink: "",
          demoLink: "",
          duration: "",
          responsibilities: [],
          achievements: []
        }
      ]
    };
    const jobDescription = `Frontend Engineer
Required skills:
- Must have React.js and TypeScript
- Spring Boot experience`;

    const tailored = tailorResumeWithRules(candidate, jobDescription);

    expect(tailored.skills.frameworks).toContain("React");
    expect(tailored.skills.programmingLanguages).toContain("TypeScript");
    expect(tailored.skills.frameworks).not.toContain("Spring Boot");
    expect(tailored.projects.map(({ name }) => name)).toEqual(["Admin dashboard", "Data import tool"]);
    expect(tailored.summary).toBe(candidate.summary);
    expect(tailored.projects[0].description).toBe(candidate.projects[1].description);
    expect(candidate.skills.frameworks).toEqual([]);
    expect(candidate.projects[0].name).toBe("Data import tool");
  });
});
