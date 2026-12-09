import { grpc } from '../shared/grpc.js';
import { openDatabase, migrate } from '../database/db.js';
import { createStudentServer } from './student.js';
const db = openDatabase('student');
migrate(db, 'student');
const server = createStudentServer(db);
const port = process.env.STUDENT_PORT || '50051';
server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), err => {
  if (err) { console.error(err); db.close(); process.exitCode = 1; return; }
  console.log(`Student Service gRPC: 127.0.0.1:${port} (SQLite)`);
});
