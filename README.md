# Thánh Vực Tử Nguyệt — v1.1

Kho nhân vật AI · Góc chia sẻ Theme miễn phí · Hồi âm / Feedback.

## Đưa website lên GitHub Pages

1. Mở repository > Settings > Pages.
2. Trong Build and deployment, chọn Source: Deploy from a branch.
3. Branch: main, folder: / (root), rồi Save.
4. Xem trạng thái tại Settings > Pages. URL dự kiến: https://nk5jj8gtjk-hash.github.io/thanhvutunguyet/

## Chế độ thử nghiệm (mặc định)

- Không cần backend: đọc kho Char từ content.json, lọc/tìm kiếm, xem cốt truyện và link role.
- Yêu cầu theme miễn phí: tạo nội dung để sao chép gửi riêng. Feedback cũng vậy. Không giả báo đã gửi.
- Quản trị thử: chỉnh Char và giao diện trong localStorage, chỉ trình duyệt hiện tại thấy thay đổi. Xuất dữ liệu JSON bằng nút Xuất dữ liệu Char; có thể đưa nội dung đã xuất vào content.json để đăng công khai.
- Không có mật khẩu giả hay cơ chế đăng nhập trong chế độ thử.
- Chưa có Char hoặc feedback thật; không tạo đánh giá giả.

## Bật dữ liệu trực tuyến

1. Tạo project Supabase riêng; chạy setup.sql trong SQL Editor của project mới.
2. Trong Authentication > Users, tạo tài khoản email/mật khẩu cho chủ website. Tắt public signups nếu không cần.
3. Sao chép UUID của tài khoản quản trị (không phải mật khẩu), thay vào câu INSERT được chú thích ở cuối setup.sql và chạy riêng.
4. Trong project settings / API Keys, lấy Project URL và publishable key (hoặc legacy anon key). Điền hai giá trị vào config.js, không dùng service_role hoặc secret key.
5. Commit config.js, chờ GitHub Pages cập nhật, rồi đăng nhập qua mục Quản trị. Phiên đăng nhập chỉ lưu trong bộ nhớ; tải lại trang cần đăng nhập lại.
6. Kiểm thử bằng tài khoản admin, khách ẩn danh và một tài khoản không phải admin: đăng Char, gửi yêu cầu theme, gửi feedback, duyệt/ẩn feedback, kiểm tra khách không thể đọc yêu cầu theme, sửa dữ liệu hoặc tự duyệt feedback. Không bật công khai nhận yêu cầu theme trước khi kiểm tra phân quyền.

RLS và phân quyền cột được khai báo trong setup.sql: nội dung Char và feedback đã duyệt công khai; liên hệ và yêu cầu theme chỉ admin đọc; khách chỉ được tạo yêu cầu theme và feedback chưa duyệt. Không ghi dữ liệu khách vào GitHub. Các biểu mẫu hiện hỗ trợ URL ảnh HTTPS, chưa tích hợp upload ảnh. Để vận hành công khai cần bổ sung chống spam / giới hạn tần suất gửi (ví dụ Edge Function xác thực CAPTCHA), chính sách riêng tư, quy trình sao lưu và xóa dữ liệu. Website phi thương mại, không có bảng giá hoặc thanh toán.

## Cấu trúc

- index.html — cấu trúc trang và biểu mẫu
- styles.css — thiết kế responsive, bảng màu tím đen
- app.js — điều hướng, dữ liệu, biểu mẫu và quản trị
- content.json — nội dung mặc định công khai
- config.js — cấu hình Supabase công khai (không chứa bí mật)
- setup.sql — schema và chính sách truy cập
- README.md — hướng dẫn triển khai

Các thay đổi tiếp theo nên giữ URL và dữ liệu cũ; sao lưu cơ sở dữ liệu trước migration.
