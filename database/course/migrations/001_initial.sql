CREATE TABLE courses (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  credits INTEGER NOT NULL CHECK (typeof(credits) = 'integer' AND credits > 0)
);

CREATE TABLE enrollments (
  studentId TEXT NOT NULL CHECK (length(trim(studentId)) > 0),
  courseId TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (studentId, courseId)
);
