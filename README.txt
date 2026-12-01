GTRAFFIC V7 — FULL UI/UX REDESIGN (BẢN THỬ NGHIỆM LOCAL)

1. CHẠY WEB
Giải nén ZIP sang thư mục riêng. Mở CMD tại Gtraffic-V7, chạy:
    python server.py
Mở http://127.0.0.1:8080/ và http://127.0.0.1:8080/admin-dashboard.html
Python 3.10+; không cần pip, Node, framework hoặc kết nối Internet để chạy web.
Tài khoản mẫu (database mới):
    Admin: admin / DemoAdmin123!
    Member: uservip / DemoMember123!
Đổi mật khẩu trong Hồ sơ ngay khi cần. Nếu đã có file data-v7.json thì mật khẩu hiện tại trong file đó được giữ lại. Có thể đặt biến môi trường GT_ADMIN_PASSWORD trước lần chạy đầu tiên để chọn mật khẩu Admin khác.

2. TÍNH NĂNG
- Nền sáng, sidebar trên PC, menu cố định dưới cùng trên điện thoại, nút quay lại, SVG icon nét, các trang dùng chung style.css. Có hỗ trợ giảm chuyển động.
- Trang chủ có ví, thống kê, thẻ nhiệm vụ mẫu, hạn mức 2 lượt/24h và đồng hồ đếm ngược dựa trên thời gian server. IP là IP kết nối local (thường 127.0.0.1), không phải địa chỉ Internet đã xác minh.
- Trung tâm thông báo: Admin đăng/xóa, member đánh dấu đọc (lưu theo tài khoản trên trình duyệt).
- Lịch sử: tìm kiếm, lọc trạng thái, phân trang 10 dòng, lưu bộ lọc và trang. Admin lưu tab đang xem. Biểu đồ lưu lựa chọn 7/30 ngày; BXH lưu thời gian.
- Biểu đồ thu nhập theo nhật ký ví (thưởng nhiệm vụ, top, cộng tiền thủ công; không tính hoàn tiền).
- Hồ sơ/đổi mật khẩu, Admin tạo/khóa/kích hoạt/đặt lại mật khẩu. Không hiển thị mật khẩu member.
- BXH riêng: hôm nay/hôm qua/7 ngày, Top 3, thứ hạng cá nhân. Thưởng Top riêng và lịch sử. Admin chỉ ghi thưởng mẫu hôm qua thủ công, chống ghi lại cùng hạng hoặc cùng thành viên trong ngày.
- Rate 350đ mặc định; 300/500/800 lượt đã duyệt/ngày trong 3 ngày liên tiếp (UTC+7) -> 400/500/600đ. Giữ mốc nếu lịch sử và điều kiện còn phù hợp. Mức mới áp dụng khi tạo nhiệm vụ mới. Chỉnh được trong Admin.
- Rút tiền mẫu: giữ số dư, Admin xác nhận hoặc từ chối hoàn lại. Nhật ký cộng/trừ số dư.
- Bảo trì: trang riêng, Admin bật/tắt và sửa thông báo, chặn tạo nhiệm vụ mới. Hướng dẫn/điều khoản riêng.
- Trạng thái server dựa trên API state thật; tự kiểm tra khi trang hiện mỗi 10 giây, có nút Làm mới. Admin và biểu mẫu rút tiền dùng làm mới thủ công để tránh mất nội dung đang nhập.

3. DỮ LIỆU VÀ GIỚI HẠN
Đây là bản viết lại từ source đã cung cấp, giữ đường dẫn chính và các quy tắc UI. Không phải bản chạy thật có doanh thu. Tạo nhiệm vụ mẫu nội bộ, không có API TrafficSo1/Gtraffic, không tạo lượt traffic, không cấp key game thật, không chuyển khoản thật. Không nhập thông tin tài khoản ngân hàng thật. Không đổi IP để né hạn mức.
Backend Python chỉ lắng nghe localhost. Có phân quyền server, mật khẩu PBKDF2 có salt, cookie HttpOnly, ghi file JSON nguyên tử và khóa khi giao dịch. Chưa được kiểm toán bảo mật hoặc kiểm thử tải; không deploy công khai, không dùng tiền thật. Vercel không được hỗ trợ trong bản này vì backend Python local là bắt buộc.
API token cũ và database.json chứa dữ liệu riêng không được đưa vào ZIP. Hãy thu hồi token từng bị lộ. V7 tạo data-v7.json riêng; KHÔNG ghi đè hoặc tự chuyển dữ liệu từ database.json cũ. Hãy sao lưu database cũ; cần quy trình di trú riêng nếu muốn chuyển số dư/tài khoản/lịch sử. Không sao chép database cũ lên web công khai.

4. KIỂM THỬ
    python test_v7.py
Script tạo server/database mẫu trong thư mục tạm (cổng mặc định 8097), không sửa dữ liệu đang sử dụng. Đã kiểm tra cú pháp Python, JavaScript và test API/rate: xác thực/phân quyền, hạn mức 2 lượt, không duyệt hai lần, rút/hoàn tiền, thông báo, đổi mật khẩu, bảo trì, nhật ký ví, cả ba mốc rate và ngày không liên tiếp. Môi trường Chromium chặn truy cập localhost (ERR_BLOCKED_BY_ADMINISTRATOR), chưa kiểm thử giao diện end-to-end hoặc xác nhận hiển thị thực tế trên điện thoại/Windows.
