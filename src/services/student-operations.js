export class StudentError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}
const fail = (kind, message) => { throw new StudentError(kind, message); };
const clean = value => typeof value === 'string' ? value.trim() : '';
function validateId(value) {
  const id = clean(value);
  if (!/^[A-Za-z0-9_-]{1,50}$/.test(id)) fail('INVALID_ARGUMENT', 'Invalid student id');
  return id;
}
function validate(input) {
  const id = validateId(input.id);
  const name = clean(input.name);
  const email = clean(input.email).toLowerCase();
  if (!name || name.length > 100) fail('INVALID_ARGUMENT', 'Name must contain 1-100 characters');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('INVALID_ARGUMENT', 'Invalid email');
  return {id, name, email};
}
export function studentOperations(repo) {
  function getStudent(value) {
    const student = repo.getStudent(validateId(value));
    if (!student) fail('NOT_FOUND', 'Student not found');
    return student;
  }
  function checkEmail(student) {
    const owner = repo.findByEmail(student.email);
    if (owner && owner.id !== student.id) fail('ALREADY_EXISTS', 'Email already exists');
  }
  return {
    listStudents: () => repo.listStudents(),
    getStudent,
    createStudent(input) {
      const student = validate(input);
      if (repo.getStudent(student.id)) fail('ALREADY_EXISTS', 'Student id already exists');
      checkEmail(student);
      return repo.createStudent(student);
    },
    updateStudent(input) {
      const student = validate(input);
      getStudent(student.id);
      checkEmail(student);
      return repo.updateStudent(student);
    },
    deleteStudent(value) {
      const id = validateId(value);
      if (!repo.deleteStudent(id)) fail('NOT_FOUND', 'Student not found');
      return true;
    }
  };
}
