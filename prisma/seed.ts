import { PrismaClient } from "@prisma/client";
import { resetDemo, seedDemoCase } from "./seed-core.js";

const prisma = new PrismaClient();

async function main() {
  console.log("[seed] resetting demo case …");
  await resetDemo(prisma);
  console.log("[seed] creating demo case …");
  const c = await seedDemoCase(prisma);
  console.log(`[seed] ok, caseId=${c.id}`);
}

main()
  .catch((err) => {
    console.error("[seed] failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
