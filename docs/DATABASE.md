# Cấu hình cơ sở dữ liệu

Couple Space dùng PostgreSQL và Prisma ORM. Schema hiện tại nằm tại
`backend/prisma/schema.prisma`; migration M2 bổ sung dữ liệu không gian chung và
migration M3 bổ sung nhật ký chu kỳ Love Care riêng tư, dữ liệu hẹn hò và sổ quỹ.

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
`Invitation`. M2 bổ sung `MemoryEntry` (gồm wishlist qua `MemoryKind.WISHLIST`),
`CalendarEvent`, `Album`, `Photo` và
`IdempotencyRecord` cùng ngày bắt đầu mối quan hệ và tùy chọn chia sẻ ngày sinh
theo thành viên. M3 bổ sung `LoveCareCycle` cho dữ liệu chu kỳ thuộc riêng chủ
tài khoản, cùng `DatePlace`, `DatePlaceSave`, `DatePlaceReview` và `DatePlan` cho
địa điểm và kế hoạch hẹn trong không gian cặp đôi. Quỹ nội bộ dùng `LoveFund`,
`FundTransaction`, `FundTransactionReversal`, `FundReminderSchedule` và
`FundReminderAgreement`. Bucket List dùng `BucketList`, `BucketItem`,
`BucketEvidence`, `BucketChallenge` và `BucketBadgeAward`.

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
- `DatePlace`, `DatePlaceReview` và `DatePlan` được giới hạn theo cặp đang hoạt
  động ở backend. Mỗi thành viên tự quản lý lượt lưu và tối đa một đánh giá cho
  mỗi địa điểm; người tạo địa điểm có thể lưu trữ địa điểm mà không xóa lịch sử.
  Giá VND lưu bằng số nguyên; tọa độ dùng `DECIMAL(9,6)`. Kế hoạch đã hoàn thành
  không thể bị xóa qua API.
- `LoveFund` và các bảng giao dịch được truy vấn theo cặp đang hoạt động lấy từ
  session. Database kiểm tra mục tiêu/giao dịch dương, khoản chi có hai phần
  chia hợp lệ và tổng chia đúng bằng khoản chi.
- `FundTransaction` là sổ ghi bất biến qua API. Sửa sai bằng một
  `FundTransactionReversal` duy nhất cho giao dịch gốc; cả bút toán ban đầu và
  bút toán đảo vẫn xuất hiện trong lịch sử, được tính vào thống kê theo ngày ghi
  nhận tương ứng.
- `FundReminderSchedule` lưu từng phiên bản lịch; `FundReminderAgreement` gắn
  đồng ý với phiên bản cụ thể. Lịch chỉ bật khi cả hai thành viên hiện tại đã
  xác nhận cùng phiên bản. Nhắc hiện chỉ hiển thị khi mở trang quỹ.
- `BucketList` giới hạn một danh sách trên mỗi cặp. Mục tiêu lưu trạng thái,
  người hoàn thành và thời điểm hoàn thành; xóa trên giao diện chỉ lưu trữ mục
  chưa hoàn tất. Huy hiệu mốc được tạo một lần khi số mục hoàn thành đạt ngưỡng.
- `BucketEvidence` chứa JPEG, PNG hoặc WebP tối đa 5 MB. API chỉ trả metadata ở
  danh sách; endpoint nội dung kiểm tra cặp đang hoạt động và không cache công
  khai. `BucketChallenge` chỉ nhận thời lượng 7 hoặc 30 ngày; tiến độ tính từ
  mục tiêu đã hoàn thành trong khoảng ngày đó.

Migration M2 nằm trong `backend/prisma/migrations/20261201080000_m2_shared_space/`;
migration M3 cho chu kỳ nằm trong
`backend/prisma/migrations/20261202140000_m3_private_cycle_records/`; phần địa
điểm và kế hoạch M3 nằm trong
`backend/prisma/migrations/20261203030805_m3_date_planning/`; phần quỹ chung nằm
trong `backend/prisma/migrations/20261203033706_m3_shared_fund/`; Bucket List nằm
trong `backend/prisma/migrations/20261203040235_m3_bucket_list/`. Áp dụng migration
bằng `npm run db:migrate --workspace backend` với PostgreSQL local đã cấu hình.
`GET /api/v1/health` chỉ kiểm tra tiến trình API; endpoint này không kiểm tra
kết nối PostgreSQL.

`CYCLE_DATA_ENCRYPTION_KEY` là khóa base64 32 byte cho dữ liệu chu kỳ. Khóa không
được lưu trong database hoặc repository; mỗi môi trường cần giữ khóa trong cấu
hình bí mật và sao lưu an toàn cùng quy trình phục hồi database. Mất khóa sẽ làm
cho các ngày chu kỳ đã mã hóa không thể đọc được.

- `FunChallenge` lưu thử thách giải trí do thành viên trong cặp tạo; trạng thái hoàn
  thành ghi người và thời điểm. Ràng buộc database giữ trạng thái hoàn thành nhất
  quán. Quiz, câu trả lời, lá tarot và lượt quay không được lưu.
- `/fun/profile` lấy ngày sinh của thành viên hiện tại và chỉ đọc ngày sinh người kia
  khi `CoupleMember.shareBirthDate` đang bật; API không trả ngày sinh riêng tư cho
  thành viên còn lại.
- Migration thử thách giải trí nằm trong
  `backend/prisma/migrations/20261203041700_m3_fun_module/`.
