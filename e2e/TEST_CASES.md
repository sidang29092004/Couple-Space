# Test Case — Couple Space

Các case dưới đây dựa trên routes, forms và endpoint đang có trong source. Kết quả chạy thực tế được ghi ở [TEST_REPORT.md](reports/TEST_REPORT.md).

## Tài khoản và hồ sơ

| ID             | Tiền điều kiện                                   | Các bước                                                                | Kết quả mong đợi                                                               |
| -------------- | ------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| TC-AUTH-001    | Chrome mở trang đăng ký; email mới               | Điền tên, ngày sinh, email, mật khẩu hợp lệ; gửi form                   | Tạo tài khoản, mở dashboard trong trạng thái chưa có không gian                |
| TC-AUTH-002    | Đã đăng xuất                                     | Đăng nhập bằng email mới và mật khẩu sai                                | Không tạo session; hiện thông báo thông tin đăng nhập sai                      |
| TC-AUTH-003    | Email của TC-AUTH-001 đã tồn tại                 | Gửi form đăng ký lại cùng email                                         | Backend từ chối đăng ký trùng; hiện lỗi, không đăng nhập tài khoản trùng       |
| TC-AUTH-004    | Đang đăng xuất                                   | Mở trực tiếp `/calendar`                                                | Chuyển về `/login`, giữ `returnTo` để quay lại đường dẫn ban đầu               |
| TC-AUTH-005    | Có tài khoản hợp lệ và returnTo từ TC-AUTH-004   | Đăng nhập đúng mật khẩu                                                 | Mở lại `/calendar` và hiển thị trang lịch                                      |
| TC-AUTH-006    | Chrome thứ hai                                   | Đăng ký thành viên B bằng email riêng                                   | Tạo tài khoản B và mở dashboard chưa ghép đôi                                  |
| TC-PROFILE-001 | A và B đã ghép đôi                               | Sửa tên hiển thị/ngày sinh rồi lưu                                      | Giao diện báo lưu thành công và dữ liệu hồ sơ được cập nhật                    |
| TC-PROFILE-002 | Hồ sơ A có ngày sinh; hai thành viên đã ghép đôi | Kiểm tra mặc định; bật chia sẻ; đọc dashboard B; tắt lại và đọc lần nữa | Mặc định không chia sẻ; bật thì B thấy sinh nhật; thu hồi thì B không còn thấy |
| TC-PROFILE-003 | A đang đăng nhập                                 | Đổi mật khẩu với mật khẩu hiện tại sai                                  | Backend từ chối và giao diện nêu lỗi đúng                                      |
| TC-PROFILE-004 | A đang đăng nhập với mật khẩu cũ                 | Đổi mật khẩu hợp lệ; đăng xuất; thử mật khẩu cũ rồi mật khẩu mới        | Mật khẩu cũ bị từ chối; mật khẩu mới đăng nhập được                            |

## Không gian cặp đôi và lời mời

| ID            | Tiền điều kiện                                 | Các bước                                          | Kết quả mong đợi                                                             |
| ------------- | ---------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| TC-COUPLE-001 | A chưa có không gian                           | Tạo không gian từ dashboard                       | Không gian được tạo, hiển thị tên và trạng thái chờ thành viên               |
| TC-COUPLE-002 | A đã có không gian                             | Gửi request tạo không gian thứ hai                | API trả 409, không tạo không gian thứ hai                                    |
| TC-COUPLE-003 | Không gian có dưới hai thành viên              | Tạo lời mời                                       | UI hiện URL bí mật dùng một lần và thông báo chỉ hiển thị một lần            |
| TC-COUPLE-004 | Đang có lời mời chờ                            | Thu hồi lời mời rồi mở lại URL cũ                 | Token cũ bị từ chối, không thể tham gia                                      |
| TC-COUPLE-005 | A là người tạo lời mời                         | Mở URL mời trong session A                        | Không có nút chấp nhận; người mời không thể tự tham gia qua lời mời của mình |
| TC-COUPLE-007 | B đã đăng ký; lời mời còn hiệu lực             | B mở lời mời và chọn từ chối                      | B không tham gia không gian; dashboard B vẫn ở trạng thái chưa ghép đôi      |
| TC-COUPLE-008 | A tạo lời mời mới sau khi lời trước bị từ chối | B mở lời mời mới và chấp nhận                     | A/B cùng xuất hiện trong không gian với trạng thái đã ghép đôi               |
| TC-COUPLE-009 | Lời mời đã được chấp nhận                      | Mở lại token trong session B                      | Không hiển thị nút chấp nhận; token dùng lại bị chặn                         |
| TC-COUPLE-010 | Hai thành viên đã ghép đôi                     | Mở hộp thoại hủy liên kết rồi chọn giữ không gian | Hộp thoại đóng; không gian còn hoạt động                                     |
| TC-COUPLE-011 | Cặp tài khoản thử nghiệm mới tạo               | Xác nhận hủy liên kết                             | Không gian kết thúc cho cả A và B; cả hai trở lại trạng thái chưa ghép đôi   |

## Dashboard và giao diện mobile

| ID          | Tiền điều kiện                                | Các bước                                    | Kết quả mong đợi                                                           |
| ----------- | --------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------- |
| TC-DASH-001 | A và B đã ghép đôi, chưa đặt ngày bắt đầu yêu | Mở dashboard UI và đọc dashboard API bằng B | Hiện tên không gian, hai thành viên và trạng thái chưa có số ngày bên nhau |
| TC-RESP-001 | Đang có session                               | Đặt viewport 390×844 rồi mở dashboard       | Thanh điều hướng mobile hiện và trang không tràn ngang                     |

## Ghi nhớ và nhật ký

| ID         | Tiền điều kiện             | Các bước                                          | Kết quả mong đợi                                               |
| ---------- | -------------------------- | ------------------------------------------------- | -------------------------------------------------------------- |
| TC-MEM-001 | Hai thành viên đã ghép đôi | Tạo ghi nhớ sở thích ở chế độ PRIVATE             | UI xác nhận lưu; nội dung hiện với chủ sở hữu                  |
| TC-MEM-002 | Có ghi nhớ riêng tư của A  | Đọc API/UI bằng B                                 | ID và tiêu đề riêng tư không xuất hiện với B                   |
| TC-MEM-003 | Hai thành viên đã ghép đôi | A tạo ghi chú NOTE ở chế độ SHARED                | Ghi chú hiện cho A và B                                        |
| TC-MEM-004 | Có ghi chú chung do A tạo  | B gửi DELETE cho ID đó; A đọc lại danh sách       | B bị từ chối 403/404; mục của A vẫn tồn tại                    |
| TC-MEM-005 | Hai thành viên đã ghép đôi | Gửi dữ liệu tạo ghi nhớ thiếu tiêu đề và nội dung | API trả 400; không tạo bản ghi                                 |
| TC-MEM-006 | A sở hữu ghi nhớ riêng tư  | Sửa nội dung qua form rồi xác nhận xóa            | Nội dung được cập nhật; mục bị xóa khỏi danh sách sau xác nhận |

## Lịch

| ID         | Tiền điều kiện             | Các bước                                                         | Kết quả mong đợi                                                      |
| ---------- | -------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| TC-CAL-001 | Hai thành viên đã ghép đôi | Lưu ngày bắt đầu yêu hợp lệ; mở dashboard                        | Giao diện xác nhận; dashboard hiển thị số ngày bên nhau               |
| TC-CAL-002 | Hai thành viên đã ghép đôi | A tạo sự kiện PERSONAL/PRIVATE; so sánh danh sách API A và B     | A thấy sự kiện; B không nhận sự kiện riêng tư                         |
| TC-CAL-003 | Hai thành viên đã ghép đôi | Tạo SHARED event kèm địa điểm/ghi chú/nhắc; sửa rồi xác nhận xóa | B thấy nội dung chia sẻ; thay đổi đồng bộ; sự kiện bị xóa khỏi lịch B |
| TC-CAL-004 | Hai thành viên đã ghép đôi | Gửi event có thời điểm kết thúc bằng thời điểm bắt đầu           | API trả 400 vì thời điểm kết thúc phải sau thời điểm bắt đầu          |
| TC-CAL-005 | Đã lưu ngày bắt đầu hợp lệ | PATCH ngày bắt đầu thành ngày tương lai                          | API trả 400; ngày hợp lệ đã lưu trước đó được giữ nguyên              |
| TC-CAL-006 | A sở hữu sự kiện riêng tư  | Xóa sự kiện bằng endpoint                                        | API trả 204                                                           |

## Album ảnh

| ID         | Tiền điều kiện                          | Các bước                                            | Kết quả mong đợi                                         |
| ---------- | --------------------------------------- | --------------------------------------------------- | -------------------------------------------------------- |
| TC-ALB-001 | Hai thành viên đã ghép đôi              | A tạo album PRIVATE                                 | A thấy album; API của B không trả album đó               |
| TC-ALB-002 | Album A đang mở                         | Tải tệp `.txt` rồi gửi form                         | UI từ chối vì chỉ hỗ trợ JPEG, PNG, WebP; không tạo ảnh  |
| TC-ALB-003 | Có fixture PNG hợp lệ và album riêng tư | Tải ảnh kèm chú thích/ngày chụp; đánh dấu yêu thích | Ảnh và chú thích được lưu; trạng thái yêu thích được lưu |
| TC-ALB-004 | Album có ảnh                            | A đổi album sang SHARED; B mở album                 | Album và ảnh hiển thị cho B                              |
| TC-ALB-005 | Ảnh được A tải lên                      | A xác nhận xóa ảnh                                  | UI xác nhận; ảnh biến mất khỏi album                     |
| TC-ALB-006 | Album do A tạo                          | A xác nhận xóa album                                | Album và nội dung bị xóa; không còn trong danh sách      |

## Love Care — ghi lịch sử chu kỳ riêng tư

| ID          | Tiền điều kiện                   | Các bước                                                                                                                               | Kết quả mong đợi                                                                                                                                       |
| ----------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| TC-CARE-001 | Hai tài khoản A và B đã ghép đôi | Trên mobile, A ghi ngày bắt đầu, thêm ngày kết thúc, gửi ngày không hợp lệ rồi xóa bản ghi; B thử xem/cập nhật/xóa; mở trang ở desktop | A xem được lịch sử; B không thấy hoặc sửa/xóa được dữ liệu; ngày tương lai/kết thúc trước bắt đầu bị từ chối; bản ghi đã xóa không còn trong danh sách |
