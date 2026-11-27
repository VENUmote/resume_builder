import { addVerifiedRequirements, analyzeSkillMatches, applyConfirmedRequirement, applyConfirmedRequirements, hasEquivalentSkill } from "@/lib/skill-matching";
import { emptyResume, type Resume } from "@/lib/resume";

function resumeWithText(text: string): Resume {
  return {
    ...emptyResume,
    summary: text
  };
}

describe("skill matching", () => {
  it("matches controlled technology aliases without matching substrings", () => {
    expect(hasEquivalentSkill("React.js", "Built interfaces with ReactJS.")).toBe(true);
    expect(hasEquivalentSkill("Java", "Built a service with JavaScript.")).toBe(false);
    expect(hasEquivalentSkill("REST APIs", "Designed RESTful API endpoints.")).toBe(true);
  });

  it("distinguishes confirmed, partial, imported, related, and missing requirements", () => {
    const matches = analyzeSkillMatches(
      [
        { keyword: "JavaScript", count: 2 },
        { keyword: "REST APIs", count: 1 },
        { keyword: "Spring Boot", count: 1 },
        { keyword: "Azure", count: 1 },
        { keyword: "Kubernetes", count: 1 }
      ],
      resumeWithText("JavaScript and REST experience; used AWS."),
      resumeWithText("Spring Boot")
    );

    expect(matches.map(({ status }) => status)).toEqual([
      "verified_match",
      "partial_match",
      "needs_confirmation",
      "related_skill",
      "missing"
    ]);
  });

  it("keeps similar frameworks related rather than treating them as equivalent", () => {
    const [match] = analyzeSkillMatches(
      [{ keyword: "Spring Boot", count: 1 }],
      resumeWithText("Built a service with Django.")
    );

    expect(match.status).toBe("related_skill");
    expect(hasEquivalentSkill("Spring Boot", "Built a service with Django.")).toBe(false);
  });

  it("reports evidence from projects as well as the skills list", () => {
    const resume: Resume = {
      ...emptyResume,
      projects: [{
        name: "Inventory API",
        tech: "Node.js",
        description: "Designed REST API endpoints for stock updates.",
        link: "",
        githubLink: "",
        demoLink: "",
        duration: "",
        responsibilities: [],
        achievements: []
      }]
    };
    const [match] = analyzeSkillMatches([{ keyword: "REST APIs", count: 1 }], resume);

    expect(match.status).toBe("verified_match");
    expect(match.evidence).toContain("Projects:");
  });

  it("does not mutate the candidate resume or add missing skills", () => {
    const candidate = resumeWithText("TypeScript");
    const before = JSON.stringify(candidate);

    const [match] = analyzeSkillMatches([{ keyword: "Spring Boot", count: 1 }], candidate);

    expect(match.status).toBe("missing");
    expect(JSON.stringify(candidate)).toBe(before);
  });

  it("adds a confirmed requirement to the right skill group with user-provided evidence", () => {
    const updated = applyConfirmedRequirement(
      emptyResume,
      "Leadership",
      "Led sprint planning for a four-person project team.",
      "soft"
    );

    expect(updated.skills.soft).toContain("Leadership");
    expect(updated.skills.technical).toEqual([]);
    expect(updated.additionalInformation).toContain("Leadership: Led sprint planning for a four-person project team.");
    expect(emptyResume.skills.soft).toEqual([]);
  });

  it("adds multiple confirmed requirements to their matching skill groups", () => {
    const updated = applyConfirmedRequirements(emptyResume, [
      { keyword: "React", details: "Built a dashboard used by the support team.", category: "technical" },
      { keyword: "Communication", details: "Presented weekly project updates to stakeholders.", category: "soft" }
    ]);

    expect(updated.skills.technical).toContain("React");
    expect(updated.skills.soft).toContain("Communication");
    expect(updated.additionalInformation).toHaveLength(2);
    expect(emptyResume.skills.technical).toEqual([]);
  });

  it("adds confirmed skill evidence to the selected existing project", () => {
    const resume: Resume = {
      ...emptyResume,
      projects: [{
        name: "Inventory API",
        tech: "Node.js, PostgreSQL",
        description: "Built an inventory service.",
        link: "",
        githubLink: "",
        demoLink: "",
        duration: "",
        responsibilities: [],
        achievements: []
      }]
    };

    const updated = applyConfirmedRequirements(resume, [{
      keyword: "REST APIs",
      details: "Implemented authenticated stock update endpoints.",
      category: "technical",
      projectIndex: 0
    }]);

    expect(updated.skills.technical).toContain("REST APIs");
    expect(updated.projects[0].tech).toBe("Node.js, PostgreSQL, REST APIs");
    expect(updated.projects[0].description).toContain("Implemented authenticated stock update endpoints.");
    expect(updated.additionalInformation).toEqual([]);
    expect(resume.projects[0].tech).toBe("Node.js, PostgreSQL");
  });

  it("adds a verified experience skill to its category but does not invent an unsupported skill", () => {
    const resume: Resume = {
      ...emptyResume,
      experience: [{
        company: "Example",
        role: "Engineer",
        location: "",
        employmentType: "",
        startDate: "",
        endDate: "",
        bullets: ["Built production services with Spring Boot."],
        responsibilities: [],
        achievements: [],
        technologies: []
      }]
    };
    const updated = addVerifiedRequirements(resume, [
      { keyword: "Spring Boot", category: "framework_library" },
      { keyword: "Django", category: "framework_library" }
    ]);

    expect(updated.skills.frameworks).toEqual(["Spring Boot"]);
    expect(resume.skills.frameworks).toEqual([]);
  });

  it("adds every supported JD skill to its matching group without replacing existing resume content", () => {
    const resume: Resume = {
      ...emptyResume,
      personal: { ...emptyResume.personal, name: "Candidate" },
      summary: "Built Java services with PostgreSQL and Docker on AWS.",
      skills: { ...emptyResume.skills, soft: ["Communication"] }
    };
    const updated = addVerifiedRequirements(resume, [
      { keyword: "Java", category: "programming_language" },
      { keyword: "PostgreSQL", category: "database" },
      { keyword: "Docker", category: "tool" },
      { keyword: "AWS", category: "cloud_devops" },
      { keyword: "Spring Boot", category: "framework_library" }
    ]);

    expect(updated.skills.programmingLanguages).toContain("Java");
    expect(updated.skills.databases).toContain("PostgreSQL");
    expect(updated.skills.tools).toContain("Docker");
    expect(updated.skills.cloud).toContain("AWS");
    expect(updated.skills.frameworks).toEqual([]);
    expect(updated.skills.soft).toEqual(["Communication"]);
    expect(updated.personal.name).toBe("Candidate");
    expect(updated.summary).toBe(resume.summary);
  });

  it("requires supporting details before adding a requirement", () => {
    expect(() => applyConfirmedRequirement(emptyResume, "AWS", " ", "technical"))
      .toThrow("A requirement and supporting experience are required before adding it.");
  });

  it("does not duplicate an equivalent skill already present in another group", () => {
    const resume = {
      ...emptyResume,
      skills: { ...emptyResume.skills, frameworks: ["ReactJS"] }
    };
    const updated = applyConfirmedRequirement(resume, "React.js", "Built a React application.", "technical");

    expect(updated.skills.technical).toEqual([]);
    expect(updated.skills.frameworks).toEqual(["ReactJS"]);
  });
});
