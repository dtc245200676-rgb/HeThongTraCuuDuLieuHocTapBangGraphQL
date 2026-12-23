# Đề tài 19 — Hệ thống tra cứu dữ liệu học tập bằng GraphQL

**Tuần 5/9 — GraphQL Gateway, mutation, resolver lồng nhau và xử lý lỗi.** Công cụ: VS Code, Node.js 22.13+ (khuyến nghị bản LTS 22 hoặc 24 mới nhất), Apollo Server 5, gRPC Node, GraphQL, SQLite tích hợp trong Node.js (`node:sqlite`). Không cần cài SQL Server hoặc SQLite CLI riêng.

## Yêu cầu đề bài
- Một GraphQL API tại `POST /graphql` làm đầu vào cho client.
- Student Service và Course Service độc lập, Gateway gọi qua gRPC.
- Có `Student`, `Course`, `Enrollment`; hỗ trợ truy vấn lồng nhau.
- Tuần 2: mỗi service dùng database riêng, migration và seed. Tuần 3: Student CRUD qua gRPC; Tuần 4: Course CRUD và enrollment. Tuần 5: tích hợp đầy đủ các mutation vào Gateway.

## Sơ đồ

```text
Client --HTTP GraphQL--> GraphQL API (4000)
                            | gRPC          | gRPC
                     Student Service   Course Service
                         (50051)          (50052)
                     data/student.db   data/course.db
                       students        courses, enrollments
```

## Chạy thử trong VS Code

Mở thư mục chứa `package.json` bằng File > Open Folder. Mở Terminal và chạy:

```bash
node -v
npm ci
npm run db:init
npm run test:db
npm test
npm run dev
```

`node -v` phải từ v22.13.0 trở lên. Node 22 có thể hiện ExperimentalWarning về SQLite; đây không phải lỗi. `npm run db:init` tạo 2 file DB, áp dụng migration và nạp dữ liệu mẫu. Các service tự áp dụng migration khi khởi động, nhưng không tự seed lại. `npm run db:migrate` chỉ tạo/cập nhật schema; `npm run db:seed` áp dụng migration và nạp dữ liệu mẫu nếu chưa có. Không cần seed lại mỗi lần chạy.

Truy cập http://127.0.0.1:4000/graphql bằng trình duyệt, dùng Apollo Sandbox hoặc gửi POST JSON bằng Postman. Chạy:

```graphql
query {
  students {
    id
    name
    email
    courses { id title credits }
  }
  courses { id title credits }
  enrollments(studentId: "SV001") { studentId courseId }
}
```

Kết quả kỳ vọng với seed gốc: 2 sinh viên, 3 học phần, 3 bản ghi đăng ký trong DB; SV001 có HP001 và HP003. `student(id: "UNKNOWN")` trả về null, `enrollments(studentId: "UNKNOWN")` trả về mảng rỗng. Dừng bằng Ctrl+C và chạy lại `npm run dev` để kiểm tra dữ liệu vẫn còn.

## Cấu trúc thư mục
- `src/gateway/` — GraphQL Gateway / schema / resolvers (mutation, truy vấn lồng nhau, xử lý lỗi).
- `src/services/` — Student Service và Course Service, mỗi process dùng DB riêng.
- `src/database/` — mở database, migration/seed, repository truy vấn SQL.
- `database/student/`, `database/course/` — SQL migration và seed độc lập.
- `data/` — database sinh ra tại máy chạy (không commit).
- `src/shared/`, `proto/` — tiện ích/hợp đồng gRPC (Student proto mở rộng CRUD).
- `docs/` — roadmap 9 tuần và tài liệu tuần 2.
- `tests/` — test schema và database.

## Tuần 3 — nghiệm thu và GitHub

Xem [WEEK_03.md](docs/WEEK_03.md) để kiểm thử CRUD qua Postman gRPC, validation và commit. `npm run test:student` chạy test nghiệp vụ và giao tiếp gRPC. Không xóa sinh viên seed có enrollment trong demo vì đồng bộ liên dịch vụ chưa thuộc tuần 3.

Commit: `feat(week3): implement student service`.

## Tuần 4

Xem [WEEK_04.md](docs/WEEK_04.md). Course CRUD và đăng ký/hủy học phần qua gRPC; kiểm tra sinh viên qua Student Service. GraphQL Gateway giữ nguyên đến tuần 5.

Commit: `feat(week4): implement course service`.

## Tuần 5

Xem [WEEK_05.md](docs/WEEK_05.md) để chạy các Query, Mutation và trường hợp lỗi trong Postman HTTP. `npm run test:gateway` kiểm thử schema và Gateway. Commit: `feat(week5): integrate graphql gateway`.
