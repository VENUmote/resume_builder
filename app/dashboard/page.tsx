import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BriefcaseBusiness, Clock3, FileText, Plus, Sparkles, Target } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import NarsawaLogo from "@/components/NarsawaLogo";
import SignOutButton from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

function formatUpdatedAt(date: Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/signin?callbackUrl=/dashboard");

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) redirect("/signin");

  const [resumes, jobDescriptions, jobDescriptionCount, masterProfileCount] = await Promise.all([
    prisma.resume.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" }
    }),
    prisma.jobDescription.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5
    }),
    prisma.jobDescription.count({ where: { userId: user.id } }),
    prisma.masterProfile.count({ where: { userId: user.id } })
  ]);

  const averageAtsScore = resumes.length
    ? Math.round(resumes.reduce((total, resume) => total + resume.atsScore, 0) / resumes.length)
    : null;
  const firstName = session.user.name?.trim().split(/\s+/)[0] || "there";

  const metrics = [
    {
      label: "Saved resumes",
      value: String(resumes.length),
      detail: resumes.length === 1 ? "One version in your workspace" : "Versions in your workspace",
      icon: FileText,
      accent: "blue"
    },
    {
      label: "Average ATS score",
      value: averageAtsScore === null ? "—" : `${averageAtsScore}`,
      detail: averageAtsScore === null ? "Save a resume to see its score" : "Across your saved resumes",
      icon: Target,
      accent: "cyan"
    },
    {
      label: "Job descriptions",
      value: String(jobDescriptionCount),
      detail: "Saved from your resume sessions",
      icon: BriefcaseBusiness,
      accent: "violet"
    },
    {
      label: "Master profiles",
      value: String(masterProfileCount),
      detail: "Imported career-history sources",
      icon: Sparkles,
      accent: "emerald"
    }
  ];

  return (
    <main className="narsawa-dashboard min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 md:px-8">
          <Link href="/" aria-label="NARSAWA home" className="flex items-center">
            <NarsawaLogo />
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden max-w-56 truncate text-xs text-muted sm:inline">
              {session.user.name || session.user.email}
            </span>
            <SignOutButton />
            <Link href="/builder/new" className="narsawa-button narsawa-button-small">
              <Plus size={15} aria-hidden="true" />
              New resume
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <div className="narsawa-dashboard-hero">
          <div className="max-w-2xl">
            <p className="narsawa-section-kicker">Your NARSAWA workspace</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">
              Your career story, organized and ready for its next opportunity. Pick up where you left off or start a new tailored resume.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/builder/new" className="narsawa-button">
                Build a resume <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/builder/new#resume-upload" className="narsawa-button-secondary">
                Import existing resume
              </Link>
            </div>
          </div>
          <div className="narsawa-dashboard-orbit" aria-hidden="true">
            <div className="narsawa-dashboard-orbit-ring" />
            <div className="narsawa-dashboard-orbit-core"><NarsawaLogo compact /></div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(({ label, value, detail, icon: Icon, accent }) => (
            <article key={label} className={`narsawa-dashboard-metric narsawa-dashboard-metric-${accent}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-400">{label}</p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-white">{value}</p>
                </div>
                <span className="narsawa-dashboard-metric-icon"><Icon size={18} aria-hidden="true" /></span>
              </div>
              <p className="mt-3 text-xs text-slate-400">{detail}</p>
            </article>
          ))}
        </div>

        <div className="mt-10 grid items-start gap-8 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,.85fr)]">
          <section aria-labelledby="saved-resumes-heading">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="narsawa-section-kicker">Your work</p>
                <h2 id="saved-resumes-heading" className="mt-2 text-xl font-bold">Saved resumes</h2>
              </div>
              {resumes.length > 0 && (
                <span className="text-xs text-slate-400">{resumes.length} {resumes.length === 1 ? "version" : "versions"}</span>
              )}
            </div>

            {resumes.length ? (
              <div className="space-y-3">
                {resumes.map((resume) => (
                  <Link
                    key={resume.id}
                    href={`/builder/${resume.id}`}
                    className="narsawa-dashboard-resume-card group"
                  >
                    <span className="narsawa-dashboard-resume-icon"><FileText size={18} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-100">{resume.title}</span>
                      <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <Clock3 size={12} aria-hidden="true" />
                        Updated {formatUpdatedAt(resume.updatedAt)}
                      </span>
                    </span>
                    <span className="narsawa-dashboard-resume-score">
                      <span className="text-sm font-bold">{resume.atsScore}</span>
                      <span className="text-[9px] uppercase tracking-wider">ATS</span>
                    </span>
                    <ArrowRight className="text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-cyan-300" size={17} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="narsawa-dashboard-empty">
                <span className="narsawa-dashboard-empty-icon"><FileText size={21} aria-hidden="true" /></span>
                <h3 className="mt-4 text-base font-semibold">Your first resume starts here</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
                  Import a resume or build a profile from scratch. Your saved versions will appear in this space.
                </p>
                <Link href="/builder/new" className="narsawa-text-link">
                  Create your first resume <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>

          <aside className="space-y-8">
            <section aria-labelledby="recent-jobs-heading">
              <div className="mb-4">
                <p className="narsawa-section-kicker">Role research</p>
                <h2 id="recent-jobs-heading" className="mt-2 text-xl font-bold">Recent job descriptions</h2>
              </div>
              {jobDescriptions.length ? (
                <ul className="narsawa-dashboard-jobs">
                  {jobDescriptions.map((job) => (
                    <li key={job.id} className="narsawa-dashboard-job">
                      <span className="narsawa-dashboard-job-icon"><BriefcaseBusiness size={15} aria-hidden="true" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-100">{job.title || "Job description"}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">{job.content}</p>
                        <p className="mt-2 text-[10px] text-slate-500">{formatUpdatedAt(job.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="narsawa-dashboard-small-empty">
                  <p className="text-sm font-medium text-slate-200">No job descriptions saved yet</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">Add a role in the builder to see its requirements and keyword match.</p>
                  <Link href="/builder/new" className="narsawa-text-link">
                    Analyze a role <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>

            <section className="narsawa-dashboard-sample">
              <span className="narsawa-dashboard-sample-icon"><Sparkles size={16} aria-hidden="true" /></span>
              <p className="mt-4 text-xs font-bold uppercase tracking-[.14em] text-violet-200">Explore the builder</p>
              <h2 className="mt-2 text-lg font-semibold">See how it works with a sample</h2>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Open an editable fictional profile to preview the workflow before adding your own details.
              </p>
              <Link href="/builder/new?sample=1" className="narsawa-dashboard-sample-link">
                Open sample resume <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
