import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is required. Configure .env or the process environment.');
  process.exit(1);
}

const backupRoot = path.resolve(process.env.DB_BACKUP_DIR ?? 'docs/security/tool-output/backups');
fs.mkdirSync(backupRoot, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const file = path.join(backupRoot, `learnloop-${stamp}.sql`);

try {
  execFileSync('pg_dump', [databaseUrl, '--format=plain', '--no-owner', '--no-privileges', '--file', file], {
    stdio: 'inherit',
  });
  console.log(`Database backup created: ${file}`);
} catch (error) {
  fs.rmSync(file, { force: true });
  console.error('Database backup failed. Install PostgreSQL pg_dump and ensure DATABASE_URL is reachable.');
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
