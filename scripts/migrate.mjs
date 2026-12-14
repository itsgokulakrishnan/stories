import { readFile } from "node:fs/promises";
import { Client } from "@neondatabase/serverless";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) {
  throw new Error("DATABASE_URL_UNPOOLED is required to run schema migrations.");
}

const client = new Client({ connectionString });
await client.connect();

try {
  const migration = await readFile(
    new URL("../db/migrations/0001_create_project_briefs.sql", import.meta.url),
    "utf8",
  );
  await client.query(migration);
  console.info("Applied 0001_create_project_briefs.sql.");
} finally {
  await client.end();
}
