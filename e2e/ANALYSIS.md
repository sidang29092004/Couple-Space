# Phân tích chức năng Couple Space

## Cơ sở phân tích

Đã đối chiếu `README.md`, `docs/PROJECT_STRUCTURE.md`, `docs/ROADMAP.md`, `docs/API.md`, danh mục 194 chức năng và source trong `frontend/src`, `backend/src`. Router React chỉ khai báo màn hình có thể điều hướng; route không khai báo hoặc chỉ chứa `.gitkeep` không được xem là chức năng đã triển khai.

## Chức năng đang có trong source

| Module             | Hành vi thực tế tìm thấy                                                                                                                                         | Phạm vi kiểm thử                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Trang đầu          | Route `/` hiển thị trang vào sản phẩm                                                                                                                            | Mở website, xác nhận trang và API health                                                                               |
| Tài khoản          | Đăng ký email/mật khẩu; đăng nhập; đăng xuất; cookie/session; chặn route cần đăng nhập; thay đổi mật khẩu                                                        | Thành công, sai mật khẩu, email trùng, return path, xác thực lại sau khi đổi mật khẩu                                  |
| Hồ sơ              | Sửa tên hiển thị, ngày sinh; bật/tắt chia sẻ ngày sinh                                                                                                           | Cập nhật thành công và kiểm tra quyền riêng tư phía thành viên kia                                                     |
| Không gian cặp đôi | Tạo một không gian; xem thành viên; tạo lời mời dùng một lần; xem, chấp nhận, từ chối, thu hồi lời mời; hủy liên kết có bước xác nhận                            | Thành công, trùng không gian, mời sai/ngừng hiệu lực, thành viên mời tự chấp nhận, dùng lại token, hủy và xác nhận hủy |
| Dashboard          | Thành viên; số ngày từ ngày bắt đầu yêu; kỷ niệm/tháng và ngày lễ tạo tự động; sự kiện sắp tới; ảnh yêu thích; các đường dẫn sang lịch, ghi nhớ, album           | Thành viên và ngày bên nhau; đồng thuận chia sẻ sinh nhật; hiển thị responsive mobile                                  |
| Ghi nhớ/nhật ký    | Loại sở thích, ghi chú, nhật ký; tiêu đề, danh mục, nội dung; lọc loại; tạo/sửa/xóa; PRIVATE/SHARED                                                              | CRUD, xác nhận xóa, dữ liệu thiếu, kiểm tra không lộ mục riêng tư và không cho người khác xóa                          |
| Lịch               | Lịch tháng; ngày bắt đầu yêu; sự kiện kỷ niệm/sinh nhật/ngày lễ/cá nhân/chung; mô tả, địa điểm, thời gian kết thúc, nhắc trong ứng dụng; PRIVATE/SHARED; sửa/xóa | CRUD, thành viên xem mục chia sẻ, mục riêng tư được ẩn, từ chối thời gian không hợp lệ/ngày bắt đầu tương lai          |
| Album/ảnh          | Tạo/sửa/xóa album; quyền PRIVATE/SHARED; tải JPEG/PNG/WebP đến 5 MB; chú thích/ngày chụp; yêu thích; xóa ảnh; phân quyền xem nội dung ảnh                        | Loại tệp sai, tạo album, tải ảnh thật từ fixture PNG, chú thích/yêu thích, quyền chia sẻ, xóa                          |
| Love Care          | Ghi ngày bắt đầu/kết thúc và lịch sử chu kỳ cho chủ tài khoản; mã hóa ngày lưu trong database; không có quyền chia sẻ trong lát cắt này                          | Tạo trên mobile, cập nhật ngày kết thúc, kiểm tra B không xem được, từ chối ngày sai, xóa bản ghi và mở ở desktop      |

## Chức năng có trong kế hoạch nhưng chưa triển khai thành UI/API

`docs/ROADMAP.md` đánh dấu M3 đang triển khai và M4 chưa bắt đầu. Love Care đã
triển khai lát cắt CARE01–CARE03 cho ghi ngày bắt đầu/kết thúc và lịch sử riêng
tư. Các chức năng còn lại của Love Care cùng `dates`, `fund`, `bucket-list`,
`chat`, `couple-rules`, `penalties`, `settings`, `zodiac`, `ai-assistant` và
`statistics` chưa có route/page hoạt động. Bộ test không giả lập các chức năng đó.

Các hạng mục chưa có trong M1/M2 theo `docs/ROADMAP.md` và `docs/API.md` gồm đăng nhập Google, khôi phục mật khẩu qua email, ảnh đại diện/ảnh bìa, mã QR lời mời, tải video, bình luận/tương tác ảnh, tìm kiếm/tải album và thông báo nền/email/push. Các chức năng CARE04–CARE11 như dự đoán, triệu chứng, nhắc và chia sẻ chu kỳ còn ở phần sau của M3. Những mục này được ghi nhận ngoài phạm vi test hiện tại.

## Lưu ý về môi trường

Test runner không tự chạy migration. Database local cần đồng bộ migration trước
khi kiểm tra dashboard, ghi nhớ, lịch, album và Love Care. Trạng thái hiện tại đã
được xác nhận là up to date.
