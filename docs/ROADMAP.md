# Couple Space — Lộ trình triển khai

Lộ trình này chia phạm vi trong [danh sách 194 chức năng](Couple_Space_Danh_sach_194_chuc_nang.md) theo đúng ba giai đoạn sản phẩm của tài liệu gốc. Mốc M0 là nền tảng kỹ thuật; M5 là công việc hoàn thiện và phát hành. Đây không phải cam kết ngày phát hành; thời hạn chỉ được bổ sung khi đã thống nhất nguồn lực và phạm vi.

Các module có thể được chia qua nhiều mốc. M1 và M2 cùng tạo thành Giai đoạn 1 — MVP; M3 tương ứng Giai đoạn 2 — Mở rộng; M4 tương ứng Giai đoạn 3 — Nâng cao. M0 và M5 hỗ trợ kỹ thuật, bảo mật và phát hành, không thay thế các giai đoạn sản phẩm.

## Trạng thái hiện tại

| Mốc                          | Giai đoạn sản phẩm     | Trạng thái      | Ghi chú                                                                                                                                        |
| ---------------------------- | ---------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| M0 — Nền tảng kỹ thuật       | Nền tảng               | Hoàn thành      | Frontend/backend khởi động và build được; Prisma kết nối PostgreSQL local, migration cơ sở đã áp dụng; lint đã chạy thành công.                |
| M1 — Tài khoản và ghép đôi   | Giai đoạn 1 — MVP      | Hoàn thành      | Luồng tài khoản, lời mời hai thành viên, quyền truy cập và hủy liên kết đã được nghiệm thu với E2E trên dữ liệu PostgreSQL local.              |
| M2 — MVP không gian chung    | Giai đoạn 1 — MVP      | Hoàn thành      | Migration đã áp dụng; dashboard, ghi nhớ/nhật ký, lịch, album, quyền riêng tư và thao tác responsive đạt 42/42 E2E.                            |
| M3 — Mở rộng                 | Giai đoạn 2 — Mở rộng  | Đang triển khai | CARE01–CARE03 đã nghiệm thu; DATE01–DATE16, FUND01–FUND12, BUCK01–BUCK11 và FUN01–FUN09 đã có migration/API/UI, responsive đã rà; còn CARE, STAT và phần mở rộng M3. |
| M4 — Nâng cao                | Giai đoạn 3 — Nâng cao | Chưa bắt đầu    | Chat, trợ lý AI, nguyên tắc chung, hình phạt vui/thử thách, tự động hóa và báo cáo.                                                            |
| M5 — Hoàn thiện và phát hành | Công việc xuyên suốt   | Chưa bắt đầu    | Hoàn thiện bảo mật, dữ liệu, chất lượng và vận hành phát hành.                                                                                 |

## Đối chiếu 16 module với các mốc

| Module trong danh sách 194 chức năng                      | Mốc chính                                                | Phân chia chức năng                                                                                                                                                                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Tài khoản và quản lý cặp đôi                           | M1; phần quyền riêng tư ở M2; tích hợp còn thiếu ở M3/M5 | M1: ACC01, ACC02, phần đổi mật khẩu của ACC04, ACC05 cơ bản, ACC07, ACC08, liên kết của ACC09, ACC10, ACC11. M2: ACC12. M3: ảnh đại diện/ảnh bìa ACC06 và QR trong ACC09. M5: Google login ACC03 và khôi phục mật khẩu qua email trong ACC04. |
| 2. Dashboard                                              | M2, sau đó M3                                            | M2 làm dashboard cơ bản DASH01–DASH05; M3 bổ sung hoạt động gần đây, nội dung hằng ngày, gợi ý và thời tiết DASH06–DASH11.                                                                                                                    |
| 3. Hồ sơ và ghi nhớ người yêu                             | M2, sau đó M3/M4                                         | M2 làm sở thích và ghi chú cơ bản MEM01–MEM12; M3 bổ sung wishlist, tìm kiếm/phân loại MEM13–MEM14; M4 bổ sung gợi ý theo ngữ cảnh MEM15.                                                                                                     |
| 4. Lịch tình yêu và ngày đặc biệt                         | M2; tự động hóa mở rộng ở M4                             | M2 làm lịch chung, ngày quan trọng, sự kiện và nhắc lịch cơ bản CAL01–CAL12; M4 bổ sung lịch lặp, gợi ý chuẩn bị và nhắc bí mật CAL13–CAL15.                                                                                                  |
| 5. Love Care                                              | M3                                                       | CARE01–CARE11; quyền riêng tư và thu hồi chia sẻ là điều kiện bắt buộc.                                                                                                                                                                       |
| 6. Album ảnh và nhật ký                                   | M2, sau đó M3                                            | M2 làm album ảnh và nhật ký cơ bản ALB01, ALB03–ALB05, ALB09, ALB12–ALB13; M3 bổ sung video, metadata, tương tác, tìm kiếm/tải xuống, timeline và sách ảnh ALB02, ALB06–ALB08, ALB10–ALB11, ALB14–ALB16.                                      |
| 7. Địa điểm và gợi ý hẹn hò                               | M3                                                       | DATE01–DATE16.                                                                                                                                                                                                                                |
| 8. Quỹ tình yêu và tài chính chung                        | M3                                                       | FUND01–FUND12; là sổ theo dõi nội bộ, không phải ví hoặc dịch vụ giữ tiền.                                                                                                                                                                    |
| 9. Cung hoàng đạo và giải trí                             | M3                                                       | FUN01–FUN09.                                                                                                                                                                                                                                  |
| 10. Bucket list                                           | M3                                                       | BUCK01–BUCK11.                                                                                                                                                                                                                                |
| 11. Tin nhắn và tương tác                                 | M4                                                       | CHAT01–CHAT11.                                                                                                                                                                                                                                |
| 12. AI — Trợ lý tình yêu                                  | M4                                                       | AI01–AI08; chỉ dùng dữ liệu được người dùng cho phép.                                                                                                                                                                                         |
| 13. Thống kê và hành trình tình yêu                       | M3/M4                                                    | M3: thống kê cơ bản STAT01–STAT05. M4: tổng kết, báo cáo và thiệp STAT06–STAT09.                                                                                                                                                              |
| 14. Quản trị và bảo mật                                   | Xuyên M1/M2/M5                                           | M1: bảo vệ dữ liệu nền tảng SEC02 và hủy ghép đôi SEC10. M2: phân quyền và quyền chia sẻ SEC01, SEC03–SEC04. M5: quản lý/thu hồi phiên, sao lưu, xuất/xóa tài khoản, xử lý dữ liệu khi hủy ghép đôi và nhật ký SEC05–SEC09, SEC11–SEC12.      |
| 15. Couple Rules — Nguyên tắc chung                       | M4                                                       | RULE01–RULE14.                                                                                                                                                                                                                                |
| 16. Couple Penalty & Challenge — Hình phạt vui, thử thách | M4                                                       | PEN01–PEN12.                                                                                                                                                                                                                                  |

## M0 — Nền tảng kỹ thuật

**Mục tiêu:** Có môi trường phát triển ổn định để triển khai và kiểm tra các module.

**Đã có:**

- Frontend React/TypeScript và backend Express/TypeScript được tổ chức trong repository.
- Health endpoint `GET /api/v1/health`.
- PostgreSQL local `couple_space`; Prisma đã kết nối và migration M1 đã áp dụng.
- Cấu hình môi trường local và hướng dẫn dự án trong README.
- Build frontend, build backend và lint chạy thành công.

**Tiêu chí hoàn thành:** Frontend và backend khởi động theo hướng dẫn; cấu hình local không lộ bí mật; Prisma schema và migration được quản lý trong repository; build và lint nền tảng chạy thành công.

## Giai đoạn 1 — MVP

Giai đoạn sản phẩm này gồm M1 và M2, tương ứng với định hướng MVP trong danh sách chức năng: tài khoản, ghép đôi, dashboard cơ bản, hồ sơ/ghi nhớ, lịch chung, album cơ bản và quyền riêng tư.

### M1 — Tài khoản và ghép đôi

**Phạm vi:** Phần lõi Module 1; ACC01, ACC02, phần đổi mật khẩu của ACC04, ACC05 cơ bản, ACC07, ACC08, phần liên kết của ACC09, ACC10 và ACC11. Bao gồm session an toàn và bảo vệ dữ liệu nền tảng SEC02.

**Tiêu chí hoàn thành:**

- Người dùng đăng ký, đăng nhập, đăng xuất, đổi mật khẩu và cập nhật hồ sơ cơ bản được.
- Người dùng tạo không gian, tạo lời mời và có thể chấp nhận hoặc từ chối lời mời.
- Lời mời có hạn dùng, chỉ dùng một lần; backend kiểm tra giới hạn thành viên và tư cách tham gia.
- Hủy liên kết có xác nhận, kết thúc không gian và xử lý lời mời đang chờ.
- Các màn hình và luồng đã triển khai dùng được trên mobile lẫn desktop.

**Phần Module 1 xếp ở mốc sau:** ACC12 thuộc M2; ảnh ACC06 và QR của ACC09 thuộc M3; Google login ACC03 và khôi phục mật khẩu qua email thuộc M5 vì cần cấu hình OAuth/email.

### M2 — MVP không gian chung

**Phạm vi:** Các phần MVP của Modules 2, 3, 4 và 6; ACC12 cùng SEC01, SEC03 và SEC04 để kiểm soát chia sẻ/quyền truy cập. Bao gồm dashboard cơ bản DASH01–DASH05; sở thích/ghi chú MEM01–MEM12; lịch và sự kiện cơ bản CAL01–CAL12; album ảnh và nhật ký cơ bản ALB01, ALB03–ALB05, ALB09, ALB12–ALB13.

**Tiêu chí hoàn thành:**

- Hai thành viên xem và cập nhật dữ liệu chung đúng phạm vi không gian của họ.
- Hồ sơ/ghi nhớ và nhật ký thể hiện rõ nội dung riêng tư hay được chia sẻ.
- Lịch, ngày quan trọng, sự kiện và nhắc lịch có trạng thái tải, lỗi, thành công và chưa có dữ liệu khi phù hợp.
- Quyền chia sẻ và quyền album được kiểm tra ở backend.
- Các luồng MVP được hoàn thiện và rà soát trên mobile lẫn desktop; API và tài liệu được cập nhật.

**Đã triển khai trong mã nguồn, chưa đóng mốc:** dashboard cơ bản; ghi nhớ/sở
thích/nhật ký có quyền riêng tư theo từng mục; lịch tháng và sự kiện; ngày bắt
đầu yêu, đếm ngày và kỷ niệm; album, tải ảnh, chú thích và yêu thích; tùy chọn
chia sẻ ngày sinh mặc định tắt. API, Prisma schema, migration và tài liệu M2 đã
được thêm; các thao tác tạo dùng idempotency key; ảnh giới hạn JPEG/PNG/WebP 5 MB
và lưu trong PostgreSQL. Lịch tự hiển thị kỷ niệm tháng/năm, sinh nhật đã được
chia sẻ và các ngày lễ phổ biến. Nhắc lịch hiện trong dashboard khi người dùng
mở ứng dụng trong khung đã chọn.

**Nghiệm thu:** migration M2 đã được áp dụng trên PostgreSQL local. Bộ E2E đạt
42/42, bao gồm hai tài khoản, quyền riêng tư/chia sẻ, các thao tác chính trên
mobile 390 px và desktop 1440 px, cùng trạng thái dữ liệu rỗng/thành công/lỗi.
Build frontend/backend và lint đều đạt. Giai đoạn 1 đã hoàn thành.

## Giai đoạn 2 — Mở rộng

### M3 — Tính năng mở rộng

**Phạm vi:** Modules 5, 7, 8, 9, 10; thống kê cơ bản STAT01–STAT05 của Module 13; các phần mở rộng đã liệt kê cho Modules 1, 2, 3 và 6 trong bảng đối chiếu.

**Lát cắt đã hoàn thành — CARE01–CARE03:** ghi ngày bắt đầu, ngày kết thúc và
xem lịch sử chu kỳ. Mỗi bản ghi thuộc chủ tài khoản, ngày được mã hóa trong
PostgreSQL và API lấy quyền sở hữu từ session. Giao diện desktop/mobile đã được
kiểm tra; E2E xác nhận ngày hợp lệ, từ chối ngày sai, quyền xem giữa hai tài
khoản, cập nhật và xóa bản ghi. M3 vẫn đang triển khai các phần còn lại.

**Thứ tự triển khai tiếp theo:** hoàn thiện các CARE còn lại và Thống kê cơ bản
(STAT01–STAT05); sau đó xử lý các phần mở rộng M3 của hồ sơ, dashboard, ghi nhớ
và album đã nêu trong bảng đối chiếu. Mỗi lát cắt gồm schema/migration khi cần,
API, giao diện responsive, kiểm tra quyền và cập nhật tài liệu. Không triển khai
M4 trong mốc này.

**Lát cắt đã kiểm tra responsive — DATE01–DATE16, FUND01–FUND12, BUCK01–BUCK11:**
đã có schema/migration, API và giao diện desktop/mobile; ảnh chụp 1440 px và 390 px
xác nhận không tràn trang. DATE dùng địa điểm cặp đôi tự lưu, lọc, đánh giá và lập
kế hoạch; chưa cấu hình nhà cung cấp tìm kiếm/bản đồ bên ngoài. FUND là sổ nội bộ,
giao dịch bất biến được điều chỉnh bằng bút toán đảo, phần chia chi phí rõ theo
thành viên và lịch nhắc chỉ bật sau đồng thuận hai bên. Bucket List lưu minh chứng
riêng tư, cấp huy hiệu một lần và tính thử thách 7/30 ngày. Dữ liệu mẫu cho cặp test
đã được nạp; kiểm tra service xác nhận số dư, trạng thái lịch nhắc, mục hoàn thành,
ảnh và huy hiệu. Build frontend/backend và lint đã qua.

**Lát cắt FUN01–FUN09 đã triển khai và kiểm tra:** hồ sơ cung hoàng đạo lấy ngày
sinh của người kia chỉ khi họ bật chia sẻ; quiz, tarot, câu hỏi và vòng quay chạy
trên trang, không lưu lượt chơi. Thử thách vui được giới hạn theo cặp, có tạo, hoàn
thành, khôi phục/lưu trữ và dữ liệu mẫu. Migration đã áp dụng; smoke UI xác nhận
profile/consent, ba thử thách mẫu, rút bài, câu hỏi, vòng quay và quiz hai lượt. Ảnh
desktop/mobile 1440/390 px không tràn trang; thanh điều hướng và biểu mẫu phù hợp.

**Tiêu chí hoàn thành:**

- Dữ liệu Love Care mặc định riêng tư; chỉ chia sẻ theo lựa chọn chủ động và có thể thu hồi. Dự đoán chỉ mang tính tham khảo, không thay thế tư vấn y tế.
- Gợi ý địa điểm dùng khu vực người dùng chọn và xử lý rõ khi dịch vụ bản đồ/thời tiết chưa được cấu hình.
- Quỹ chung ghi nhận thu/chi nội bộ có lịch sử; không xử lý hoặc giữ tiền thật.
- Bucket list, giải trí và thống kê lấy dữ liệu thật từ API.
- Các tính năng ảnh/video và tích hợp ngoài có giới hạn dung lượng, quyền truy cập và cấu hình phù hợp.
- Giao diện các module đáp ứng mobile và desktop.

## Giai đoạn 3 — Nâng cao

### M4 — Tính năng nâng cao

**Phạm vi:** Modules 11, 12, 15 và 16; báo cáo STAT06–STAT09 của Module 13; tự động hóa đã có mã chức năng trong danh sách như lịch lặp/nhắc riêng CAL13–CAL15, thư hẹn giờ CHAT07 và nhắc nguyên tắc RULE09.

**Tiêu chí hoàn thành:**

- Chat và nội dung riêng tư kiểm tra quyền truy cập, trạng thái xóa và xử lý lỗi.
- Dữ liệu gửi tới AI giới hạn ở nội dung cần thiết và được người dùng cho phép; kết quả được trình bày như gợi ý.
- Nguyên tắc chỉ có hiệu lực khi cả hai đồng ý cùng phiên bản; thay đổi cần được xác nhận lại.
- Hình phạt/thử thách chỉ được ghi nhận hoặc áp dụng theo đồng thuận cụ thể; có thể từ chối, thay thế hoặc bỏ qua.
- Báo cáo chỉ tổng hợp dữ liệu mà người dùng có quyền xem và đã chọn sử dụng.
- Các luồng nâng cao dùng được trên mobile và desktop.

## M5 — Hoàn thiện và phát hành

**Phạm vi:** Hoàn thiện Module 14 còn lại — SEC05–SEC09 và SEC11–SEC12 — cùng các yêu cầu chất lượng, bảo mật, dữ liệu và vận hành trước phát hành. Các biện pháp bảo vệ nền tảng SEC02, kiểm soát quyền SEC01/SEC03/SEC04 và hủy ghép đôi SEC10 được triển khai sớm tại M1/M2.

**Tiêu chí hoàn thành:**

- Quản lý phiên/đăng xuất thiết bị khác, sao lưu, xuất dữ liệu, xóa tài khoản và nhật ký hoạt động có quy trình rõ ràng.
- Quy định dữ liệu được giữ, xuất hoặc xóa khi hủy ghép đôi được thực hiện nhất quán với giao diện và API.
- Các luồng đã triển khai được rà soát trên mobile và desktop; phân quyền, xác thực input, xử lý lỗi và bảo vệ dữ liệu được rà soát xuyên frontend/backend.
- Migration, cấu hình môi trường, sao lưu và hướng dẫn triển khai được cập nhật.
- Các kiểm tra chất lượng đã định cho sản phẩm chạy thành công; lỗi còn lại được ghi nhận và phân loại.
- README phản ánh đúng chức năng và cách vận hành của phiên bản chuẩn bị phát hành.

## Quy tắc cập nhật lộ trình

- Trước công việc nhiều bước, nêu mốc liên quan, phạm vi, phụ thuộc và tiêu chí nghiệm thu.
- Phân chia module theo bảng đối chiếu; không mặc định 194 chức năng đều nằm trong MVP.
- Khi hoàn thành một phần, cập nhật trạng thái và phần còn lại; chỉ đánh dấu hoàn tất sau khi tiêu chí tương ứng đã được kiểm tra.
- Thay đổi phạm vi hoặc thứ tự ưu tiên phải được phản ánh trong roadmap và đồng bộ với danh sách chức năng.
- Không tự gán ngày hoàn thành nếu chưa có kế hoạch thời gian được thống nhất.
