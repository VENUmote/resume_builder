import OpenAI from "openai";
import { NextResponse } from "next/server";
import { ResumeSchema } from "@/lib/resume";

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "AI tailoring is unavailable until OPENAI_API_KEY is configured." }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const resume = ResumeSchema.safeParse(body?.resume);
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";
  if (!resume.success || jobDescription.length < 30) {
    return NextResponse.json({ error: "A valid resume and job description are required." }, { status: 400 });
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Tailor resumes while preserving factual accuracy. Never invent employers, credentials, dates, skills, achievements, or metrics. You may reorganize/rephrase provided facts and leave unsupported details unchanged. Return JSON matching the provided resume object's shape. Use concise, action-led bullets and a targeted summary. Set matchedKeywords and missingKeywords based on the job description; atsScore may be 0."
        },
        {
          role: "user",
          content: `Job description:\n${jobDescription}\n\nResume JSON:\n${JSON.stringify(resume.data)}`
        }
      ]
    });
    const content = response.choices[0]?.message.content;
    if (!content) throw new Error("The AI provider returned an empty response.");
    const tailored = ResumeSchema.safeParse(JSON.parse(content));
    if (!tailored.success) throw new Error("The AI provider returned resume data in an unexpected format.");
    return NextResponse.json({ resume: tailored.data });
  } catch (error) {
    console.error("Resume tailoring failed", error);
    return NextResponse.json({ error: "Could not tailor this resume right now. Please try again." }, { status: 502 });
  }
}
