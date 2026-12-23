export class CourseError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}
const fail = (kind, message) => { throw new CourseError(kind, message); };
function id(value) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (!/^[A-Za-z0-9_-]{1,50}$/.test(v)) fail('INVALID_ARGUMENT', 'Invalid id');
  return v;
}
function validate(input) {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (!title || title.length > 200) fail('INVALID_ARGUMENT', 'Title must contain 1-200 characters');
  if (!Number.isInteger(input.credits) || input.credits < 1 || input.credits > 2147483647) fail('INVALID_ARGUMENT', 'Credits must be a positive int32');
  return {id:id(input.id), title, credits:input.credits};
}
export function courseOperations(repo, studentExists) {
  function getCourse(value) {
    const course = repo.getCourse(id(value));
    if (!course) fail('NOT_FOUND', 'Course not found');
    return course;
  }
  const enrollment = input => ({studentId:id(input.studentId), courseId:id(input.courseId)});
  return {
    listCourses: () => repo.listCourses(), getCourse,
    createCourse(input) {
      const c = validate(input);
      if (repo.getCourse(c.id)) fail('ALREADY_EXISTS', 'Course id already exists');
      return repo.createCourse(c);
    },
    updateCourse(input) { const c = validate(input); getCourse(c.id); return repo.updateCourse(c); },
    deleteCourse(value) { if (!repo.deleteCourse(id(value))) fail('NOT_FOUND','Course not found'); return true; },
    getEnrollmentsByCourse: value => repo.getEnrollmentsByCourse(id(value)),
    getEnrollmentsByStudent: value => repo.getEnrollmentsByStudent(id(value)),
    async enrollStudent(input) {
      const e = enrollment(input);
      getCourse(e.courseId);
      if (!(await studentExists(e.studentId))) fail('NOT_FOUND','Student not found');
      getCourse(e.courseId);
      if (repo.getEnrollment(e.studentId,e.courseId)) fail('ALREADY_EXISTS','Enrollment already exists');
      return repo.enrollStudent(e);
    },
    unenrollStudent(input) { if (!repo.unenrollStudent(enrollment(input))) fail('NOT_FOUND','Enrollment not found'); return true; }
  };
}
