# Tuần 2 — thiết kế Student DB và Course DB

## Phạm vi
Thay dữ liệu mock tuần 1 bằng SQLite lưu trên đĩa. Giữ nguyên GraphQL schema, gateway, gRPC proto và dữ liệu mẫu. Chọn SQLite vì nhẹ, chạy trực tiếp trên Node.js 22.13+, không cần máy chủ DB riêng. Chưa thêm CRUD/mutation, lọc, xác thực hoặc triển khai Docker; các tuần sau sẽ xử lý.

## Mô hình dữ liệu

| Database | Bảng | Cột và ràng buộc |
|---|---|---|
| student.db | students | id (PK), name (NOT NULL), email (UNIQUE, NOT NULL) |
| course.db | courses | id (PK), title (NOT NULL), credits (số nguyên dương) |
| course.db | enrollments | studentId, courseId (FK đến courses.id), PK ghép (studentId, courseId) |

`studentId` trong enrollments là tham chiếu logic tới Student Service, không có khóa ngoại xuyên database; việc xác minh sinh viên qua gRPC khi ghi enrollment thuộc tuần 4. `courseId` có khóa ngoại nội bộ và xóa liên đới khi học phần bị xóa. Mỗi DB có bảng `schema_migrations` để ghi các migration đã áp dụng. SQL truy vấn dùng prepared statements. Seed có thể chạy lại mà không ghi đè bản ghi trùng ID, nhưng có thể thêm lại dữ liệu mẫu đã bị xóa; chỉ dùng cho demo local.

## Nghiệm thu
1. `npm run db:init` tạo `data/student.db` và `data/course.db`.
2. `npm run db:init` lần nữa không nhân đôi dữ liệu mẫu.
3. `npm run test:db` chạy 4 test database; `npm test` chạy thêm test schema từ tuần 1.
4. `npm run dev` và truy vấn `students { id name courses { id title } }` qua GraphQL; kiểm tra SV001 có HP001 và HP003.
5. Khởi động lại service mà không seed lại; truy vấn vẫn trả dữ liệu đã lưu.
6. Chụp ảnh terminal, hai file database và kết quả GraphQL để làm minh chứng. Commit `feat(week2): add separate databases`.

## Kết quả kiểm tra tại môi trường tạo bản tuần 2
4 test SQLite chạy được trên Node.js 22.16.0. Việc tải dependency npm bị chặn bởi kết nối mạng, vì vậy chưa chạy được test schema, gRPC/Apollo và kiểm thử đầu-cuối. Cần xác nhận các mục này trên máy phát triển trước khi push. Không có xác nhận push GitHub từ môi trường này.
