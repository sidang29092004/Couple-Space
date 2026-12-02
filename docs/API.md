# API

Base URL khi phát triển: `http://localhost:3000/api/v1`.

## Endpoint nền tảng

| Method | Path      | Mô tả                                 |
| ------ | --------- | ------------------------------------- |
| `GET`  | `/health` | Kiểm tra tiến trình API đang phản hồi |

Response mẫu của health endpoint:

```json
{
  "status": "ok",
  "service": "couple-space-api",
  "timestamp": "2026-11-30T00:00:00.000Z"
}
```

`timestamp` được tạo tại thời điểm request. Đây là endpoint kiểm tra tiến trình,
không kiểm tra kết nối PostgreSQL. Các endpoint nghiệp vụ hiện có được mô tả
theo nhóm bên dưới.

Khi frontend chạy qua Vite, các request bắt đầu bằng `/api` được proxy tới
backend tại cổng `3000`.

## Phiên đăng nhập

Các endpoint nghiệp vụ dưới đây yêu cầu đăng nhập, trừ khi ghi chú khác. Backend
đặt session JWT vào cookie `HttpOnly`, `SameSite=Lax`, `Path=/`; cookie có cờ
`Secure` trong production. Thời hạn lấy từ `JWT_EXPIRES_IN`. Session được lưu ở
database để logout có thể thu hồi phiên. Không gửi token trong JSON hoặc lưu
token ở `localStorage`.

Lỗi API dùng định dạng:

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Email hoặc mật khẩu không chính xác."
  }
}
```

## Tài khoản và hồ sơ

| Method  | Path             | Mô tả                                                                                                       |
| ------- | ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `POST`  | `/auth/register` | Tạo tài khoản email/mật khẩu và đăng nhập ngay. Trả `201` cùng `{ "user": ... }`; đặt cookie session.       |
| `POST`  | `/auth/login`    | Đăng nhập bằng email/mật khẩu. Lỗi thông tin đăng nhập không phân biệt email không tồn tại và mật khẩu sai. |
| `POST`  | `/auth/logout`   | Thu hồi session hiện tại nếu hợp lệ và xóa cookie; không cần đăng nhập để xóa cookie.                       |
| `GET`   | `/auth/me`       | Trả hồ sơ tài khoản đang đăng nhập.                                                                         |
| `PATCH` | `/auth/password` | Đổi mật khẩu khi nhập đúng mật khẩu hiện tại; các session khác bị thu hồi.                                  |
| `GET`   | `/profile/me`    | Trả hồ sơ cá nhân.                                                                                          |
| `PATCH` | `/profile/me`    | Cập nhật `displayName` và/hoặc `birthDate`; gửi `null` hoặc chuỗi rỗng để xóa ngày sinh.                    |

Body đăng ký:

```json
{
  "email": "an@example.com",
  "password": "at-least-8-characters",
  "displayName": "An",
  "birthDate": "2000-01-15"
}
```

`birthDate` là trường không bắt buộc. Mật khẩu được băm bằng bcrypt; giới hạn
đầu vào là tối thiểu 8 ký tự và tối đa 72 byte.

Body đổi mật khẩu:

```json
{
  "currentPassword": "current-password",
  "newPassword": "new-password-at-least-8-characters"
}
```

API trả `204` khi đổi thành công. Session hiện tại tiếp tục hoạt động; các
session khác của tài khoản bị thu hồi. Mật khẩu mới phải khác mật khẩu hiện tại
và tuân theo cùng giới hạn 8 ký tự/72 byte.

## Không gian cặp đôi và lời mời

| Method | Path                                        | Mô tả                                                                                 |
| ------ | ------------------------------------------- | ------------------------------------------------------------------------------------- |
| `POST` | `/couples`                                  | Tạo không gian cho tài khoản hiện tại. `name` không bắt buộc.                         |
| `GET`  | `/couples/me`                               | Trả không gian hiện tại và thành viên; trả `{ "couple": null }` nếu chưa ghép đôi.    |
| `POST` | `/couples/invitations`                      | Tạo lời mời dùng một lần, hết hạn sau 7 ngày. Token thô chỉ trả về đúng một lần.      |
| `GET`  | `/couples/invitations/:token`               | Xem tên không gian, người mời và khả năng chấp nhận. Yêu cầu đăng nhập.               |
| `POST` | `/couples/invitations/:token/accept`        | Chấp nhận lời mời và tham gia không gian trong một transaction.                       |
| `POST` | `/couples/invitations/:token/decline`       | Từ chối lời mời.                                                                      |
| `POST` | `/couples/invitations/:invitationId/revoke` | Thu hồi lời mời đang chờ của không gian hiện tại.                                     |
| `POST` | `/couples/me/unlink`                        | Kết thúc không gian, ngắt liên kết của cả hai thành viên và thu hồi lời mời đang chờ. |

Token lời mời được sinh ngẫu nhiên; database chỉ lưu SHA-256 hash. Link mời là
thông tin bí mật: chỉ chia sẻ với người được mời và không ghi vào log. Một người
dùng chỉ có thể thuộc một không gian đang hoạt động; mỗi không gian có tối đa
hai thành viên. Những điều kiện này được kiểm tra trong transaction ở backend.

Đăng ký/đăng nhập được giới hạn 20 yêu cầu mỗi địa chỉ IP trong 15 phút bằng bộ
đếm trong bộ nhớ của một tiến trình. Khi chạy nhiều instance production, cần
thay bằng kho giới hạn dùng chung.

Google login, email xác minh/khôi phục mật khẩu, upload ảnh đại diện/ảnh bìa và
mã QR mời chưa nằm trong M1; cần cấu hình dịch vụ OAuth, email hoặc lưu trữ trước
khi triển khai các phần đó.

## Không gian chung — M2

Các endpoint dưới đây yêu cầu session đăng nhập và thành viên của một không gian
cặp đôi đang hoạt động. `coupleId` và người tạo luôn được lấy từ session ở backend;
API không nhận quyền truy cập từ `userId` hoặc `coupleId` do frontend gửi lên.
Các `POST` tạo bản ghi M2 yêu cầu header `Idempotency-Key` là UUID. Gửi lại cùng
key và cùng body sẽ trả lại bản ghi đã tạo; dùng lại key với body khác trả `409`.

### Dashboard và quyền chia sẻ

| Method  | Path                            | Mô tả                                                                                                                          |
| ------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GET`   | `/dashboard`                    | Trả thông tin hai thành viên, số ngày bên nhau, kỷ niệm gần nhất, sự kiện sắp tới và ảnh yêu thích mà người dùng có quyền xem. |
| `PATCH` | `/couples/me/relationship-date` | Đặt hoặc xóa ngày bắt đầu yêu; ngày không được ở tương lai.                                                                    |
| `GET`   | `/profile/me/privacy`           | Trả trạng thái chia sẻ ngày sinh của tài khoản đang đăng nhập.                                                                 |
| `PATCH` | `/profile/me/privacy`           | Nhận `{ "birthdayShared": true }` để bật hoặc `false` để thu hồi chia sẻ ngày sinh. Mặc định là `false`.                       |

Ngày sinh chỉ xuất hiện trên dashboard chung khi chính chủ tài khoản bật chia sẻ.
Ghi nhớ, sự kiện và album có quyền riêng tư riêng cho từng mục, mặc định là
`PRIVATE`. Mục `SHARED` hiển thị cho cả hai thành viên; mục `PRIVATE` chỉ hiển thị
cho người tạo. Thành viên có thể sửa mục được chia sẻ; chỉ người tạo mới có thể
chuyển mục sang riêng tư hoặc xóa.
`generatedDates` trong dashboard gồm kỷ niệm tháng/năm kế tiếp, bốn ngày lễ phổ
biến hằng năm và sinh nhật đã được chủ tài khoản bật chia sẻ. Các ngày tự sinh
chỉ để xem; người dùng có thể thêm một sự kiện riêng để ghi chú hoặc đặt nhắc.

### Ghi nhớ và nhật ký

| Method   | Path                                       | Mô tả                                                           |
| -------- | ------------------------------------------ | --------------------------------------------------------------- |
| `GET`    | `/memories?kind=PREFERENCE\|NOTE\|JOURNAL` | Liệt kê các mục người dùng có quyền xem; `kind` không bắt buộc. |
| `POST`   | `/memories`                                | Tạo sở thích, ghi chú hoặc nhật ký.                             |
| `PATCH`  | `/memories/:memoryId`                      | Cập nhật mục người dùng có quyền xem.                           |
| `DELETE` | `/memories/:memoryId`                      | Người tạo xóa mục của mình; trả `204`.                          |

Body tạo/cập nhật nhận `kind`, `title` (tối đa 120 ký tự), `category` (40),
`content` (5.000) và `visibility`. Body tạo thiếu `visibility` sẽ thành `PRIVATE`.
Nhật ký cá nhân và nhật ký chung dùng `kind` lần lượt là `JOURNAL` kết hợp với
`PRIVATE` hoặc `SHARED`.

### Lịch

| Method   | Path                                   | Mô tả                                                                               |
| -------- | -------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET`    | `/calendar/events?from=<ISO>&to=<ISO>` | Liệt kê tối đa 200 sự kiện mà người dùng có quyền xem; có thể lọc khoảng thời gian. |
| `POST`   | `/calendar/events`                     | Thêm ngày quan trọng, sinh nhật, ngày lễ hoặc sự kiện cá nhân/chung.                |
| `PATCH`  | `/calendar/events/:eventId`            | Cập nhật sự kiện mà người dùng có quyền xem.                                        |
| `DELETE` | `/calendar/events/:eventId`            | Người tạo xóa sự kiện của mình; trả `204`.                                          |

Body nhận `kind` (`ANNIVERSARY`, `BIRTHDAY`, `HOLIDAY`, `PERSONAL`, `SHARED`),
`title`, `description`, `location`, `startsAt`, `endsAt`, `reminderMinutes` và
`visibility`. Thời gian dùng ISO 8601; giờ kết thúc phải sau giờ bắt đầu; nhắc
lịch từ 0 đến 10.080 phút. Nhắc lịch M2 được hiển thị trong dashboard khi người
dùng mở ứng dụng trong khoảng đã chọn; chưa có thông báo nền, email hay push.

### Album ảnh và nhật ký

| Method   | Path                                       | Mô tả                                                                                                      |
| -------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `GET`    | `/albums`                                  | Liệt kê album người dùng có quyền xem cùng số ảnh và ảnh bìa.                                              |
| `POST`   | `/albums`                                  | Tạo album; mặc định riêng tư.                                                                              |
| `PATCH`  | `/albums/:albumId`                         | Sửa tên, mô tả hoặc quyền chia sẻ.                                                                         |
| `DELETE` | `/albums/:albumId`                         | Người tạo xóa album và ảnh trong album; trả `204`.                                                         |
| `GET`    | `/albums/:albumId/photos`                  | Liệt kê ảnh trong album đã được cấp quyền xem.                                                             |
| `POST`   | `/albums/:albumId/photos`                  | Thêm một ảnh JPEG, PNG hoặc WebP tối đa 5 MB.                                                              |
| `GET`    | `/albums/:albumId/photos/:photoId/content` | Trả nội dung ảnh sau khi kiểm tra session, thành viên và quyền album; phản hồi không được cache công khai. |
| `PATCH`  | `/albums/:albumId/photos/:photoId`         | Cập nhật chú thích, ngày chụp hoặc trạng thái yêu thích.                                                   |
| `DELETE` | `/albums/:albumId/photos/:photoId`         | Người tải ảnh lên xóa ảnh của mình; trả `204`.                                                             |

Body tải ảnh nhận `filename`, `mimeType`, `contentBase64`, `caption` và `takenAt`.
Backend kiểm tra loại ảnh và chữ ký nội dung trước khi ghi dữ liệu. Nội dung ảnh
được lưu trong PostgreSQL ở mốc M2; giới hạn 5 MB mỗi ảnh. Ảnh riêng tư không có
URL công khai và endpoint nội dung luôn yêu cầu session.

## Love Care — M3 (CARE01–CARE03)

Các endpoint này yêu cầu session đăng nhập và chỉ trả dữ liệu do chính tài khoản
đó sở hữu. Backend lấy `ownerId` từ session; không nhận `userId` hoặc `coupleId`
để phân quyền.

| Method   | Path                             | Mô tả                                                                                                  |
| -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `GET`    | `/love-care/cycles`              | Liệt kê lịch sử chu kỳ của tài khoản đang đăng nhập.                                                   |
| `POST`   | `/love-care/cycles`              | Ghi chu kỳ với `periodStartDate` bắt buộc và `periodEndDate` tùy chọn; yêu cầu `Idempotency-Key` UUID. |
| `PATCH`  | `/love-care/cycles/:cycleId/end` | Ghi/cập nhật ngày kết thúc; nhận `{ "periodEndDate": "YYYY-MM-DD" }` hoặc `null` để xóa ngày kết thúc. |
| `DELETE` | `/love-care/cycles/:cycleId`     | Xóa bản ghi do tài khoản hiện tại sở hữu; trả `204`.                                                   |

Ngày phải là ngày lịch hợp lệ, không nằm trong tương lai; ngày kết thúc phải bằng
hoặc sau ngày bắt đầu. Bản ghi lưu ngày dưới dạng mã hóa AES-256-GCM trong
PostgreSQL. Khóa 32 byte base64 đọc từ `CYCLE_DATA_ENCRYPTION_KEY`; hash
idempotency dùng HMAC có khóa để không lưu hash dễ dò ngược từ ngày chu kỳ. Giữ
khóa trong cấu hình bí mật và sao lưu an toàn; mất khóa sẽ khiến dữ liệu mã hóa
không thể giải mã.

Phạm vi hiện tại gồm ghi ngày bắt đầu, ngày kết thúc và xem lịch sử. Các endpoint
này chưa cung cấp quyền chia sẻ hay dự đoán chu kỳ.
