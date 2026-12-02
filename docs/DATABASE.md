# Cấu hình cơ sở dữ liệu

Couple Space dùng PostgreSQL và Prisma ORM. Schema hiện tại nằm tại
`backend/prisma/schema.prisma`; migration M2 bổ sung dữ liệu không gian chung và
migration M3 bổ sung nhật ký chu kỳ Love Care riêng tư.

## Thiết lập kết nối

1. Tạo database PostgreSQL rỗng tên `couple_space` trong môi trường local.
2. Tại thư mục `backend`, sao chép `.env.example` thành `.env`.
3. Thay `USER` và `PASSWORD` trong `DATABASE_URL` bằng thông tin của PostgreSQL
   local. Không commit file `.env`.
4. Chạy `npm run db:migrate --workspace backend` sau khi đã có model trong
   Prisma schema.

`prisma.config.ts` đọc `DATABASE_URL` để Prisma CLI chạy migration. Prisma Client
được sinh vào `backend/src/generated/prisma/` và thư mục này không được commit.
Backend chỉ mở kết nối khi code gọi `getPrismaClient()`.

## Model hiện tại

Các model nền tảng gồm `User`, `Session`, `Couple`, `CoupleMember` và
`Invitation`. M2 bổ sung `MemoryEntry`, `CalendarEvent`, `Album`, `Photo` và
`IdempotencyRecord` cùng ngày bắt đầu mối quan hệ và tùy chọn chia sẻ ngày sinh
theo thành viên. M3 bổ sung `LoveCareCycle` cho dữ liệu chu kỳ thuộc riêng chủ
tài khoản.

- Email được chuẩn hóa về chữ thường trước khi ghi; mật khẩu chỉ lưu dưới dạng
  bcrypt hash.
- Session có thời hạn và có thể thu hồi khi đăng xuất.
- Liên kết thành viên và chấp nhận lời mời được thực hiện trong transaction.
- Token lời mời lưu dưới dạng SHA-256 hash; token nguyên bản chỉ hiện một lần.
- Hủy liên kết kết thúc không gian và đóng tư cách thành viên của cả hai người;
  dữ liệu lịch sử không bị xóa.
- Mỗi ghi nhớ, sự kiện và album có quyền `PRIVATE` hoặc `SHARED`; mặc định riêng
  tư. Truy vấn API luôn giới hạn theo thành viên của không gian đang hoạt động.
- Ngày sinh không chia sẻ mặc định. Chủ tài khoản có thể bật hoặc thu hồi quyền;
  dashboard chỉ dùng ngày sinh khi quyền đang bật.
- Ảnh được kiểm tra định dạng và giới hạn 5 MB rồi lưu dạng `BYTEA`; nội dung chỉ
  trả qua endpoint có session và kiểm tra quyền của album.
- `IdempotencyRecord` ghi UUID khóa và SHA-256 của nội dung yêu cầu để gửi lặp
  thao tác tạo không sinh thêm bản ghi. Không lưu lại body hoặc dữ liệu ảnh trong
  bảng này; khóa tài nguyên dạng polymorphic giữ dấu vết xóa để retry không tạo
  lại mục đã bị xóa.
- `LoveCareCycle` liên kết với chủ tài khoản và lưu ngày bắt đầu/kết thúc bằng
  AES-256-GCM trong `BYTEA`. API chỉ truy vấn theo `ownerId` từ session. Hash
  idempotency cho ngày chu kỳ dùng HMAC có khóa, không dùng hash không khóa dễ
  dò từ miền ngày nhỏ.

Migration M2 nằm trong `backend/prisma/migrations/20261201080000_m2_shared_space/`;
migration M3 nằm trong
`backend/prisma/migrations/20261202140000_m3_private_cycle_records/`. Áp dụng
migration bằng `npm run db:migrate --workspace backend` với PostgreSQL local đã
cấu hình. `GET /api/v1/health` chỉ kiểm tra tiến trình API; endpoint này không
kiểm tra kết nối PostgreSQL.

`CYCLE_DATA_ENCRYPTION_KEY` là khóa base64 32 byte cho dữ liệu chu kỳ. Khóa không
được lưu trong database hoặc repository; mỗi môi trường cần giữ khóa trong cấu
hình bí mật và sao lưu an toàn cùng quy trình phục hồi database. Mất khóa sẽ làm
cho các ngày chu kỳ đã mã hóa không thể đọc được.
