import { grpc, loadService } from '../shared/grpc.js';
import { courseRepository } from '../database/course-repository.js';
import { courseOperations, CourseError } from './course-operations.js';

export function createCourseServer(db, studentExists) {
  const ops = courseOperations(courseRepository(db), studentExists);
  const server = new grpc.Server();
  const handle = fn => async (call, cb) => {
    try { cb(null, await fn(call.request)); }
    catch (error) {
      if (error instanceof CourseError) return cb({code:grpc.status[error.kind], message:error.message});
      if (/UNIQUE constraint failed/i.test(error.message)) return cb({code:grpc.status.ALREADY_EXISTS,message:'Duplicate record'});
      console.error('Course service error:', error);
      cb({code:grpc.status.INTERNAL,message:'Course service error'});
    }
  };
  server.addService(loadService('course.proto').CourseService.service, {
    listCourses: handle(() => ({courses:ops.listCourses()})),
    getCourse: handle(r => ({course:ops.getCourse(r.id)})),
    createCourse: handle(r => ({course:ops.createCourse(r)})),
    updateCourse: handle(r => ({course:ops.updateCourse(r)})),
    deleteCourse: handle(r => ({deleted:ops.deleteCourse(r.id)})),
    getEnrollmentsByCourse: handle(r => ({enrollments:ops.getEnrollmentsByCourse(r.id)})),
    getEnrollmentsByStudent: handle(r => ({enrollments:ops.getEnrollmentsByStudent(r.id)})),
    enrollStudent: handle(async r => ({enrollment:await ops.enrollStudent(r)})),
    unenrollStudent: handle(r => ({deleted:ops.unenrollStudent(r)}))
  });
  return server;
}
