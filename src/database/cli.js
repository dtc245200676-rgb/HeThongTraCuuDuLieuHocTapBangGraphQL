import { databasePath, openDatabase, migrate, seed } from './db.js';

const command = process.argv[2];
if (!['migrate', 'seed', 'init'].includes(command)) {
  console.error('Usage: node src/database/cli.js migrate|seed|init');
  process.exit(1);
}
for (const service of ['student', 'course']) {
  const db = openDatabase(service);
  try {
    migrate(db, service);
    if (command !== 'migrate') seed(db, service);
    console.log(`[${service}] ${command} OK: ${databasePath(service)}`);
  } finally {
    db.close();
  }
}
