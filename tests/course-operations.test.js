import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase,migrate,seed} from '../src/database/db.js';
import {courseRepository} from '../src/database/course-repository.js';
import {courseOperations} from '../src/services/course-operations.js';
function setup(t) {
  const db=openDatabase('course',':memory:'); t.after(()=>db.close()); migrate(db,'course'); seed(db,'course');
  return courseOperations(courseRepository(db),async id=>id==='SV001');
}
const course={id:'HP004',title:'GraphQL',credits:3};
const e={studentId:'SV001',courseId:'HP004'};
test('Course CRUD',t=>{const ops=setup(t); assert.equal(ops.listCourses().length,3); assert.deepEqual({...ops.createCourse(course)},course); assert.equal(ops.updateCourse({...course,credits:4}).credits,4); assert.equal(ops.getCourse(course.id).credits,4); assert.equal(ops.deleteCourse(course.id),true); assert.throws(()=>ops.getCourse(course.id),{kind:'NOT_FOUND'});});
test('Course validation and duplicates',t=>{const ops=setup(t); for(const bad of [{...course,id:''},{...course,title:' '},{...course,credits:0},{...course,credits:1.5}]) assert.throws(()=>ops.createCourse(bad),{kind:'INVALID_ARGUMENT'}); ops.createCourse(course); assert.throws(()=>ops.createCourse(course),{kind:'ALREADY_EXISTS'}); assert.throws(()=>ops.updateCourse({...course,id:'MISSING'}),{kind:'NOT_FOUND'});});
test('Enrollment create, duplicate, remove and missing records',async t=>{const ops=setup(t); ops.createCourse(course); assert.deepEqual(await ops.enrollStudent(e),e); await assert.rejects(ops.enrollStudent(e),{kind:'ALREADY_EXISTS'}); await assert.rejects(ops.enrollStudent({...e,studentId:'UNKNOWN'}),{kind:'NOT_FOUND'}); await assert.rejects(ops.enrollStudent({...e,courseId:'UNKNOWN'}),{kind:'NOT_FOUND'}); assert.equal(ops.unenrollStudent(e),true); assert.throws(()=>ops.unenrollStudent(e),{kind:'NOT_FOUND'});});
test('Course deletion cascades enrollment',async t=>{const ops=setup(t); ops.createCourse(course); await ops.enrollStudent(e); ops.deleteCourse(course.id); assert.equal(ops.getEnrollmentsByStudent(e.studentId).some(x=>x.courseId===course.id),false);});
