const { PrismaClient } = require("@prisma/client");
const sample = require("../public/samples/sample-resume.json");

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "jordan.lee@example.com" },
    update: {},
    create: { name: "Jordan Lee", email: "jordan.lee@example.com" }
  });
  await prisma.resume.upsert({
    where: { id: "sample-resume" },
    update: { data: sample, atsScore: 0 },
    create: { id: "sample-resume", title: "Frontend Engineer Resume", data: sample, userId: user.id }
  });
  await prisma.jobDescription.upsert({
    where: { id: "sample-job-description" },
    update: {},
    create: {
      id: "sample-job-description",
      title: "Frontend Engineer",
      company: "Northstar Labs",
      content: require("fs").readFileSync("public/samples/sample-job-description.txt", "utf8"),
      userId: user.id
    }
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
