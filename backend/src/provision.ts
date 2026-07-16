import { config } from "./config";
import { pool } from "./infrastructure/database";
import { runMigrations } from "./migrate";

function quoteIdentifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function quoteLiteral(value: string) {
  return `'${value.replaceAll("'", "''")}'`;
}

export async function provisionDatabase() {
  if (!config.APP_DB_USER || !config.APP_DB_PASSWORD) {
    throw new Error("APP_DB_USER and APP_DB_PASSWORD are required for provisioning");
  }

  await runMigrations();
  const role = quoteIdentifier(config.APP_DB_USER);
  const password = quoteLiteral(config.APP_DB_PASSWORD);
  const existing = await pool.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [config.APP_DB_USER]);
  if (existing.rowCount) {
    await pool.query(`ALTER ROLE ${role} WITH LOGIN PASSWORD ${password} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`);
  } else {
    await pool.query(`CREATE ROLE ${role} WITH LOGIN PASSWORD ${password} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`);
  }

  await pool.query(`GRANT CONNECT ON DATABASE ${quoteIdentifier(config.DB_NAME)} TO ${role}`);
  await pool.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
  await pool.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`);
  await pool.query(`GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO ${role}`);
  await pool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${role}`);
  await pool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO ${role}`);
}

if (require.main === module) {
  provisionDatabase()
    .then(() => pool.end())
    .catch(async (error) => {
      console.error(error instanceof Error ? error.message : "database provisioning failed");
      await pool.end();
      process.exit(1);
    });
}
