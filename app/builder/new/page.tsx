import ResumeBuilder from "@/components/ResumeBuilder";
import { demoResume } from "@/lib/demo-resume";

export default async function NewResumePage({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const { sample } = await searchParams;
  return <ResumeBuilder initialResume={sample === "1" ? demoResume : undefined} />;
}
