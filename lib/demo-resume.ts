import { ResumeSchema } from "@/lib/resume";

export const demoResume = ResumeSchema.parse({
  personal: {
    name: "Alex Morgan",
    email: "alex.morgan@example.com",
    location: "Seattle, WA"
  },
  summary: "Software developer with experience in developing web applications, designing REST APIs, working with databases, and solving technical problems using modern programming technologies.",
  skills: {
    technical: ["Java", "Python", "JavaScript", "SQL", "React", "Spring Boot", "REST APIs"],
    tools: ["Git"]
  },
  experience: [{
    role: "Software Development Intern",
    company: "TechNova Solutions",
    bullets: [
      "Developed application features using Java and REST APIs.",
      "Worked with database operations and application testing.",
      "Collaborated with team members on software development tasks."
    ]
  }],
  projects: [
    {
      name: "AI Resume Analyzer",
      description: "Developed an application to analyze resumes against job descriptions.",
      responsibilities: ["Implemented keyword matching and resume recommendations."]
    },
    {
      name: "Student Management System",
      description: "Created CRUD operations for managing student records.",
      responsibilities: ["Implemented database integration and validation."]
    }
  ],
  education: [{
    degree: "Bachelor of Technology",
    field: "Computer Science Engineering",
    year: "2025"
  }]
});
