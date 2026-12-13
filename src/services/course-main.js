import { grpc, loadService } from '../shared/grpc.js';
import { openDatabase, migrate } from '../database/db.js';
import { createCourseServer } from './course.js';
import { CourseError } from './course-operations.js';
const db = openDatabase('course');
migrate(db, 'course');
const studentClient = new (loadService('student.proto').StudentService)(`127.0.0.1:${process.env.STUDENT_PORT || 50051}`, grpc.credentials.createInsecure());
const studentExists = id => new Promise((resolve,reject) => studentClient.getStudent({id}, {deadline:Date.now()+3000}, (err,result) => {
  if (!err) return resolve(Boolean(result.student));
  if (err.code === grpc.status.NOT_FOUND) return resolve(false);
  reject(new CourseError('UNAVAILABLE','Student Service unavailable'));
}));
const server = createCourseServer(db, studentExists);
const port = process.env.COURSE_PORT || '50052';
server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), err => {
  if (err) { console.error(err); studentClient.close(); db.close(); process.exitCode=1; return; }
  console.log(`Course Service gRPC: 127.0.0.1:${port} (SQLite)`);
});
