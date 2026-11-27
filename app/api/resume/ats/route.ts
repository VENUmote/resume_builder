import { NextResponse } from "next/server";
import { analyzeATS } from "@/lib/ats";
import { ResumeSchema } from "@/lib/resume";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ResumeSchema.safeParse(body?.resume);
  if (!parsed.success) return NextResponse.json({ error: "Resume data is invalid." }, { status: 400 });
  const description = typeof body?.jobDescription === "string" ? body.jobDescription : "";
  const columns = Number(body?.templateColumns) || 1;
  return NextResponse.json(analyzeATS(parsed.data, description, { templateColumns: columns }));
}
