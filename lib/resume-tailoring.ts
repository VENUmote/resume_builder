import OpenAI from "openai";
import { ResumeSchema, type Resume } from "@/lib/resume";

export async function tailorResumeWithAI(resume: Resume, jobDescription: string): Promise<Resume> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "Tailor the supplied resume while preserving factual accuracy. Never invent employers, credentials, dates, skills, achievements, responsibilities, or metrics. Use only facts supported by the supplied resume; a skill mentioned only in the job description is not candidate evidence and must not be added. You may reorder and rephrase existing facts, and write a concise targeted summary grounded in those facts. Preserve all supported sections and fields. Return JSON matching the supplied resume object's shape. Set atsScore to 0; the application calculates the score."
      },
      {
        role: "user",
        content: `Job description:\n${jobDescription}\n\nCandidate resume JSON:\n${JSON.stringify(resume)}`
      }
    ]
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("The AI provider returned an empty response.");
  const tailored = ResumeSchema.safeParse(JSON.parse(content));
  if (!tailored.success) throw new Error("The AI provider returned resume data in an unexpected format.");
  return tailored.data;
}
