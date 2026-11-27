import { POST } from "@/app/api/jd/analyze/route";

describe("POST /api/jd/analyze", () => {
  const originalKey = process.env.OPENAI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  });

  it("analyzes requirements from the full JD and preserves user-provided job metadata", async () => {
    delete process.env.OPENAI_API_KEY;
    const description = `Frontend Engineer
About the role
Build accessible products with React, TypeScript, REST APIs, and PostgreSQL.

Required skills:
- Must have JavaScript, Git, Docker, and CI/CD
- Experience with JUnit, Spring Boot, and microservices
- Strong communication and problem-solving

Preferred skills:
- AWS and Kubernetes

Responsibilities:
- Build and maintain customer-facing services

Education:
- Bachelor's degree in Computer Science
- 3+ years of professional experience`;
    const response = await POST(new Request("http://localhost/api/jd/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description,
        jobTitle: "Senior Backend Engineer",
        company: "Example Corp",
        location: "Remote",
        experience: "5+ years"
      })
    }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toMatchObject({
      jobTitle: "Senior Backend Engineer",
      company: "Example Corp",
      location: "Remote",
      experience: "5+ years",
      analysisSource: "rules"
    });
    expect(data.requirements.map((requirement: { keyword: string }) => requirement.keyword)).toEqual(expect.arrayContaining([
      "React", "TypeScript", "REST APIs", "PostgreSQL", "JavaScript", "Git", "Docker", "CI/CD",
      "JUnit", "Spring Boot", "Microservices", "Communication", "Problem-Solving", "AWS", "Kubernetes"
    ]));
    expect(data.requirements).toEqual(expect.arrayContaining([
      expect.objectContaining({ requirementKind: "education", keyword: "Bachelor's degree in Computer Science" }),
      expect.objectContaining({ requirementKind: "experience", keyword: "3+ years of professional experience" }),
      expect.objectContaining({ requirementKind: "responsibility", keyword: "Build and maintain customer-facing services" })
    ]));
    expect(data.analysisWarning).toMatch(/AI analysis is not configured/);
  });

  it("rejects empty descriptions", async () => {
    const response = await POST(new Request("http://localhost/api/jd/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "" })
    }));
    expect(response.status).toBe(400);
  });
});
