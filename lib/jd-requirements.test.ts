import { extractJDRequirements, isSkillRequirement, resumeSkillCategoryForJD } from "@/lib/jd-requirements";

describe("job description requirement extraction", () => {
  it("extracts categorized skills and requirements across the full description", () => {
    const requirements = extractJDRequirements(`Frontend Engineer
About the role
Build accessible products with JavaScript, React, TypeScript, REST APIs, Git, and CI/CD.

What we're looking for
- Strong JavaScript, React, TypeScript, HTML, and CSS skills
- Experience with REST APIs, Git, and CI/CD
- Clear communication and problem-solving skills

Preferred Skills:
- Familiarity with AWS and Kubernetes

Responsibilities
- Build and maintain customer-facing products using Docker and PostgreSQL.

Education
- Bachelor's degree in Computer Science or equivalent experience
- 3+ years of professional experience`);
    const skills = requirements.filter(isSkillRequirement);

    expect(skills.map(({ keyword }) => keyword)).toEqual(expect.arrayContaining([
      "JavaScript", "React", "TypeScript", "HTML", "CSS", "REST APIs", "Git", "CI/CD",
      "Communication", "Problem-Solving", "AWS", "Kubernetes", "Docker", "PostgreSQL"
    ]));
    expect(skills.find(({ keyword }) => keyword === "React")).toMatchObject({
      category: "framework_library",
      requirementType: "mandatory",
      importance: "high",
      exactWording: expect.arrayContaining(["Strong JavaScript, React, TypeScript, HTML, and CSS skills"]),
      context: expect.arrayContaining(["What we're looking for"])
    });
    expect(skills.find(({ keyword }) => keyword === "AWS")).toMatchObject({
      requirementType: "preferred",
      importance: "medium",
      category: "cloud_devops"
    });
    expect(requirements).toEqual(expect.arrayContaining([
      expect.objectContaining({ keyword: "Bachelor's degree in Computer Science or equivalent experience", requirementKind: "education" }),
      expect.objectContaining({ keyword: "3+ years of professional experience", requirementKind: "experience" }),
      expect.objectContaining({ keyword: "Build and maintain customer-facing products using Docker and PostgreSQL.", requirementKind: "responsibility" })
    ]));
  });

  it("keeps required and optional priority distinctions when a skill appears more than once", () => {
    const requirements = extractJDRequirements(`Required skills:
- Must have Java and React.js

Optional:
- ReactJS is a plus`);
    const react = requirements.find(({ keyword }) => keyword === "React");
    const java = requirements.find(({ keyword }) => keyword === "Java");

    expect(react).toMatchObject({
      count: 2,
      requirementType: "mandatory",
      importance: "critical",
      exactWording: expect.arrayContaining(["Must have Java and React.js", "ReactJS is a plus"])
    });
    expect(java).toMatchObject({ requirementType: "mandatory", importance: "critical" });
  });

  it("keeps similar frameworks as distinct requirements and maps them to resume sections", () => {
    const requirements = extractJDRequirements(`Required skills:
- Spring Boot
- Django`);

    expect(requirements.map(({ keyword }) => keyword)).toEqual(["Spring Boot", "Django"]);
    expect(resumeSkillCategoryForJD("framework_library")).toBe("frameworks");
  });

  it("preserves responsibilities as other requirements rather than skill claims", () => {
    const requirements = extractJDRequirements(`Responsibilities
- Build a platform and collaborate with a team`);

    expect(requirements).toEqual([
      expect.objectContaining({
        keyword: "Build a platform and collaborate with a team",
        requirementKind: "responsibility",
        category: "other"
      })
    ]);
  });
});
