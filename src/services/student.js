import { grpc, loadService } from '../shared/grpc.js';
import { openDatabase, migrate } from '../database/db.js';
import { studentRepository } from '../database/student-repository.js';

const db = openDatabase('student');
migrate(db, 'student');
const repository = studentRepository(db);
const server = new grpc.Server();
const handle = fn => (call, cb) => {
  try { fn(call, cb); }
  catch (error) {
    console.error('Student database error:', error);
    cb({ code: grpc.status.INTERNAL, message: 'Student database error' });
  }
};
server.addService(loadService('student.proto').StudentService.service, {
  listStudents: handle((_call, cb) => cb(null, { students: repository.listStudents() })),
  getStudent: handle((call, cb) => {
    const student = repository.getStudent(call.request.id);
    if (!student) return cb({ code: grpc.status.NOT_FOUND, message: 'Student not found' });
    cb(null, { student });
  })
});
const port = process.env.STUDENT_PORT || '50051';
server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), (err) => {
  if (err) { console.error(err); db.close(); process.exitCode = 1; return; }
  console.log(`Student Service gRPC: 127.0.0.1:${port} (SQLite)`);
});
