import test from 'node:test';
import assert from 'node:assert/strict';
import { ApolloServer } from '@apollo/server';
import { grpc, loadService } from '../src/shared/grpc.js';
import { openDatabase, migrate, seed } from '../src/database/db.js';
import { createStudentServer } from '../src/services/student.js';
import { createCourseServer } from '../src/services/course.js';
import { typeDefs } from '../src/gateway/schema.js';
import { createResolvers } from '../src/gateway/resolvers.js';

const bind = server => new Promise((resolve, reject) =>
  server.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(),
    (err, port) => err ? reject(err) : resolve(port)));
function call(client, method, request) {
  return new Promise((resolve, reject) => client[method](request, { deadline: Date.now() + 3000 },
    (err, result) => err ? reject(err) : resolve(result)));
}
async function setup(t) {
  const studentDb = openDatabase('student', ':memory:');
  const courseDb = openDatabase('course', ':memory:');
  let studentServer, courseServer, studentClient, courseClient, gateway;
  t.after(async () => {
    if (gateway) await gateway.stop();
    studentClient?.close(); courseClient?.close();
    studentServer?.forceShutdown(); courseServer?.forceShutdown();
    studentDb.close(); courseDb.close();
  });
  for (const [db, service] of [[studentDb,'student'],[courseDb,'course']]) {
    migrate(db, service); seed(db, service);
  }
  studentServer = createStudentServer(studentDb);
  studentClient = new (loadService('student.proto').StudentService)(`127.0.0.1:${await bind(studentServer)}`, grpc.credentials.createInsecure());
  courseServer = createCourseServer(courseDb, async id => {
    try { return Boolean((await call(studentClient,'getStudent',{id})).student); }
    catch (err) { if (err.code === grpc.status.NOT_FOUND) return false; throw err; }
  });
  courseClient = new (loadService('course.proto').CourseService)(`127.0.0.1:${await bind(courseServer)}`, grpc.credentials.createInsecure());
  gateway = new ApolloServer({typeDefs, resolvers:createResolvers(studentClient,courseClient)});
  return async (query, variables) => {
    const response = await gateway.executeOperation({query, variables});
    assert.equal(response.body.kind,'single');
    return response.body.singleResult;
  };
}
function ok(result) { assert.equal(result.errors, undefined, JSON.stringify(result.errors)); return result.data; }
function error(result, code) { assert.equal(result.errors?.[0].extensions.code,code); }

test('GraphQL nested queries in both directions and enrollment relations', async t => {
  const query = await setup(t);
  const data = ok(await query('{ student(id:"SV001") { courses { id students { id } } } enrollments(studentId:"SV001") { student { id } course { id } } }'));
  assert.deepEqual(data.student.courses.map(c=>c.id),['HP001','HP003']);
  assert.deepEqual(data.student.courses[0].students.map(s=>s.id),['SV001']);
  assert.equal(data.enrollments[0].student.id,'SV001');
  assert.equal(data.enrollments[0].course.id,'HP001');
  assert.equal(ok(await query('{ student(id:"UNKNOWN") { id } course(id:"UNKNOWN") { id } }')).student,null);
});
test('GraphQL mutations, validation, duplicates, enrollment and deletion guard', async t => {
  const query = await setup(t);
  const student = 'mutation($input:StudentInput!){createStudent(input:$input){id name}}';
  const input = {id:'SV003',name:'Test Student',email:'sv003@example.edu.vn'};
  assert.equal(ok(await query(student,{input})).createStudent.id,'SV003');
  error(await query(student,{input}),'CONFLICT');
  error(await query(student,{input:{...input,id:'SV004',email:'invalid'}}),'BAD_USER_INPUT');
  assert.equal(ok(await query('mutation($input:StudentInput!){updateStudent(input:$input){name}}',{input:{...input,name:'Updated'}})).updateStudent.name,'Updated');
  ok(await query('mutation{createCourse(input:{id:"HP004",title:"GraphQL",credits:3}){id}}'));
  assert.equal(ok(await query('mutation{updateCourse(input:{id:"HP004",title:"GraphQL",credits:4}){credits}}')).updateCourse.credits,4);
  const enrollment = 'mutation{enrollStudent(input:{studentId:"SV003",courseId:"HP004"}){student{id} course{credits}}}';
  assert.equal(ok(await query(enrollment)).enrollStudent.course.credits,4);
  error(await query(enrollment),'CONFLICT');
  error(await query('mutation{deleteStudent(id:"SV003")}'),'FAILED_PRECONDITION');
  error(await query('mutation{enrollStudent(input:{studentId:"UNKNOWN",courseId:"HP004"}){studentId}}'),'NOT_FOUND');
  assert.equal(ok(await query('mutation{unenrollStudent(input:{studentId:"SV003",courseId:"HP004"})}')).unenrollStudent,true);
  assert.equal(ok(await query('mutation{deleteStudent(id:"SV003")}')).deleteStudent,true);
  assert.equal(ok(await query('mutation{deleteCourse(id:"HP004")}')).deleteCourse,true);
  error(await query('mutation{deleteCourse(id:"HP004")}'),'NOT_FOUND');
});
test('GraphQL safely maps service failure by numeric gRPC status', async () => {
  const studentClient = {listStudents(_r,_o,cb){cb({code:grpc.status.UNAVAILABLE,details:'private backend address'});}};
  const gateway = new ApolloServer({typeDefs,resolvers:createResolvers(studentClient,{})});
  try {
    const response = await gateway.executeOperation({query:'{students{id}}'});
    const result=response.body.singleResult;
    error(result,'SERVICE_UNAVAILABLE');
    assert.equal(result.errors[0].message,'Service unavailable');
  } finally { await gateway.stop(); }
});
