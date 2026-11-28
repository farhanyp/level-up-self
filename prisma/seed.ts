try {
  process.loadEnvFile?.();
} catch {
  // Ignore if .env is not present
}

import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@questlog.local";
  const password = process.env.ADMIN_PASSWORD ?? "QuestLog123!";
  const name = process.env.ADMIN_NAME ?? "Superadmin";

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    console.log(`Superadmin account already exists (${email}).`);
    return;
  }

  process.env.ALLOW_PUBLIC_SIGNUP = "true";

  await auth.api.signUpEmail({
    body: {
      name,
      email,
      password,
    },
  });

  console.log(`Seeded superadmin account: ${email}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
