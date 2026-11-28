import { NextResponse } from "next/server";
import { ResumeSchema } from "@/lib/resume";
import { createLatexResume } from "@/lib/latex-export";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ResumeSchema.safeParse(body?.resume);
  if (!parsed.success) return NextResponse.json({ error: "Resume data is invalid." }, { status: 400 });
  const template = typeof body?.template === "string" ? body.template : undefined;
  const latex = createLatexResume(parsed.data, template);
  const safePart = (value: string) => value.trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  const jobTitle = typeof body?.jobTitle === "string" ? body.jobTitle : "";
  const filename = [safePart(parsed.data.personal.name || "Resume"), safePart(jobTitle), "Resume"].filter(Boolean).join("_");
  return new Response(latex, {
    headers: {
      "Content-Type": "application/x-tex; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.tex"`
    }
  });
}
