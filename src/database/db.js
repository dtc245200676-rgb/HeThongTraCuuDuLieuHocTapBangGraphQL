import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const types = ['student', 'course'];

export function databasePath(service) {
  if (!types.includes(service)) throw new Error(`Unknown database: ${service}`);
  return path.join(root, 'data', `${service}.db`);
}

function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    work();
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(service, filename = databasePath(service)) {
  if (!types.includes(service)) throw new Error(`Unknown database: ${service}`);
  if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

// Apply new SQL migrations once, in filename order, in a transaction.
export function migrate(db, service) {
  if (!types.includes(service)) throw new Error(`Unknown database: ${service}`);
  const folder = path.join(root, 'database', service, 'migrations');
  transaction(db, () => {
    db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    const applied = db.prepare('SELECT 1 FROM schema_migrations WHERE version = ?');
    const record = db.prepare('INSERT INTO schema_migrations(version) VALUES (?)');
    for (const file of readdirSync(folder).filter(f => /^\d+_.*\.sql$/.test(f)).sort()) {
      if (applied.get(file)) continue;
      db.exec(readFileSync(path.join(folder, file), 'utf8'));
      record.run(file);
    }
  });
}

// Explicit seed for local demo; never run automatically on every service restart.
export function seed(db, service) {
  if (!types.includes(service)) throw new Error(`Unknown database: ${service}`);
  transaction(db, () => db.exec(readFileSync(path.join(root, 'database', service, 'seed.sql'), 'utf8')));
}
