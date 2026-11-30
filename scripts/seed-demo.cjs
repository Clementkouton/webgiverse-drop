/* Crée le compte de démonstration (sandbox preview uniquement) */
process.env.DOTENV_CONFIG_PATH = ".env";
require("dotenv").config();

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

async function main() {
  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash("demo1234", 12);
    const user = await prisma.user.upsert({
      where: { email: "demo@webgiverse.com" },
      update: { passwordHash },
      create: {
        email: "demo@webgiverse.com",
        name: "Compte Démo",
        passwordHash,
        plan: "PRO",
        licenseKey: "WD-PRO-DEMO-2025",
        licensePlan: "PRO",
      },
    });
    const count = await prisma.mediaHistory.count();
    console.log(`Compte démo OK : ${user.email} (plan ${user.plan}), historique: ${count} entrées`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("Seed échoué:", e.message);
  process.exit(1);
});
