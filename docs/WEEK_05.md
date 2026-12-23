# Tuần 5 — GraphQL Gateway

## Mục tiêu
- Gateway là điểm truy cập HTTP duy nhất cho client; gọi Student/Course Service qua gRPC, mỗi service giữ DB riêng.
- Giữ các Query hiện có, bổ sung 8 Mutation và resolver lồng nhau hai chiều Student/Course, Enrollment.
- Mở rộng CourseService với GetEnrollmentsByCourse để truy vấn ngược.
- Chuyển mã lỗi gRPC thành extensions.code của GraphQL, không trả stack trace cho client.

## Chạy thử trên VS Code
Node >=22.13 (kiểm thử trên Node 24.24.0). Chép mã nguồn vào repo tuần 4 (giữ .git, .env, data).
Chạy `npm ci`, `npm test`. Nếu chưa có DB và dữ liệu mẫu, chạy `npm run db:init`. Chạy `npm run dev`.

## Postman HTTP
POST http://localhost:4000/graphql; Body > raw > JSON, Content-Type: application/json.
Mỗi dòng JSON bên dưới là một request độc lập. Demo dùng DB seed gốc và ID thử nghiệm riêng.
Nếu ID thử nghiệm đã tồn tại, dùng ID khác hoặc dọn bản ghi thử nghiệm trước.

1. Truy vấn lồng nhau:
```json
{"query":"query { students { id name courses { id title students { id name } } } enrollments(studentId:\"SV001\") { student { name } course { title } } }"}
```
2. Tạo sinh viên:
```json
{"query":"mutation { createStudent(input:{id:\"SV005\",name:\"Sinh vien demo\",email:\"sv005@example.edu.vn\"}) { id name email } }"}
```
3. Tạo học phần:
```json
{"query":"mutation { createCourse(input:{id:\"HP005\",title:\"GraphQL\",credits:3}) { id title credits } }"}
```
4. Đăng ký:
```json
{"query":"mutation { enrollStudent(input:{studentId:\"SV005\",courseId:\"HP005\"}) { student { id name } course { id title } } }"}
```
5. Lặp request 4: errors[0].extensions.code = CONFLICT.
6. Cập nhật:
```json
{"query":"mutation { updateStudent(input:{id:\"SV005\",name:\"Ten moi\",email:\"sv005@example.edu.vn\"}) { name } updateCourse(input:{id:\"HP005\",title:\"GraphQL nang cao\",credits:4}) { credits } }"}
```
7. Thử xóa sinh viên đang đăng ký: FAILED_PRECONDITION.
```json
{"query":"mutation { deleteStudent(id:\"SV005\") }"}
```
8. Hủy đăng ký và dọn dữ liệu demo (mutation chạy theo thứ tự khai báo):
```json
{"query":"mutation { unenrollStudent(input:{studentId:\"SV005\",courseId:\"HP005\"}) deleteStudent(id:\"SV005\") deleteCourse(id:\"HP005\") }"}
```
9. Kiểm tra dữ liệu sai: BAD_USER_INPUT.
```json
{"query":"mutation { createCourse(input:{id:\"BAD\",title:\"Invalid\",credits:0}) { id } }"}
```
10. Tra cứu không tồn tại: data.student = null.
```json
{"query":"{ student(id:\"UNKNOWN\") { id } }"}
```

Lỗi nghiệp vụ tại resolver thường trả HTTP 200 kèm errors, không chỉ dựa vào HTTP status.
Các mã: BAD_USER_INPUT, NOT_FOUND, CONFLICT, FAILED_PRECONDITION, SERVICE_UNAVAILABLE, SERVICE_TIMEOUT, INTERNAL_SERVER_ERROR.

## Giới hạn
Gateway chặn xóa sinh viên nếu còn enrollment; xóa trực tiếp qua gRPC cũ hoặc thao tác đồng thời vẫn có thể tạo dữ liệu mồ côi vì chưa có giao dịch phân tán. Course.students có phần tử nullable để biểu diễn student đã mất; Enrollment.student/course cũng nullable. Xóa Course vẫn cascade. Chưa batching, pagination, auth, Docker (theo roadmap). Chỉ chạy local, chưa triển khai production.

## Nghiệm thu
- npm test: 17/17 pass (SQLite, Student/Course gRPC, schema, GraphQL tích hợp hai service và lỗi).
- Smoke test HTTP thực tế: truy vấn Student.courses.students và mutation createCourse thành công.
- Test thực hiện trên Node v24.24.0; cần kiểm thử trên máy người học trước khi push.
- Không kèm node_modules hoặc DB demo. Có package-lock.json để tái lập dependencies.

## Git
```bash
git status
git add .
git diff --cached --stat
git commit -m "feat(week5): integrate graphql gateway"
git push
git log --oneline -5
```
