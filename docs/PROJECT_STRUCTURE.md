# Cấu trúc dự án

Frontend và backend là hai npm workspace độc lập trong cùng repository. Chạy
riêng qua `npm run dev:frontend` hoặc `npm run dev:backend` từ thư mục gốc.

```text
frontend/src/
  assets/                 Tài nguyên giao diện
  components/             Component dùng chung, layout, UI
  pages/                  Các module nghiệp vụ ở phía giao diện
  hooks/ contexts/         Hooks và state chia sẻ
  services/               Giao tiếp REST API
  types/ utils/            Kiểu dữ liệu và tiện ích
  routes/                 Khai báo điều hướng React Router

backend/src/
  config/                 Cấu hình runtime
  controllers/             Nhận request và trả response
  services/                Nghiệp vụ
  models/                  Prisma Client và lớp truy cập dữ liệu
  routes/                  REST endpoints
  middlewares/             Xử lý request dùng chung
  validators/              Ranh giới cho kiểm tra input
  interfaces/ types/       Hợp đồng và kiểu dữ liệu
  utils/                   Tiện ích backend

backend/prisma/
  schema.prisma            Schema PostgreSQL
  migrations/              Lịch sử thay đổi schema
```

Frontend hiện có màn hình auth, couple/invitation, dashboard, profile, ghi nhớ,
lịch, album và Love Care (ghi chu kỳ riêng tư). Các module dates, fund, bucket-list, chat, couple-rules,
penalties, settings, zodiac, ai-assistant và statistics mới là khung thư mục.

Backend có health, tài khoản/ghép đôi, các API M2 cho dashboard/ghi nhớ/lịch/album,
và API Love Care cho lịch sử chu kỳ riêng tư. Ngày chu kỳ được mã hóa trước khi
ghi vào database. Controller chỉ điều phối request và response; quyền truy cập và quy
tắc nghiệp vụ nằm trong service. Prisma schema và migration quản lý các model
hiện có.
