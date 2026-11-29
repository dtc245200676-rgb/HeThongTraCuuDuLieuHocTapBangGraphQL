import { grpc, loadService } from '../shared/grpc.js';
import { openDatabase, migrate } from '../database/db.js';
import { courseRepository } from '../database/course-repository.js';

const db = openDatabase('course');
migrate(db, 'course');
const repository = courseRepository(db);
const server = new grpc.Server();
const handle = fn => (call, cb) => {
  try { fn(call, cb); }
  catch (error) {
    console.error('Course database error:', error);
    cb({ code: grpc.status.INTERNAL, message: 'Course database error' });
  }
};
server.addService(loadService('course.proto').CourseService.service, {
  listCourses: handle((_call, cb) => cb(null, { courses: repository.listCourses() })),
  getCourse: handle((call, cb) => {
    const course = repository.getCourse(call.request.id);
    if (!course) return cb({ code: grpc.status.NOT_FOUND, message: 'Course not found' });
    cb(null, { course });
  }),
  getEnrollmentsByStudent: handle((call, cb) => cb(null, {
    enrollments: repository.getEnrollmentsByStudent(call.request.id)
  }))
});
const port = process.env.COURSE_PORT || '50052';
server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), (err) => {
  if (err) { console.error(err); db.close(); process.exitCode = 1; return; }
  console.log(`Course Service gRPC: 127.0.0.1:${port} (SQLite)`);
});
