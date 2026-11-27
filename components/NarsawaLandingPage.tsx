import Link from "next/link";
import { ArrowDown, ArrowRight, Check, ChevronRight, Orbit, Sparkles, WandSparkles } from "lucide-react";
import NarsawaLogo from "@/components/NarsawaLogo";
import ResumePreview from "@/components/ResumePreview";
import { demoResume } from "@/lib/demo-resume";

const featureCards = [
  { icon: Orbit, title: "Understand the opportunity", description: "Surface important role requirements and separate required skills from preferred ones." },
  { icon: Sparkles, title: "Shape your story", description: "Use confirmed experience to focus your summary and achievements on the role." },
  { icon: Check, title: "Keep it ATS-readable", description: "Preview clear, single-column resume layouts and review an estimated compatibility score." }
];

export default function NarsawaLandingPage() {
  return (
    <main className="narsawa-landing min-h-screen overflow-hidden">
      <div className="narsawa-ambient" aria-hidden="true">
        <span className="narsawa-orb narsawa-orb-one" />
        <span className="narsawa-orb narsawa-orb-two" />
        <span className="narsawa-orb narsawa-orb-three" />
        <span className="narsawa-stars" />
      </div>

      <header className="narsawa-nav-wrap">
        <nav className="narsawa-nav" aria-label="Main navigation">
          <Link href="/" className="narsawa-brand-link"><NarsawaLogo /></Link>
          <div className="narsawa-nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#templates">Templates</a>
            <a href="#ats-analyzer">ATS analyzer</a>
          </div>
          <div className="narsawa-nav-actions">
            <Link href="/signin" className="narsawa-login">Log in</Link>
            <Link href="/builder/new" className="narsawa-button narsawa-button-small">Build my resume <ArrowRight size={15} /></Link>
          </div>
        </nav>
      </header>

      <section className="narsawa-hero narsawa-container">
        <div className="narsawa-hero-copy">
          <div className="narsawa-eyebrow"><span className="narsawa-live-dot" /> AI-assisted career toolkit</div>
          <h1>Your Career.<br /><span>Your Story. Your Evolution.</span></h1>
          <p className="narsawa-hero-description">Transform your existing resume into a job-tailored, ATS-ready professional profile. Upload once. Refine for each opportunity. Stay in control of every claim.</p>
          <div className="narsawa-hero-actions">
            <Link href="/builder/new" className="narsawa-button">Create my resume <ArrowRight size={17} /></Link>
            <Link href="/builder/new#resume-upload" className="narsawa-button-secondary"><ArrowDown size={16} /> Upload existing resume</Link>
          </div>
          <div className="narsawa-trust-row">
            <span><Check size={14} /> Your facts stay yours</span>
            <span><Check size={14} /> ATS-safe preview</span>
            <span><Check size={14} /> Review before export</span>
          </div>
        </div>

        <div className="narsawa-hero-visual" aria-label="Illustrative resume transformation preview">
          <div className="narsawa-scene-grid" aria-hidden="true" />
          <div className="narsawa-energy-ring" aria-hidden="true"><div className="narsawa-energy-core"><NarsawaLogo compact /></div></div>
          <div className="narsawa-scan-label"><span className="narsawa-live-dot" /> ILLUSTRATIVE PREVIEW</div>
          <div className="narsawa-floating-chip narsawa-chip-one"><span className="narsawa-chip-check">✓</span> React <small>matched</small></div>
          <div className="narsawa-floating-chip narsawa-chip-two"><span className="narsawa-chip-spark">✦</span> REST APIs <small>highlighted</small></div>
          <div className="narsawa-floating-chip narsawa-chip-three"><span className="narsawa-chip-check">✓</span> Clear sections</div>
          <div className="narsawa-score-card">
            <div className="narsawa-score-ring"><span>91</span></div>
            <div><p>ATS compatibility</p><small>Illustrative demo score</small></div>
            <Sparkles className="narsawa-score-spark" size={17} />
          </div>
          <div className="narsawa-resume-scene">
            <div className="narsawa-resume-scene-header"><span /><span /><span /><small>PROFILE PREVIEW</small></div>
            <div className="narsawa-resume-scale"><ResumePreview resume={demoResume} template="modern" /></div>
          </div>
          <div className="narsawa-transform-caption"><span>PROFILE</span><i /> <span>JOB MATCH</span><i /> <span>RESUME</span></div>
        </div>
      </section>

      <section className="narsawa-proof-strip narsawa-container" aria-label="Product principles">
        <p>Designed for real career stories</p>
        <span>Human-reviewed edits</span><span>Clear keyword insights</span><span>Selectable, ATS-safe documents</span>
      </section>

      <section id="features" className="narsawa-section narsawa-container">
        <div className="narsawa-section-heading">
          <span className="narsawa-section-kicker">A smarter way to tell your story</span>
          <h2>More than a resume template.</h2>
          <p>Thoughtful guidance at every step, without inventing a single detail about your experience.</p>
        </div>
        <div className="narsawa-feature-grid">
          {featureCards.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className="narsawa-feature-card">
              <span className={`narsawa-feature-icon narsawa-feature-icon-${index}`}><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
              <a href="#how-it-works">Explore <ChevronRight size={14} /></a>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="narsawa-journey-section">
        <div className="narsawa-container narsawa-journey">
          <div>
            <span className="narsawa-section-kicker">Your next step, made clearer</span>
            <h2>From career history<br />to a focused application.</h2>
            <p>Keep a reviewed Master Profile, then tailor a resume to each role with transparent matching and human approval.</p>
            <Link href="/builder/new" className="narsawa-text-link">Start building <ArrowRight size={16} /></Link>
          </div>
          <ol className="narsawa-steps">
            <li><span>01</span><div><h3>Bring your experience</h3><p>Import a resume or start with a guided profile.</p></div></li>
            <li><span>02</span><div><h3>Explore the job match</h3><p>Review required skills, preferred skills, and evidence from your profile.</p></div></li>
            <li><span>03</span><div><h3>Review and export</h3><p>Make edits yourself, preview the document, and choose Word or print-to-PDF.</p></div></li>
          </ol>
        </div>
      </section>

      <section id="templates" className="narsawa-section narsawa-container narsawa-template-section">
        <div className="narsawa-section-heading">
          <span className="narsawa-section-kicker">A polished place to begin</span>
          <h2>Meet Alex Morgan.</h2>
          <p>A fictional sample profile with realistic, editable content—no invented performance metrics.</p>
        </div>
        <div className="narsawa-sample-resume">
          <div className="narsawa-sample-meta">
            <span className="narsawa-sample-tag"><WandSparkles size={14} /> Sample resume</span>
            <p>Use the sample to explore the builder, then replace it with your own verified experience.</p>
            <Link href="/builder/new?sample=1" className="narsawa-button">Edit this sample <ArrowRight size={16} /></Link>
          </div>
          <div className="narsawa-sample-paper"><ResumePreview resume={demoResume} template="classic" /></div>
        </div>
      </section>

      <section id="ats-analyzer" className="narsawa-ats-band">
        <div className="narsawa-container narsawa-ats-content">
          <div><span className="narsawa-section-kicker">Transparent by design</span><h2>Clarity over guarantees.</h2><p>See which keywords are present, related, or missing. Compatibility scores are estimates—not a promise of interviews or hiring outcomes.</p></div>
          <div className="narsawa-ats-mini-card"><div className="narsawa-ats-mini-score">ATS<span>GUIDE</span></div><div><strong>Estimated compatibility</strong><small>Readable sections · Keyword context · Formatting feedback</small></div></div>
        </div>
      </section>

      <footer className="narsawa-footer narsawa-container">
        <Link href="/" className="narsawa-brand-link"><NarsawaLogo /></Link>
        <p>Build a clearer story for your next opportunity.</p>
        <div><Link href="/signin">Log in</Link><Link href="/builder/new">Create a resume</Link></div>
        <small>© {new Date().getFullYear()} NARSAWA · Your story, reviewed by you.</small>
      </footer>
    </main>
  );
}
