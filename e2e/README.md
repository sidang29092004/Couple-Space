# Selenium E2E

Bộ kiểm thử TypeScript dùng Selenium WebDriver và Chrome, được chia theo module giao diện đã có: auth, couple, dashboard, profile, memories, calendar và albums. Test điều khiển website thật; các trường hợp kiểm tra quyền và dữ liệu không hợp lệ gọi API cùng origin từ phiên Chrome đang đăng nhập.

## Chạy

Khởi động backend và frontend theo hướng dẫn trong README gốc, sau đó chạy tại thư mục gốc:

```powershell
npm.cmd run test:e2e
```

Mặc định Chrome mở ở chế độ hiển thị tại `http://localhost:5173`. Có thể đổi URL hoặc chạy ẩn:

```powershell
$env:APP_URL = 'http://localhost:5173'
$env:HEADLESS = 'true'
npm.cmd run test:e2e
```

Nếu ChromeDriver chưa có trong Selenium Manager cache, môi trường cần cho phép Selenium Manager tải driver tương thích với Chrome.

## Dữ liệu và báo cáo

- Mỗi lượt chạy tạo hai email duy nhất, một không gian cặp đôi và các bản ghi thử nghiệm.
- Test xóa các bản ghi ảnh, album, ghi nhớ riêng tư và sự kiện lịch do chính lượt chạy tạo. Lượt cuối kiểm thử hủy ghép đôi; hai tài khoản vẫn tồn tại vì ứng dụng chưa có chức năng xóa tài khoản.
- Không dùng tài khoản hoặc dữ liệu hiện hữu của người dùng.
- Kết quả mới nhất: `e2e/reports/TEST_REPORT.md` và `e2e/reports/TEST_REPORT.json`.
- Hồ sơ theo lượt chạy, fixture ảnh và screenshot lỗi: `e2e/reports/<run-id>/`.
- Lệnh trả mã thoát khác 0 nếu có test FAIL.

Các migration M2 phải được áp dụng trước khi chạy nhóm dashboard, ghi nhớ, lịch và album. Bộ test không tự chạy migration hay thay đổi schema/database.
