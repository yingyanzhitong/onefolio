import {createHash} from "node:crypto";
import {readFile, readdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {Pool} from "pg";

export async function migratePostgres(pool, directory = new URL("../migrations-postgres/", import.meta.url)) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialize deployers before checking the migration ledger.
    await client.query("SELECT pg_advisory_xact_lock(716836135)");
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
    const applied = new Map((await client.query("SELECT version,checksum FROM schema_migrations")).rows.map(row => [row.version, row.checksum]));
    const files = (await readdir(directory)).filter(file => /^\d+_[\w-]+\.sql$/.test(file)).sort();
    for (const file of files) {
      const sql = await readFile(new URL(file, directory), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      if (applied.has(file)) {
        if (applied.get(file) !== checksum) throw new Error(`MIGRATION_CHECKSUM_MISMATCH ${file}`);
        continue;
      }
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations(version,checksum) VALUES($1,$2)", [file, checksum]);
    }
    await client.query("COMMIT");
    return files;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {client.release();}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const passwordFile = process.env.PGPASSWORD_FILE;
  const pool = new Pool({max: 1, ...(passwordFile ? {password: (await readFile(passwordFile, "utf8")).trim()} : {})});
  try {console.log(`数据库结构已核对，共 ${(await migratePostgres(pool)).length} 项迁移`);}
  finally {await pool.end();}
}
