import { ResumeSchema, type Resume } from "@/lib/resume";

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function isGrounded(value: string, source: string) {
  const fact = normalize(value);
  return fact.length > 1 && ` ${normalize(source)} `.includes(` ${fact} `);
}

function preferGrounded(candidate: string, fallback: string, source: string) {
  return candidate && isGrounded(candidate, source) ? candidate : fallback;
}

function mergeGroundedList(candidate: string[], fallback: string[], source: string) {
  const output = [...fallback];
  const present = new Set(fallback.map(normalize));
  for (const value of candidate) {
    const key = normalize(value);
    if (key && isGrounded(value, source) && !present.has(key)) {
      output.push(value);
      present.add(key);
    }
  }
  return output;
}

function mergeExperience(candidate: Resume["experience"], fallback: Resume["experience"], source: string): Resume["experience"] {
  const used = new Set<number>();
  const merged = candidate.map((item) => {
    const matchIndex = fallback.findIndex((entry, index) => !used.has(index) && (
      Boolean(item.role && normalize(item.role) === normalize(entry.role))
      || Boolean(item.company && normalize(item.company) === normalize(entry.company))
    ));
    const original = matchIndex >= 0 ? fallback[matchIndex] : undefined;
    if (matchIndex >= 0) used.add(matchIndex);
    const value = {
      company: preferGrounded(item.company, original?.company ?? "", source),
      role: preferGrounded(item.role, original?.role ?? "", source),
      location: preferGrounded(item.location, original?.location ?? "", source),
      employmentType: preferGrounded(item.employmentType, original?.employmentType ?? "", source),
      startDate: preferGrounded(item.startDate, original?.startDate ?? "", source),
      endDate: preferGrounded(item.endDate, original?.endDate ?? "", source),
      bullets: mergeGroundedList(item.bullets, original?.bullets ?? [], source),
      responsibilities: mergeGroundedList(item.responsibilities, original?.responsibilities ?? [], source),
      achievements: mergeGroundedList(item.achievements, original?.achievements ?? [], source),
      technologies: mergeGroundedList(item.technologies, original?.technologies ?? [], source)
    };
    return value;
  }).filter((item) => item.company || item.role || item.bullets.length || item.responsibilities.length);
  return [...merged, ...fallback.filter((_, index) => !used.has(index))];
}

function mergeInternships(candidate: Resume["internships"], fallback: Resume["internships"], source: string): Resume["internships"] {
  const used = new Set<number>();
  const merged = candidate.map((item) => {
    const matchIndex = fallback.findIndex((entry, index) => !used.has(index) && (
      Boolean(item.position && normalize(item.position) === normalize(entry.position))
      || Boolean(item.organization && normalize(item.organization) === normalize(entry.organization))
    ));
    const original = matchIndex >= 0 ? fallback[matchIndex] : undefined;
    if (matchIndex >= 0) used.add(matchIndex);
    return {
      organization: preferGrounded(item.organization, original?.organization ?? "", source),
      position: preferGrounded(item.position, original?.position ?? "", source),
      location: preferGrounded(item.location, original?.location ?? "", source),
      duration: preferGrounded(item.duration, original?.duration ?? "", source),
      responsibilities: mergeGroundedList(item.responsibilities, original?.responsibilities ?? [], source),
      technologies: mergeGroundedList(item.technologies, original?.technologies ?? [], source),
      outcomes: mergeGroundedList(item.outcomes, original?.outcomes ?? [], source)
    };
  }).filter((item) => item.organization || item.position || item.responsibilities.length);
  return [...merged, ...fallback.filter((_, index) => !used.has(index))];
}

function mergeEducation(candidate: Resume["education"], fallback: Resume["education"], source: string): Resume["education"] {
  const used = new Set<number>();
  const merged = candidate.map((item) => {
    const matchIndex = fallback.findIndex((entry, index) => !used.has(index) && (
      Boolean(item.institution && normalize(item.institution) === normalize(entry.institution))
      || Boolean(item.degree && normalize(item.degree) === normalize(entry.degree))
    ));
    const original = matchIndex >= 0 ? fallback[matchIndex] : undefined;
    if (matchIndex >= 0) used.add(matchIndex);
    return {
      institution: preferGrounded(item.institution, original?.institution ?? "", source),
      degree: preferGrounded(item.degree, original?.degree ?? "", source),
      field: preferGrounded(item.field, original?.field ?? "", source),
      location: preferGrounded(item.location, original?.location ?? "", source),
      year: preferGrounded(item.year, original?.year ?? "", source),
      startYear: preferGrounded(item.startYear, original?.startYear ?? "", source),
      gpa: preferGrounded(item.gpa, original?.gpa ?? "", source),
      percentage: preferGrounded(item.percentage, original?.percentage ?? "", source),
      coursework: mergeGroundedList(item.coursework, original?.coursework ?? [], source),
      academicAchievements: mergeGroundedList(item.academicAchievements, original?.academicAchievements ?? [], source)
    };
  }).filter((item) => item.institution || item.degree || item.field);
  return [...merged, ...fallback.filter((_, index) => !used.has(index))];
}

function mergeProjects(candidate: Resume["projects"], fallback: Resume["projects"], source: string): Resume["projects"] {
  const used = new Set<number>();
  const merged = candidate.map((item) => {
    const matchIndex = fallback.findIndex((entry, index) => !used.has(index) && item.name && normalize(item.name) === normalize(entry.name));
    const original = matchIndex >= 0 ? fallback[matchIndex] : undefined;
    if (matchIndex >= 0) used.add(matchIndex);
    return {
      name: preferGrounded(item.name, original?.name ?? "", source),
      tech: preferGrounded(item.tech, original?.tech ?? "", source),
      description: preferGrounded(item.description, original?.description ?? "", source),
      link: preferGrounded(item.link, original?.link ?? "", source),
      githubLink: preferGrounded(item.githubLink, original?.githubLink ?? "", source),
      demoLink: preferGrounded(item.demoLink, original?.demoLink ?? "", source),
      duration: preferGrounded(item.duration, original?.duration ?? "", source),
      responsibilities: mergeGroundedList(item.responsibilities, original?.responsibilities ?? [], source),
      achievements: mergeGroundedList(item.achievements, original?.achievements ?? [], source)
    };
  }).filter((item) => item.name || item.description);
  return [...merged, ...fallback.filter((_, index) => !used.has(index))];
}

export function mergeVerifiedExtraction(candidate: Resume, original: Resume, source: string) {
  const certifications = original.certifications.map((item) => ({ ...item }));
  for (const item of candidate.certifications) {
    if (!isGrounded(item.name, source)) continue;
    const index = certifications.findIndex((entry) => normalize(entry.name) === normalize(item.name));
    const fallback = index >= 0 ? certifications[index] : { name: "", issuer: "", year: "", date: "", credentialUrl: "" };
    const verified = {
      name: item.name,
      issuer: preferGrounded(item.issuer, fallback.issuer, source),
      year: preferGrounded(item.year, fallback.year, source),
      date: preferGrounded(item.date, fallback.date, source),
      credentialUrl: preferGrounded(item.credentialUrl, fallback.credentialUrl, source)
    };
    if (index >= 0) certifications[index] = verified;
    else certifications.push(verified);
  }
  const merged = ResumeSchema.parse({
    ...original,
    personal: Object.fromEntries(
      Object.entries(candidate.personal).map(([key, value]) => [
        key,
        preferGrounded(value, original.personal[key as keyof Resume["personal"]], source)
      ])
    ),
    summary: preferGrounded(candidate.summary, original.summary, source),
    experience: mergeExperience(candidate.experience, original.experience, source),
    internships: mergeInternships(candidate.internships, original.internships, source),
    education: mergeEducation(candidate.education, original.education, source),
    projects: mergeProjects(candidate.projects, original.projects, source),
    skills: Object.fromEntries(
      Object.entries(candidate.skills).map(([key, values]) => [
        key,
        mergeGroundedList(values, original.skills[key as keyof Resume["skills"]], source)
      ])
    ),
    certifications,
    achievements: mergeGroundedList(candidate.achievements, original.achievements, source),
    awards: mergeGroundedList(candidate.awards, original.awards, source),
    publications: mergeGroundedList(candidate.publications, original.publications, source),
    languages: mergeGroundedList(candidate.languages, original.languages, source),
    volunteerExperience: mergeGroundedList(candidate.volunteerExperience, original.volunteerExperience, source),
    leadership: mergeGroundedList(candidate.leadership, original.leadership, source),
    additionalInformation: mergeGroundedList(candidate.additionalInformation, original.additionalInformation, source),
    customSections: [
      ...original.customSections,
      ...candidate.customSections.filter((section) => isGrounded(section.heading, source))
        .map((section) => ({
          ...section,
          content: section.content.filter((line) => isGrounded(line, source))
        }))
    ]
  });
  const warning = JSON.stringify(merged) === JSON.stringify(candidate)
    ? undefined
    : "Some AI-extracted values were filtered because they could not be verified in the uploaded document. Review the original text.";
  return { resume: merged, warning };
}
