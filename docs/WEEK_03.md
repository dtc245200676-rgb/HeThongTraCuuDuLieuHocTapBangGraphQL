# Tuần 3 — Student Service

## Phạm vi
CRUD trên SQLite, validation và mở rộng hợp đồng gRPC. Không thay đổi Course Service, migration/seed hay GraphQL Gateway tuần 2. GraphQL mutation được dành cho tuần 5. Xóa sinh viên chỉ tác động DB Student; enrollment liên dịch vụ chưa được đồng bộ, cần xử lý ở tuần 4–5. Khi demo chỉ xóa sinh viên thử nghiệm SV003.

## Quy tắc validation (bổ sung)
ID 1–50 ký tự chữ ASCII, số, gạch ngang hoặc gạch dưới; tên 1–100 ký tự sau trim; email tối đa 254 ký tự, kiểm tra định dạng cơ bản, trim và lowercase. ID và email không được trùng. Update giữ nguyên ID và yêu cầu đủ tên/email.

## RPC
| RPC | Request | Response |
|---|---|---|
| ListStudents | {} | students |
| GetStudent | {id} | student |
| CreateStudent | {id,name,email} | student |
| UpdateStudent | {id,name,email} | student |
| DeleteStudent | {id} | deleted |

Lỗi gRPC: INVALID_ARGUMENT (3), NOT_FOUND (5), ALREADY_EXISTS (6), INTERNAL (13).

## Chạy và kiểm thử
Node >=22.13.0. Tại thư mục package.json: `npm install`, `npm run db:init` (chỉ cần khi chưa có dữ liệu mẫu), `npm test`, `npm run dev`.

Kiểm thử nhanh chỉ SQLite và nghiệp vụ: `node --test tests/database.test.js tests/student-operations.test.js`. Đã chạy 7/7 thành công bằng Node 22.16.0 trong môi trường tạo bản ZIP. Test gRPC và schema chưa chạy do thiếu dependencies; cần chạy npm test trên máy người học.

## Postman gRPC
Giữ `npm run dev` đang chạy. New > gRPC, server `localhost:50051`, import `proto/student.proto` (không bật TLS). Chọn StudentService và RPC tương ứng, Invoke từng request:

1. ListStudents: `{}`.
2. CreateStudent: `{"id":"SV003","name":"Sinh vien thu nghiem","email":"sv003@example.edu.vn"}`.
3. GetStudent: `{"id":"SV003"}`.
4. UpdateStudent: `{"id":"SV003","name":"Ten da cap nhat","email":"sv003@example.edu.vn"}`.
5. CreateStudent lại với cùng ID: ALREADY_EXISTS.
6. UpdateStudent với email `invalid`: INVALID_ARGUMENT.
7. DeleteStudent: `{"id":"SV003"}` -> deleted true.
8. GetStudent với SV003: NOT_FOUND.

GraphQL query cũ tại http://localhost:4000/graphql: `query { students { id name email } }`.

## Git
Giải nén và chép nội dung vào repo tuần 2, giữ .git, .env, data. Kiểm tra git status, git remote -v và git diff; npm test phải pass trước khi commit.

```
git add .
git commit -m "feat(week3): implement student service"
git push
```
