export function studentRepository(db) {
  const list = db.prepare('SELECT id, name, email FROM students ORDER BY id');
  const get = db.prepare('SELECT id, name, email FROM students WHERE id = ?');
  const insert = db.prepare('INSERT INTO students (id, name, email) VALUES (?, ?, ?)');
  const update = db.prepare('UPDATE students SET name = ?, email = ? WHERE id = ?');
  const remove = db.prepare('DELETE FROM students WHERE id = ?');
  const emailOwner = db.prepare('SELECT id FROM students WHERE lower(email) = lower(?)');
  return {
    listStudents: () => list.all(),
    getStudent: id => get.get(id) ?? null,
    findByEmail: email => emailOwner.get(email) ?? null,
    createStudent: ({id, name, email}) => { insert.run(id, name, email); return get.get(id); },
    updateStudent: ({id, name, email}) => update.run(name, email, id).changes ? get.get(id) : null,
    deleteStudent: id => remove.run(id).changes > 0
  };
}
