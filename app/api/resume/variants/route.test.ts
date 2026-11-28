import { POST } from "@/app/api/resume/variants/route";
import { emptyResume } from "@/lib/resume";

describe("POST /api/resume/variants", () => {
  const originalKey = process.env.OPENAI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  });

  it("returns truthful rule-based proposals when AI is not configured", async () => {
    delete process.env.OPENAI_API_KEY;
    const resume = {
      ...emptyResume,
      summary: "Built applications using ReactJS and TypeScript."
    };
    const response = await POST(new Request("http://localhost/api/resume/variants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume,
        jobDescription: "Frontend Engineer. Required skills: React.js, TypeScript, and Spring Boot.",
        jobTitle: "Frontend Engineer",
        count: 4
      })
    }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.optimizationSource).toBe("rules");
    expect(data.optimizationWarning).toMatch(/AI tailoring is not configured/);
    expect(data.resume.skills.frameworks).toContain("React");
    expect(data.resume.skills.frameworks).not.toContain("Spring Boot");
    expect(data.variants).toHaveLength(4);
  });
});
