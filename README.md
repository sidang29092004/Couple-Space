# Couple Space

Couple Space là bộ khung full-stack cho một không gian riêng tư dành cho hai
người. Frontend và backend nằm trong hai npm workspace riêng, dùng chung một
repository.

## Hiện trạng

Đây là nền tảng đang được phát triển theo các mốc trong
[docs/ROADMAP.md](docs/ROADMAP.md). Giai đoạn 1 (M1–M2) đã hoàn thành và đạt
42/42 kiểm tra E2E trên dữ liệu PostgreSQL local, gồm luồng hai tài khoản và
kiểm tra responsive mobile/desktop. Bộ E2E toàn bộ phần hiện có đạt 43/43, trong
đó có lát cắt M3 CARE01–CARE03 cho ghi ngày bắt đầu/kết thúc và lịch sử chu kỳ
riêng tư.

## Công nghệ

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router DOM, Axios,
  Lucide React
- **Backend:** Node.js, Express.js, TypeScript, REST API, JWT, bcrypt
- **Database:** PostgreSQL, Prisma ORM
- **Công cụ:** npm workspaces, Git, ESLint, Prettier, dotenv

Tailwind được kết nối với Vite bằng plugin `@tailwindcss/vite`. Frontend gửi
request tới `/api/v1`; Vite chuyển tiếp request sang backend ở cổng `3000`.

## Yêu cầu

- Node.js 24.11 trở lên hoặc Node.js 26 trở lên
- npm đi kèm Node.js
- PostgreSQL khi bắt đầu dùng database; hiện tại không cần database để chạy API
  hoặc health endpoint

## Cài đặt

Chạy từ thư mục gốc của repository:

```sh
npm install
```

### Nếu dùng PowerShell trên Windows

Một số máy chặn `npm.ps1` theo Execution Policy, khiến lệnh `npm` báo
`running scripts is disabled`. Trong terminal PowerShell, dùng `npm.cmd` thay
cho `npm`; cách này không cần thay đổi thiết lập bảo mật của máy:

```powershell
npm.cmd install
npm.cmd run dev:frontend
npm.cmd run dev:backend
```

Tạo file môi trường local cho backend. Trên PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

Hoặc trên macOS/Linux:

```sh
cp backend/.env.example backend/.env
```

Nếu dùng database, sửa `DATABASE_URL` trong `backend/.env` cho khớp PostgreSQL
local. Đặt `JWT_SECRET` thành một giá trị riêng, ngẫu nhiên, dài ít nhất 32 ký tự
để session tiếp tục hợp lệ sau khi backend khởi động lại. Không commit file
`.env` hoặc đặt thông tin thật trong `.env.example`. Tạo `CYCLE_DATA_ENCRYPTION_KEY`
là khóa base64 32 byte để mã hóa ngày chu kỳ; giữ khóa này trong cấu hình bí mật
được sao lưu an toàn vì mất khóa sẽ không đọc được các bản ghi đã mã hóa.

Tạo khóa trên PowerShell bằng Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Dán kết quả vào `CYCLE_DATA_ENCRYPTION_KEY` trong `backend/.env`.

## Chạy frontend và backend

Mở hai terminal tại thư mục gốc.

Terminal thứ nhất — frontend:

```sh
npm run dev:frontend
```

Vite hiển thị địa chỉ trang trong terminal (mặc định `http://localhost:5173`).

Terminal thứ hai — backend:

```sh
npm run dev:backend
```

API mặc định chạy tại `http://localhost:3000`. Kiểm tra server bằng:

```text
GET http://localhost:3000/api/v1/health
```

Khi frontend đang chạy, có thể gọi cùng endpoint qua proxy:

```text
GET http://localhost:5173/api/v1/health
```

Health endpoint xác nhận tiến trình API đang phản hồi; nó không kiểm tra kết nối
PostgreSQL.

## Cấu trúc và module

- `frontend/src/components/`: component dùng chung, layout và UI.
- `frontend/src/pages/`: auth, dashboard, couple, profile, calendar, memories,
  albums, dates, fund, love-care, bucket-list, chat, couple-rules, penalties,
  settings, zodiac, ai-assistant và statistics.
- `frontend/src/hooks/`, `contexts/`, `services/`, `types/`, `utils/`, `routes/`:
  hooks, state chia sẻ, API client, kiểu dữ liệu, tiện ích và điều hướng.
- `backend/src/controllers/`: tiếp nhận request và trả response.
- `backend/src/services/`: xử lý nghiệp vụ.
- `backend/src/models/`: Prisma Client và lớp truy cập dữ liệu.
- `backend/src/routes/`, `middlewares/`, `validators/`, `interfaces/`,
  `types/`, `config/`, `utils/`: endpoint, xử lý request, kiểm tra input, hợp
  đồng dữ liệu, cấu hình và tiện ích.
- `backend/prisma/`: schema PostgreSQL và thư mục migration.
- `docs/`: tài liệu cấu trúc, API và database.

Thư mục module còn trống có `.gitkeep` để Git lưu lại cấu trúc. Xem thêm
[PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).

## Database và Prisma

Schema nằm ở `backend/prisma/schema.prisma`; connection string được đọc từ
`backend/.env` qua `backend/prisma.config.ts`. Prisma Client được sinh vào
`backend/src/generated/prisma/` khi build backend hoặc chạy:

```sh
npm run db:generate --workspace backend
```

Các model M1, M2 và M3 cùng migration tương ứng đã có. Để tạo và áp dụng
migration mới sau khi thay đổi Prisma schema, chạy:

```sh
npm run db:migrate --workspace backend
```

Triển khai migration đã tạo lên môi trường đích bằng:

```sh
npm run db:deploy --workspace backend
```

Xem [DATABASE.md](docs/DATABASE.md) để biết chi tiết.

## Build, lint và định dạng

```sh
npm run build:frontend
npm run build:backend
npm run lint
npm run format:check
```

`npm run format` tự định dạng các file được Prettier hỗ trợ. Sau khi build,
backend có thể chạy bằng `npm start --workspace backend`.

## Phạm vi M1

Đăng ký, đăng nhập và ghép đôi dùng email/mật khẩu cùng session cookie an toàn.
Google login, xác minh/khôi phục mật khẩu qua email, upload ảnh đại diện/ảnh bìa
và mã QR mời sẽ được bổ sung khi cấu hình dịch vụ OAuth, email và lưu trữ phù hợp.

## M2 đã hoàn thành

M2 có dashboard ngày bên nhau/kỷ niệm/sự kiện/ảnh nổi bật; sở thích, ghi chú và
nhật ký; lịch tháng và sự kiện; album ảnh cơ bản. Ghi nhớ, sự kiện, album mặc
định riêng tư. Sinh nhật chỉ được đưa vào không gian chung khi chủ tài khoản bật
chia sẻ trong hồ sơ. Ảnh hỗ trợ JPEG/PNG/WebP tối đa 5 MB và hiện lưu trong
PostgreSQL. Migration M2 đã được áp dụng trên PostgreSQL local; các luồng MVP
đạt E2E trên hai tài khoản và mobile/desktop.

## M3 đang triển khai

Lát cắt CARE01–CARE03 đã triển khai và kiểm tra: ghi ngày bắt đầu/kết thúc chu kỳ
và xem lịch sử theo tài khoản chủ sở hữu. Ngày được mã hóa trong PostgreSQL bằng
`CYCLE_DATA_ENCRYPTION_KEY`. Các mục còn lại của M3 được theo dõi trong
[ROADMAP.md](docs/ROADMAP.md), cùng tài liệu [API.md](docs/API.md) và
[DATABASE.md](docs/DATABASE.md) để biết phạm vi và cấu hình.

Lát cắt DATE01–DATE16 cung cấp danh sách địa điểm do cặp đôi tự lưu, lọc theo
loại hình/khu vực/ngân sách/khoảng cách, gợi ý từ đánh giá và lịch sử, lưu địa
điểm, đánh giá và lập kế hoạch hẹn hò. Tìm kiếm toàn internet và bản đồ nhúng
chưa được cấu hình; liên kết OpenStreetMap cần tọa độ do người dùng nhập.

Lát cắt FUND01–FUND12 cung cấp quỹ mục tiêu, sổ thu/chi nội bộ, chia khoản chi,
thống kê theo thời gian, biểu đồ và lịch nhắc đóng góp cần cả hai thành viên
đồng ý. Giao dịch được giữ nguyên trong lịch sử; sửa sai bằng bút toán đảo.
Quỹ không giữ hoặc chuyển tiền thật. Dữ liệu mẫu cho cặp tài khoản test có thể
được thêm bằng `npm exec --workspace backend -- tsx
src/scripts/seed-fund-demo.ts <email-a> <email-b>` từ thư mục gốc repository.

Lát cắt BUCK01–BUCK11 có danh sách mục tiêu chung, phân loại/tìm kiếm, lưu trữ
mục chưa hoàn thành, ảnh minh chứng riêng tư, thử thách 7/30 ngày, huy hiệu mốc
và thống kê tiến độ. Dữ liệu mẫu có thể được thêm bằng
`npm exec --workspace backend -- tsx src/scripts/seed-bucket-list-demo.ts
<email-a> <email-b>` từ thư mục gốc repository.

Lát cắt FUN01–FUN09 có cung hoàng đạo và gợi ý trong ngày, tương hợp giải trí,
tarot, quiz hai lượt trên cùng thiết bị, câu hỏi trò chuyện, vòng quay hoạt động
và thử thách lưu trong không gian cặp đôi. Ngày sinh của người kia chỉ dùng khi
họ đã bật chia sẻ trong Hồ sơ; câu trả lời quiz và lượt chơi không được lưu.
Thêm thử thách mẫu bằng `npm exec --workspace backend -- tsx
src/scripts/seed-fun-demo.ts <email-a> <email-b>`.

Thống kê STAT01–STAT05 đọc dữ liệu của cặp đang hoạt động qua `GET /statistics`;
không tạo bản sao hoặc tính ảnh trong album riêng tư. Trang `/statistics` mở từ
tổng quan không gian và liên kết mỗi chỉ số về module nguồn.

Module Ghi nhớ hỗ trợ wishlist qua loại `WISHLIST`; mỗi mục vẫn có quyền riêng tư
riêng. Bộ lọc theo từ khóa, người tạo và danh mục chạy sau khi API áp dụng quyền
xem của thành viên hiện tại.

## Tài liệu

- [Danh sách 194 chức năng (bản Markdown dễ đọc)](docs/Couple_Space_Danh_sach_194_chuc_nang.md)
- [Cấu trúc dự án](docs/PROJECT_STRUCTURE.md)
- [Lộ trình triển khai](docs/ROADMAP.md)
- [API](docs/API.md)
- [Database](docs/DATABASE.md)

## Triển khai tự động từ GitHub (Render)

Repository đã cấu hình sẵn [render.yaml](render.yaml) để triển khai frontend và
backend chung một domain (giúp cookie đăng nhập hoạt động ổn định trên cả di động)
và tự động cập nhật mỗi khi push lên nhánh `main`:

1. Đăng nhập [Render](https://render.com) bằng GitHub → chọn **New +** →
   **Blueprint** → chọn repository `Couple-Space`.
2. Khi được hỏi biến `CYCLE_DATA_ENCRYPTION_KEY`, tạo khóa 32-byte base64 bằng
   Node.js rồi dán vào (nhớ lưu dự phòng an toàn):

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

3. Render sẽ tự tạo PostgreSQL, build `frontend` + `backend`, chạy `prisma migrate
deploy` khi khởi động và bật tự động deploy cho các lần `git push` tiếp theo.

## Triển khai tự động từ GitHub (Render)

Repository đã cấu hình sẵn [render.yaml](render.yaml) để triển khai frontend và
backend chung một domain (giúp cookie đăng nhập hoạt động ổn định trên cả di động)
và tự động cập nhật mỗi khi push lên nhánh `main`:

1. Đăng nhập [Render](https://render.com) bằng GitHub → chọn **New +** →
   **Blueprint** → chọn repository `Couple-Space`.
2. Khi được hỏi biến `CYCLE_DATA_ENCRYPTION_KEY`, tạo khóa 32-byte base64 bằng
   Node.js rồi dán vào (nhớ lưu dự phòng an toàn):

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

3. Render sẽ tự tạo PostgreSQL, build `frontend` + `backend`, chạy `prisma migrate
   deploy` khi khởi động và bật tự động deploy cho các lần `git push` tiếp theo.
