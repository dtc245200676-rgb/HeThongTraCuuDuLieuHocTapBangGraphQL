INSERT INTO courses (id, title, credits) VALUES
  ('HP001', 'Co so du lieu', 3),
  ('HP002', 'Quan tri du an', 3),
  ('HP003', 'Lap trinh nang cao', 4)
ON CONFLICT(id) DO NOTHING;

INSERT INTO enrollments (studentId, courseId) VALUES
  ('SV001', 'HP001'),
  ('SV001', 'HP003'),
  ('SV002', 'HP002')
ON CONFLICT(studentId, courseId) DO NOTHING;
