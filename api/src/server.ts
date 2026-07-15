import { buildApp } from "./app";
import { config } from "./config";
import { pool } from "./infrastructure/database";
import { runMigrations } from "./migrate";

async function start() {
  await runMigrations();
  const app = await buildApp();

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "shutting down");
    await app.close();
    await pool.end();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  await app.listen({ host: config.HOST, port: config.PORT });
}

start().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
