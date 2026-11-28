# NARSAWA

A Next.js 15 App Router resume builder with a premium dark NARSAWA brand experience, live ATS feedback, full-text JD requirement analysis, verified skill integration, optional OpenAI rewriting, resume/JD document import, text-based PDF printing, editable DOCX export, and a PostgreSQL Prisma schema. Next.js 15 is used instead of the requested Next.js 14 because the latter is flagged by the current dependency audit as vulnerable and unsupported.

> **Important:** ATS scores are estimates, not guarantees. Different employer systems use different parsing and ranking rules. This app does not connect to Jobscan, Resume Worded, or TopResume. Always verify that every claim in an AI-assisted resume is accurate.

## Requirements

- Node.js 22.x (LTS; pinned in `.nvmrc` and `package.json`)
- npm
- PostgreSQL (required for account authentication and saved resumes)
- An OpenAI API key (optional; required for AI tailoring)
- A Resend API key and verified sender address (optional; required for email magic links)

Use Node.js 22 for local development. With nvm-windows, run `nvm install 22` and `nvm use 22`; verify with `node --version`.

## Local setup

1. Install packages: `npm install`.
2. Copy `.env.example` to `.env.local` for Next.js runtime settings.
3. Configure `.env.local`: `DATABASE_URL` is needed for account storage, `OPENAI_API_KEY` enables optional AI tailoring/extraction, and `RESEND_API_KEY` plus `EMAIL_FROM` enable email sign-in. Google sign-in requires the Google OAuth variables. Without account storage, browser-local drafts and exports still work. Prisma CLI commands read `DATABASE_URL` from `.env` or the process environment; keep a local `.env` with the same database URL when using Prisma commands.
4. Start the app: `npm run dev`
5. Visit `http://localhost:3000`. Start a blank resume with **Create my resume**, or open the Alex Morgan demo from **Edit this sample**.

Users can register with email and password. Password reset links require `RESEND_API_KEY` and `EMAIL_FROM`; password hashes use Node.js scrypt and reset tokens are stored as SHA-256 digests with a 30-minute expiry. Google sign-in additionally requires the Google OAuth variables. Changing NextAuth sessions to JWT for credential sign-in requires existing sessions to sign in again after deployment. The Vercel project currently has no Resend credentials, so production password-reset email must be configured before that flow can send mail.

The demo Job Description is available via **Use sample**. The matching sample data is in `public/samples/`.

## Database seed

Set `DATABASE_URL`, then run:

```sh
npx prisma generate
npx prisma db push
npx prisma db seed
```

The seed creates a demo user, resume, and JD. Signed-in users can save resumes and job descriptions to PostgreSQL; guest drafts are saved in browser local storage. Apply Prisma schema changes with `npx prisma db push` before using the database-backed features.

## Checks

```sh
npm run typecheck
npm test
npm run build
```

## Current functionality

- Paste or upload a PDF, DOCX, TXT, or image JD; enter role, company, location, and experience metadata; and save/load multiple job descriptions.
- Analyze the entire JD using the built-in skill catalog, with optional source-grounded OpenAI extraction when `OPENAI_API_KEY` is configured. Requirements include category, exact wording/context, priority, and mandatory/preferred/optional type; education, certification, experience, and responsibility items remain separate from skill claims.
- Compare requirements with verified skills, work and internship experience, education, projects, certifications, and other resume sections. Similar technologies remain related rather than being treated as equivalent.
- Add already-supported skills to their appropriate resume skill group. For other skills, the candidate selects only genuine competencies and supplies a real example before adding them; unsupported skills are never added automatically.
- Import PDF, DOCX, TXT, PNG, JPG, WEBP, and TIFF resumes; scanned PDFs and images use local English OCR. Uploads are limited to 10 MB, PDF text extraction to 100 pages, and scanned-PDF OCR to 12 pages.
- Review extracted fields and original text before applying them to the editor. The original upload/text is retained as a Master Profile for signed-in users; corrections are versioned, and guest data remains browser-local.
- Guests may upload, review, and preview a resume. Sign in when ready to save the resume and its selected template to the account dashboard.
- Optional AI extraction is source-grounded and validated; if it fails, deterministic extraction remains available. Imported details may be incomplete and must be reviewed.
- Edit contact details, summary, work history, education, skills, projects, internships, certifications, and additional sections in the guided editor.
- Live ATS heuristic with weighted keyword, layout, sections, contact, readability, and length categories.
- Fifty-six distinct career-specific resume templates for students, freshers, technical and non-technical professionals, and experienced leaders. The library includes ATS-friendly single-column options plus a clearly labeled creative option. Search, category filters, role-based recommendations, full previews, and color variants are available in the builder; selected section order and visual style carry through preview, print/PDF, DOCX export, and saved resumes.
- Optional GPT-4o-mini tailoring (never treat generated metrics or claims as verified).
- JD-driven generation of four role/career-matched, ATS-friendly template versions using the same candidate content; each version receives a calculated ATS analysis, and template appearance does not affect the score.
- Save generated versions together as an account-owned version group, linked to the saved job description. Open any saved version from the dashboard to restore its content and compare its group.
- Google OAuth and email magic-link authentication (email delivery through Resend).
- Download an editable `.docx`; create a text-selectable PDF using the browser's **Print → Save as PDF** dialog.
- Reorder resume sections with drag-and-drop or accessible move controls; undo/redo edits and keep the order in saved resume data and exports.
- Download escaped, editable LaTeX source (`.tex`). The app does not compile user-provided LaTeX on its server.

## Deployment

- Production: https://narsawa-ai-resume-builder.vercel.app
- Source: https://github.com/VENUmote/resume_builder
- The Vercel project uses Node.js 22.x and is connected to the `main` branch. Pushes to `main` deploy to production; pull requests receive Vercel preview deployments.
- GitHub Actions runs `.github/workflows/ci.yml` for pull requests and pushes to `main`, checking dependencies, TypeScript, tests, and the production build on Node.js 22.
- The Vercel project uses Prisma Postgres. The current Prisma schema has been applied to the production database with `npx prisma db push`.
- Configure `OPENAI_API_KEY` to enable AI JD tailoring and multi-version generation. Google OAuth and email magic-link sign-in also require the corresponding Google or Resend credentials; guest editing and browser-local drafts work without them.
- For local database changes, update the Prisma schema and run `npx prisma db push` against the intended database. Never commit `.env`, `.env.local`, or provider credentials.
