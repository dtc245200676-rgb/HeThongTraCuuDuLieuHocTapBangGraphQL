export function courseRepository(db) {
  const list = db.prepare('SELECT id, title, credits FROM courses ORDER BY id');
  const get = db.prepare('SELECT id, title, credits FROM courses WHERE id = ?');
  const enrollments = db.prepare('SELECT studentId, courseId FROM enrollments WHERE studentId = ? ORDER BY courseId');
  return {
    createCourse: c => { db.prepare('INSERT INTO courses VALUES (?, ?, ?)').run(c.id,c.title,c.credits); return get.get(c.id); },
    updateCourse: c => { db.prepare('UPDATE courses SET title = ?, credits = ? WHERE id = ?').run(c.title,c.credits,c.id); return get.get(c.id); },
    deleteCourse: id => db.prepare('DELETE FROM courses WHERE id = ?').run(id).changes > 0,
    getEnrollment: (studentId, courseId) => db.prepare('SELECT studentId, courseId FROM enrollments WHERE studentId = ? AND courseId = ?').get(studentId,courseId) ?? null,
    enrollStudent: e => { db.prepare('INSERT INTO enrollments VALUES (?, ?)').run(e.studentId,e.courseId); return e; },
    unenrollStudent: e => db.prepare('DELETE FROM enrollments WHERE studentId = ? AND courseId = ?').run(e.studentId,e.courseId).changes > 0,
    listCourses: () => list.all(),
    getCourse: id => get.get(id) ?? null,
    getEnrollmentsByCourse: id => db.prepare('SELECT studentId, courseId FROM enrollments WHERE courseId = ? ORDER BY studentId').all(id),
    getEnrollmentsByStudent: id => enrollments.all(id)
  };
}
