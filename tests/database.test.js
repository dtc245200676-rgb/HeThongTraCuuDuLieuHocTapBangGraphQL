import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDatabase, migrate, seed, databasePath } from '../src/database/db.js';
import { studentRepository } from '../src/database/student-repository.js';
import { courseRepository } from '../src/database/course-repository.js';

function setup(t, service) {
  const db = openDatabase(service, ':memory:');
  t.after(() => db.close());
  migrate(db, service);
  seed(db, service);
  return db;
}

test('Student database migration and seed are repeatable; existing data is preserved', t => {
  const db = setup(t, 'student');
  db.prepare('UPDATE students SET name = ? WHERE id = ?').run('Updated', 'SV001');
  migrate(db, 'student');
  seed(db, 'student');
  const repo = studentRepository(db);
  assert.equal(repo.listStudents().length, 2);
  assert.equal(repo.getStudent('SV001').name, 'Updated');
  assert.equal(repo.getStudent('unknown'), null);
  assert.equal(repo.getStudent("' OR 1=1 --"), null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schema_migrations').get().n, 1);
  assert.throws(() => db.exec("INSERT INTO students VALUES ('SV003','Test','an@example.edu.vn')"));
});

test('Course database reads courses and enrollments without duplicating seed', t => {
  const db = setup(t, 'course');
  migrate(db, 'course');
  seed(db, 'course');
  const repo = courseRepository(db);
  assert.equal(repo.listCourses().length, 3);
  assert.equal(repo.getCourse('HP003').credits, 4);
  assert.equal(repo.getCourse('missing'), null);
  assert.deepEqual(repo.getEnrollmentsByStudent('SV001').map(e => e.courseId), ['HP001', 'HP003']);
  assert.deepEqual(repo.getEnrollmentsByStudent('missing'), []);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM enrollments').get().n, 3);
});

test('Course database enforces primary key, foreign key and valid credits', t => {
  const db = setup(t, 'course');
  assert.throws(() => db.exec("INSERT INTO enrollments VALUES ('SV001','HP001')"));
  assert.throws(() => db.exec("INSERT INTO enrollments VALUES ('SV001','INVALID')"));
  assert.throws(() => db.exec("INSERT INTO courses VALUES ('HP004','Invalid',0)"));
  assert.throws(() => db.exec("INSERT INTO courses VALUES ('HP004','Invalid',1.5)"));
});

test('Databases are separate and persist after closing and reopening', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'study-week2-'));
  const studentFile = path.join(dir, 'student.db');
  const courseFile = path.join(dir, 'course.db');
  try {
    assert.notEqual(databasePath('student'), databasePath('course'));
    for (const [service, filename] of [['student', studentFile], ['course', courseFile]]) {
      const db = openDatabase(service, filename);
      try { migrate(db, service); seed(db, service); } finally { db.close(); }
    }
    const studentDb = openDatabase('student', studentFile);
    const courseDb = openDatabase('course', courseFile);
    try {
      assert.equal(studentRepository(studentDb).getStudent('SV001').name, 'Nguyen Van An');
      assert.equal(courseRepository(courseDb).getCourse('HP001').credits, 3);
      assert.throws(() => studentDb.prepare('SELECT * FROM courses'));
      assert.throws(() => courseDb.prepare('SELECT * FROM students'));
    } finally { studentDb.close(); courseDb.close(); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
