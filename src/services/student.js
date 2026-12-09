import { grpc, loadService } from '../shared/grpc.js';
import { studentRepository } from '../database/student-repository.js';
import { studentOperations, StudentError } from './student-operations.js';

export function createStudentServer(db) {
  const ops = studentOperations(studentRepository(db));
  const server = new grpc.Server();
  const handle = fn => (call, cb) => {
    try { cb(null, fn(call.request)); }
    catch (error) {
      if (error instanceof StudentError) return cb({ code: grpc.status[error.kind], message: error.message });
      if (/UNIQUE constraint failed/i.test(error.message)) return cb({ code: grpc.status.ALREADY_EXISTS, message: 'Student id or email already exists' });
      console.error('Student database error:', error);
      cb({ code: grpc.status.INTERNAL, message: 'Student database error' });
    }
  };
  server.addService(loadService('student.proto').StudentService.service, {
    listStudents: handle(() => ({students: ops.listStudents()})),
    getStudent: handle(r => ({student: ops.getStudent(r.id)})),
    createStudent: handle(r => ({student: ops.createStudent(r)})),
    updateStudent: handle(r => ({student: ops.updateStudent(r)})),
    deleteStudent: handle(r => ({deleted: ops.deleteStudent(r.id)}))
  });
  return server;
}
