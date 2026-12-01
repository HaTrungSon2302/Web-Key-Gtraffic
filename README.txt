GTRAFFIC V7.2 – VERCEL + NEON (CHỈ THỬ NGHIỆM)

Giữ giao diện và các tính năng V7.1. Sửa HTTP 404 do chưa có backend trên Vercel.
Không kết nối TrafficSo1/Gtraffic thật, không nhận doanh thu, không chuyển tiền thật.
Không nhập dữ liệu ngân hàng thật. Chỉ dùng dữ liệu thử nghiệm và người dùng được cấp quyền.

A. DEPLOY VERCEL
1. Giải nén. Upload NỘI DUNG thư mục Gtraffic-V7.2-Vercel vào root repo GitHub
   (thấy public/, api/, cloud.py, server.py, requirements.txt, vercel.json).
   Xóa các file frontend V7 cũ trùng chức năng khỏi root; không commit database.json,
   data-v7.json, file .env, mật khẩu hoặc URL kết nối DB. Không upload cả ZIP lên GitHub.
2. Vercel > Project > Settings > Build and Deployment:
   - Framework Preset: Other; Root Directory: thư mục chứa vercel.json.
   - Output Directory: public (theo vercel.json); bỏ override build command cũ.
3. Vercel > Storage / Marketplace > Neon > tạo hoặc kết nối database PostgreSQL riêng
   cho dự án. Chọn môi trường Production (và Preview nếu cần database thử riêng).
   https://vercel.com/marketplace/neon
4. Vercel > Project > Settings > Environment Variables:
   DATABASE_URL = chuỗi kết nối PostgreSQL do Neon cấp (POSTGRES_URL cũng được).
   GT_ADMIN_PASSWORD = mật khẩu admin MỚI tự đặt, ít nhất 12 ký tự, không dùng mật khẩu mẫu.
   Không dán giá trị bí mật vào app.js hoặc GitHub. Nếu Neon đã thêm DATABASE_URL thì không thêm lại.
5. Deployments > Redeploy. Cần redeploy sau khi thêm biến môi trường.
6. Kiểm tra /api/health và /api/state: phải trả JSON, không phải 404.
   /api/health chỉ báo OK nếu DB mở được và khởi tạo schema thành công.
   /api/state chưa đăng nhập: ok=true và me=null. Không lộ dữ liệu riêng tư.
7. Vào /admin-dashboard.html đăng nhập admin bằng mật khẩu đã đặt.
   Tạo member bằng Admin; không tạo sẵn member/demo password trên cloud.
   Sau lần khởi tạo đầu, thay GT_ADMIN_PASSWORD không tự đổi mật khẩu đã lưu.

Nếu API 503, kiểm tra DATABASE_URL, quyền tạo bảng của user DB, GT_ADMIN_PASSWORD,
Runtime Logs và redeploy. Nếu 404, kiểm tra thư mục api/ có được commit và root/output
đúng không. Tài liệu: https://vercel.com/docs/functions/runtimes/python

B. CHẠY LOCAL (không cần Neon / thư viện ngoài)
python server.py
http://127.0.0.1:8080/
Admin mẫu: admin / DemoAdmin123!
Member mẫu: uservip / DemoMember123!
Mật khẩu mẫu chỉ dùng local, không được dùng cho cloud.
Dữ liệu local lưu data-v7.json, dữ liệu cloud lưu trong bảng gt_demo_state tại Neon.
Không tự nhập/chuyển số dư, tài khoản, hay lịch sử cũ. Giữ bản sao dữ liệu cũ riêng.

C. KIỂM THỬ
python test_v7.py
python test_cloud.py
node --check public/app.js
Đã chạy kiểm thử local và lớp HTTP adapter với kho dữ liệu giả lập. Chưa deploy Vercel
thật và chưa kiểm thử với Neon thật; cần kiểm tra thực tế sau khi cấu hình các biến.

D. GIỚI HẠN
Bản demo lưu state trong một hàng JSONB, giao dịch PostgreSQL và khóa giúp tránh ghi
đè giữa các function. Không phải schema sản xuất cho hệ thống tài chính quy mô lớn.
Phiên đăng nhập lưu cùng DB, cookie Secure/HttpOnly/SameSite trên HTTPS. Giới hạn IP
chỉ là hạn mức demo; không chứng minh lượt được nhà cung cấp xác nhận. Không dùng
đổi IP để né hạn mức. Chưa có đối soát nhà cung cấp, chưa có cơ chế chuyển tiền thật,
chưa có giới hạn đăng nhập sai ở backend hoặc audit độc lập, chưa kiểm thử tải lớn.
Bảo vệ deployment bằng quyền truy cập phù hợp trước khi chia sẻ; không dùng tiền thật.
