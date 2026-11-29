INSERT INTO students (id, name, email) VALUES
  ('SV001', 'Nguyen Van An', 'an@example.edu.vn'),
  ('SV002', 'Tran Thi Binh', 'binh@example.edu.vn')
ON CONFLICT(id) DO NOTHING;
