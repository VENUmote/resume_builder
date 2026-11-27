import { mergeJDRequirements } from "@/lib/jd-ai-analysis";
import { extractJDRequirements } from "@/lib/jd-requirements";

describe("AI JD requirement merging", () => {
  it("keeps deterministic skills and merges AI context without duplicate requirements", () => {
    const deterministic = extractJDRequirements(`Required skills:
- React and PostgreSQL`);
    const merged = mergeJDRequirements(deterministic, [{
      keyword: "React",
      count: 1,
      importance: "critical",
      requirementType: "mandatory",
      requirementKind: "skill",
      category: "framework_library",
      exactWording: ["Build accessible user interfaces using React"],
      context: ["Responsibilities"]
    }]);

    expect(merged.filter((item) => item.keyword === "React")).toHaveLength(1);
    expect(merged.find((item) => item.keyword === "React")).toMatchObject({
      importance: "critical",
      exactWording: expect.arrayContaining(["React and PostgreSQL", "Build accessible user interfaces using React"]),
      context: expect.arrayContaining(["Required skills", "Responsibilities"])
    });
    expect(merged.map((item) => item.keyword)).toContain("PostgreSQL");
  });
});
