import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 moved the CLI connection URL out of schema.prisma. The generated
 * client itself connects through the PrismaPg adapter in src/lib/db.ts.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Empty is intentional: generate/build must work before a database is
    // configured. Commands that connect fail with a clear "Connection url is
    // empty" error instead of silently using a fake host.
    url: process.env.DATABASE_URL ?? "",
  },
});
