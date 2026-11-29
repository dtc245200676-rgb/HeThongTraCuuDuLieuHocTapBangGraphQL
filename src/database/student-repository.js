export function studentRepository(db) {
  const list = db.prepare('SELECT id, name, email FROM students ORDER BY id');
  const get = db.prepare('SELECT id, name, email FROM students WHERE id = ?');
  return {
    listStudents: () => list.all(),
    getStudent: id => get.get(id) ?? null
  };
}
