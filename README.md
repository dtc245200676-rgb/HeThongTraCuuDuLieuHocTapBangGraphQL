# Đề tài 19 — Hệ thống tra cứu dữ liệu học tập bằng GraphQL

**Tuần 2/9 — cơ sở dữ liệu riêng cho từng service.** Công cụ: VS Code, Node.js 22.13+ (khuyến nghị bản LTS 22 hoặc 24 mới nhất), Apollo Server 5, gRPC Node, GraphQL, SQLite tích hợp trong Node.js (`node:sqlite`). Không cần cài SQL Server hoặc SQLite CLI riêng.

## Yêu cầu đề bài
- Một GraphQL API tại `POST /graphql` làm đầu vào cho client.
- Student Service và Course Service độc lập, Gateway gọi qua gRPC.
- Có `Student`, `Course`, `Enrollment`; hỗ trợ truy vấn lồng nhau.
- Tuần 2: mỗi service dùng database riêng, migration và seed. CRUD/mutation, lọc và các chức năng còn lại tiếp tục ở các tuần sau theo roadmap.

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
npm install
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
- `src/gateway/` — GraphQL gateway / schema / resolvers (giữ nguyên tuần 1).
- `src/services/` — Student Service và Course Service, mỗi process dùng DB riêng.
- `src/database/` — mở database, migration/seed, repository truy vấn SQL.
- `database/student/`, `database/course/` — SQL migration và seed độc lập.
- `data/` — database sinh ra tại máy chạy (không commit).
- `src/shared/`, `proto/` — tiện ích/hợp đồng gRPC (giữ nguyên).
- `docs/` — roadmap 9 tuần và tài liệu tuần 2.
- `tests/` — test schema và database.

## GitHub — commit tuần 2

Thực hiện trong thư mục repo Git hiện có (không tạo Git mới nếu đã có repo):

```bash
git status
git remote -v
git add .
git diff --cached --stat
git commit -m "feat(week2): add separate databases"
git push
```

Nếu chưa có upstream, dùng `git push -u origin main` khi nhánh hiện tại là `main`. Kiểm tra remote và branch trước khi push. Không force push. Không commit `node_modules`, `.env` hoặc `data/`. Nếu repo đã thay đổi kể từ bản ZIP tuần 1, kiểm tra và hợp nhất thay đổi trước khi commit.

## Nghiệm thu tuần 2
- [x] Hai bộ migration/seed SQL và hai file DB độc lập khi chạy init.
- [x] Service đọc từ SQLite, không còn mảng mock.
- [x] Test database: migration/seed lặp lại, truy vấn, ràng buộc, lưu bền và tách DB.
- [ ] Chạy `npm test` và `npm run dev`, kiểm tra truy vấn GraphQL trên máy có dependencies.
- [ ] Commit và push lên GitHub.

Xem chi tiết tại `docs/WEEK_02.md` và `docs/ROADMAP_9_WEEKS.md`.
