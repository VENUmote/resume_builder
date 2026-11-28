import { POST } from "@/app/api/resume/generate/route";
import { emptyResume } from "@/lib/resume";

describe("POST /api/resume/generate", () => {
  const originalKey = process.env.OPENAI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  });

  it("keeps automatic editing available without an AI key and discloses the fallback", async () => {
    delete process.env.OPENAI_API_KEY;
    const response = await POST(new Request("http://localhost/api/resume/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume: { ...emptyResume, summary: "Built web apps with ReactJS and TypeScript." },
        jobDescription: "Frontend Engineer required skills: React.js, TypeScript, and Spring Boot."
      })
    }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.optimizationSource).toBe("rules");
    expect(data.optimizationWarning).toMatch(/AI tailoring is not configured/);
    expect(data.resume.skills.frameworks).toContain("React");
    expect(data.resume.skills.frameworks).not.toContain("Spring Boot");
  });
});
