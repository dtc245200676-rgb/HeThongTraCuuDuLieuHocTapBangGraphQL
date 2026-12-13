# Tuần 4 — Course Service

CRUD học phần và đăng ký/hủy đăng ký qua gRPC. Giữ nguyên Gateway tuần 3 và schema SQLite hiện có.

## Chạy
Node >=22.13; `npm install`, `npm run db:init` (nếu chưa có DB mẫu), `npm test`, `npm run dev`.

## Postman
New > gRPC, địa chỉ `127.0.0.1:50052`, import `proto/course.proto`. Chọn RPC và Invoke từng bước:

| RPC | Message JSON | Kỳ vọng |
|---|---|---|
| ListCourses | `{}` | Danh sách học phần |
| CreateCourse | `{"id":"HP004","title":"GraphQL","credits":3}` | OK |
| CreateCourse (lặp lại) | `{"id":"HP004","title":"GraphQL","credits":3}` | ALREADY_EXISTS |
| UpdateCourse | `{"id":"HP004","title":"GraphQL nâng cao","credits":4}` | OK |
| GetCourse | `{"id":"HP004"}` | 4 tín chỉ |
| EnrollStudent | `{"studentId":"SV001","courseId":"HP004"}` | OK |
| EnrollStudent (lặp lại) | `{"studentId":"SV001","courseId":"HP004"}` | ALREADY_EXISTS |
| GetEnrollmentsByStudent | `{"id":"SV001"}` | Có HP004 |
| UnenrollStudent | `{"studentId":"SV001","courseId":"HP004"}` | deleted=true |
| DeleteCourse | `{"id":"HP004"}` | deleted=true |
| GetCourse | `{"id":"HP004"}` | NOT_FOUND |

Kiểm tra thêm credits=0 (INVALID_ARGUMENT), sinh viên không tồn tại khi đăng ký (NOT_FOUND). Chỉ dùng học phần thử nghiệm. Xóa học phần sẽ xóa đăng ký liên quan theo ON DELETE CASCADE. Student Service được gọi để kiểm tra sinh viên tồn tại trước khi đăng ký; chưa có giao dịch phân tán hoặc đồng bộ khi xóa sinh viên. Nếu Student Service không phản hồi, trả UNAVAILABLE. Không thêm GraphQL mutation ở tuần này.

Commit: `feat(week4): implement course service`.
