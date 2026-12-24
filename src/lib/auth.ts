import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  databaseHooks: {
    user: {
      create: {
        before: async () => {
          if (process.env.ALLOW_PUBLIC_SIGNUP === "true") return;
          const existingCount = await prisma.user.count();
          if (existingCount > 0) {
            throw new APIError("FORBIDDEN", {
              message: "Pendaftaran sudah ditutup (mode satu pemilik).",
            });
          }
        },
      },
    },
  },
  user: {
    additionalFields: {
      timezone: {
        type: "string",
        defaultValue: "Asia/Jakarta",
        required: false,
      },
      dailyResetHour: {
        type: "number",
        defaultValue: 4,
        required: false,
      },
      currentStreak: {
        type: "number",
        defaultValue: 0,
        required: false,
        input: false,
      },
      longestStreak: {
        type: "number",
        defaultValue: 0,
        required: false,
        input: false,
      },
      lastClearDate: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
