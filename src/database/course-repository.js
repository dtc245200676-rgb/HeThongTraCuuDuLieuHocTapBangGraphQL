export function courseRepository(db) {
  const list = db.prepare('SELECT id, title, credits FROM courses ORDER BY id');
  const get = db.prepare('SELECT id, title, credits FROM courses WHERE id = ?');
  const enrollments = db.prepare('SELECT studentId, courseId FROM enrollments WHERE studentId = ? ORDER BY courseId');
  return {
    listCourses: () => list.all(),
    getCourse: id => get.get(id) ?? null,
    getEnrollmentsByStudent: id => enrollments.all(id)
  };
}
