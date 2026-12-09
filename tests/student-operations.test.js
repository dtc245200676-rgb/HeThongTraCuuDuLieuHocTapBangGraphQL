import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate, seed } from '../src/database/db.js';
import { studentRepository } from '../src/database/student-repository.js';
import { studentOperations } from '../src/services/student-operations.js';
function setup(t) {
  const db = openDatabase('student', ':memory:');
  t.after(() => db.close());
  migrate(db, 'student'); seed(db, 'student');
  return studentOperations(studentRepository(db));
}
const sample = {id:'SV003', name:'Test Student', email:'test@example.edu.vn'};
test('Student CRUD lifecycle', t => {
  const ops = setup(t);
  assert.equal(ops.listStudents().length, 2);
  assert.deepEqual({...ops.createStudent(sample)}, sample);
  assert.equal(ops.getStudent(sample.id).name, sample.name);
  assert.equal(ops.updateStudent({...sample, name:'Updated'}).name, 'Updated');
  assert.equal(ops.listStudents().length, 3);
  assert.equal(ops.deleteStudent(sample.id), true);
  assert.equal(ops.listStudents().length, 2);
  assert.throws(() => ops.getStudent(sample.id), {kind:'NOT_FOUND'});
});
test('Validation rejects invalid input and preserves data', t => {
  const ops = setup(t);
  for (const change of [{id:''}, {id:'bad id'}, {name:' '}, {email:'wrong'}]) {
    assert.throws(() => ops.createStudent({...sample,...change}), {kind:'INVALID_ARGUMENT'});
  }
  assert.equal(ops.listStudents().length, 2);
});
test('Duplicate ids and emails; normalization; missing records', t => {
  const ops = setup(t);
  assert.throws(() => ops.createStudent({...sample,id:'SV001'}), {kind:'ALREADY_EXISTS'});
  assert.throws(() => ops.createStudent({...sample,email:'AN@EXAMPLE.EDU.VN'}), {kind:'ALREADY_EXISTS'});
  const created = ops.createStudent({...sample,name:'  Test Student ',email:' TEST@EXAMPLE.EDU.VN '});
  assert.equal(created.email,sample.email);
  assert.equal(created.name,sample.name);
  assert.throws(() => ops.updateStudent({...sample,email:'an@example.edu.vn'}), {kind:'ALREADY_EXISTS'});
  assert.throws(() => ops.updateStudent({...sample,id:'MISSING'}), {kind:'NOT_FOUND'});
  assert.throws(() => ops.deleteStudent('MISSING'), {kind:'NOT_FOUND'});
  assert.equal(ops.getStudent(sample.id).email,sample.email);
});
