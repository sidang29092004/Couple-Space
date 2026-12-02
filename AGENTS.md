# Quy tắc AI khi phát triển Couple Space

## 1. Nguyên tắc chung

- Đọc `README.md` và các tài liệu liên quan trong `docs/` trước khi sửa code.
- Làm đúng yêu cầu hiện tại; không tự ý thêm tính năng, đổi công nghệ hoặc sửa phần không liên quan.
- Ưu tiên giải pháp đơn giản, dễ đọc, dễ bảo trì; tránh tạo code trùng lặp.
- Không để lại hàm rỗng, dữ liệu giả hoặc nút giao diện không hoạt động khi yêu cầu là chức năng thật.
- Nếu yêu cầu mâu thuẫn với tài liệu hoặc có thể làm mất dữ liệu, hãy nêu rõ vấn đề trước khi thay đổi.

## 2. Công nghệ và kiến trúc

- Frontend sử dụng React và TypeScript.
- Backend sử dụng Node.js, Express và TypeScript.
- Database sử dụng PostgreSQL, truy cập qua Prisma.
- Backend tổ chức theo MVC kết hợp Service Layer:
  - Routes khai báo endpoint.
  - Controllers xử lý HTTP request và response.
  - Services chứa quy tắc nghiệp vụ.
  - Prisma dùng để truy cập database.
- Không đặt quy tắc nghiệp vụ phức tạp trong controller hoặc route.
- Giữ cách tổ chức và quy ước đặt tên hiện có của dự án.

## 3. Bảo mật và quyền riêng tư

- Không lưu mật khẩu dạng văn bản. Dùng thư viện băm mật khẩu phù hợp.
- Không đưa mật khẩu, token, khóa bí mật hoặc thông tin cá nhân vào source code, log hay Git.
- Đọc và ghi dữ liệu của Couple Space phải kiểm tra người dùng có thuộc cặp đôi tương ứng hay không.
- Không tin `userId`, `coupleId`, vai trò hoặc quyền hạn do frontend gửi lên; backend phải tự xác minh.
- Dữ liệu chu kỳ kinh nguyệt mặc định chỉ chủ tài khoản xem được.
- Chỉ chia sẻ dữ liệu chu kỳ khi chủ dữ liệu chủ động bật quyền chia sẻ; phải cho phép thu hồi quyền.
- Không đưa dữ liệu nhạy cảm vào thông báo, URL, log hoặc phản hồi API không cần thiết.
- Kiểm tra và xác thực dữ liệu ở backend, kể cả khi frontend đã kiểm tra.

## 4. Quy tắc cặp đôi và giao dịch

- Quy tắc chỉ có hiệu lực khi cả hai thành viên đồng ý cùng một phiên bản nội dung.
- Nếu nội dung quy tắc thay đổi, yêu cầu đồng ý lại từ cả hai người.
- Không tự động áp dụng hình phạt. Hình phạt hoặc kết quả xử lý phải được cả hai bên đồng thuận rõ ràng.
- Giao dịch quỹ phải kiểm tra quyền, số tiền và trạng thái trước khi ghi nhận.
- Không sửa trực tiếp giao dịch đã hoàn tất nếu việc đó làm sai lịch sử; dùng giao dịch điều chỉnh hoặc bút toán đảo phù hợp.
- Với thao tác có thể gửi lặp, thiết kế để tránh tạo dữ liệu hoặc giao dịch trùng.

## 5. Database và Prisma

- Khi thay đổi cấu trúc dữ liệu, cập nhật Prisma schema và tạo migration phù hợp.
- Không chỉnh sửa migration đã được áp dụng ở môi trường dùng chung; tạo migration mới.
- Dùng khóa ngoại, unique constraint và index khi cần để bảo vệ tính toàn vẹn dữ liệu.
- Với thao tác nhiều bước cần nhất quán, sử dụng transaction của database.
- Không xóa hoặc đổi tên bảng, cột hay dữ liệu hiện có nếu chưa đánh giá ảnh hưởng.
- Không ghi dữ liệu nhạy cảm trực tiếp vào database nếu có thể giới hạn, mã hóa hoặc bỏ lưu.

## 6. API và xử lý lỗi

- Giữ API nhất quán với tài liệu trong `docs/API.md`; nếu API thay đổi, cập nhật tài liệu đó.
- Dùng mã HTTP và cấu trúc phản hồi phù hợp với quy ước hiện tại của dự án.
- Không trả về stack trace, câu truy vấn, mật khẩu hoặc thông tin nội bộ cho người dùng.
- Xử lý các trường hợp không có quyền, dữ liệu không tồn tại, dữ liệu không hợp lệ và lỗi hệ thống.
- Không nuốt lỗi một cách im lặng.

## 7. Giao diện frontend

- Dùng TypeScript đúng kiểu; tránh `any` nếu có thể xác định kiểu cụ thể.
- Khi tạo mới hoặc chỉnh sửa giao diện, luôn triển khai đầy đủ và kiểm tra giao diện mobile cùng với desktop trong cùng phạm vi công việc; không trì hoãn phần mobile sang một yêu cầu hoặc mốc khác.
- Mỗi giao diện hoặc chức năng mới phải hoàn thiện và dùng tốt trên cả mobile lẫn desktop; không bàn giao màn hình chỉ tối ưu cho một loại thiết bị.
- Dùng bố cục responsive phù hợp với kích thước màn hình; kiểm tra các trạng thái chính như điều hướng, biểu mẫu, danh sách và thao tác quan trọng ở cả mobile và desktop.
- Giao diện phải thể hiện trạng thái đang tải, thành công, lỗi và chưa có dữ liệu khi phù hợp.
- Không coi ẩn nút trên giao diện là biện pháp phân quyền; backend vẫn phải kiểm tra quyền.
- Giữ giao diện và cách điều hướng nhất quán với phần còn lại của ứng dụng.
- Không hard-code dữ liệu giả thay cho API thật, trừ khi yêu cầu rõ là tạo bản mẫu.

## 8. Mốc thực hiện và theo dõi tiến độ

- Với công việc nhiều bước hoặc ảnh hưởng đến nhiều module, xác định mốc triển khai liên quan, phạm vi, phụ thuộc và tiêu chí hoàn thành trước khi bắt đầu.
- Bám theo các giai đoạn MVP, mở rộng và nâng cao trong `docs/Couple_Space_Danh_sach_194_chuc_nang.md`; không mặc định toàn bộ 194 chức năng đều thuộc phạm vi hiện tại.
- Chia công việc vượt qua nhiều mốc thành các phần có thể bàn giao riêng; không tự ý mở rộng phạm vi của mốc đang làm.
- Khi bắt đầu lập kế hoạch tổng thể, tạo hoặc cập nhật `docs/ROADMAP.md` với các mốc, tiêu chí hoàn thành và trạng thái. Cập nhật trạng thái khi hoàn thành hoặc khi phạm vi thay đổi; chỉ đánh dấu hoàn tất sau khi đã kiểm tra các tiêu chí tương ứng.
- Khi bàn giao công việc theo mốc, nêu rõ mốc hiện tại, phần đã hoàn tất và phần tiếp theo còn lại.

## 9. Khi hoàn thành thay đổi

- Tóm tắt file và chức năng đã thay đổi.
- Nêu rõ migration hoặc biến môi trường cần bổ sung nếu có.
- Không tự ý chạy lệnh có thể xóa dữ liệu, ghi đè file người dùng hoặc thay đổi môi trường triển khai.
- Chỉ tuyên bố đã kiểm tra hoặc chạy thành công những việc thực sự đã thực hiện.
- Nếu không chạy kiểm tra, nói rõ điều đó trong phần bàn giao.
