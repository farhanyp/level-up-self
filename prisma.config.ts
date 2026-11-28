import { defineConfig, env } from "prisma/config";

try {
  process.loadEnvFile?.();
} catch {
  // .env may not exist in production containers where env vars are injected
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
