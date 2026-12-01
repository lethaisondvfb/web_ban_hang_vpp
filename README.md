# VPP Huyền Trang Online — Website Bán Hàng Văn Phòng Phẩm

Website thương mại điện tử bán hàng văn phòng phẩm lấy cảm hứng từ kiến trúc **VPP Hồng Hà Online** (`vpphonghaonline.com.vn`), bao gồm đầy đủ giao diện bán hàng, giỏ hàng đẩy đơn tự động lên **Google Sheets**, và **Trang quản trị Admin** cập nhật sản phẩm & thông tin cửa hàng theo thời gian thực.

## Tính năng chính

- **Trang chủ (`/`)**: Thanh tìm kiếm gợi ý trực tiếp, Mega-menu & Sidebar danh mục 8 ngành hàng (Vở viết, Sổ tay, Bút các loại, Giấy in A4, Đồ dùng văn phòng, Lưu trữ tài liệu, Họa phẩm, Bút đánh dấu), Banner Slider, Deal Hot trong tuần, sản phẩm theo tab ngành hàng, khu vực B2B.
- **Sản phẩm (`/san-pham` & `/san-pham/:slug`)**: Lọc theo danh mục, dòng sản phẩm (Schooline, Pro-Line, Wonderline, Executive, WritePro), khoảng giá, giảm giá, tồn kho; sắp xếp; trang chi tiết với bảng thông số kỹ thuật & sản phẩm liên quan.
- **Giỏ hàng & Đặt hàng đẩy Google Sheets (`/gio-hang`)**: Quản lý giỏ hàng (Drawer trượt + trang riêng), áp mã giảm giá (`VPP10`, `FREESHIP`, `DOANHNGHIEP`), tùy chọn thanh toán COD / Chuyển khoản, xuất hóa đơn VAT, và tự động đẩy đơn hàng sang Google Sheets.
- **Liên hệ & Báo giá B2B (`/lien-he`)**: Thông tin chi nhánh 3 miền, form liên hệ & yêu cầu báo giá doanh nghiệp (lưu vào Admin và đồng bộ sang tab `LienHe` trên Google Sheets).
- **Trang quản trị Admin (`/admin`)**:
  - Đăng nhập mặc định: `admin` / `admin123` (có thể đổi trong mục *Thông tin & Banner*).
  - **Tổng quan**: Doanh thu, đơn mới, tồn kho thấp, trạng thái đồng bộ Google Sheets.
  - **Sản phẩm**: Thêm / Sửa / Xóa sản phẩm, tải ảnh trực tiếp từ máy tính hoặc chọn ảnh có sẵn.
  - **Danh mục**: Thêm / Sửa / Xóa danh mục ngành hàng.
  - **Đơn hàng**: Xem chi tiết, cập nhật trạng thái giao hàng, nút **Đẩy Sheet** lại cho từng đơn.
  - **Thông tin & Banner**: Cập nhật tên cửa hàng, hotline, email, địa chỉ, mức freeship, banner slider.
  - **Google Sheets**: Dán URL Apps Script, bấm **Kiểm tra kết nối (Gửi đơn mẫu)** và sao chép sẵn mã nguồn `google-apps-script/Code.gs`.

## Hướng dẫn chạy ứng dụng

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy chế độ phát triển (Frontend Vite :5173 + Backend API :3001)
npm run dev

# Hoặc build và chạy bản Production trên 1 cổng duy nhất (http://localhost:3001)
npm run build
npm start
```

## Kết nối Google Sheets (2 phút)

1. Tạo một Google Sheet mới (`sheets.new`).
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Mở file [`google-apps-script/Code.gs`](./google-apps-script/Code.gs) (hoặc copy ngay trong Trang Admin → mục **Google Sheets**) và dán vào Apps Script.
4. Nhấn **Triển khai (Deploy) → Tùy chọn triển khai mới → Ứng dụng web (Web app)**:
   - Thực thi dưới dạng: **Tôi (Me)**
   - Ai có quyền truy cập: **Bất kỳ ai (Anyone)**
5. Sao chép **URL ứng dụng web** (`https://script.google.com/macros/s/.../exec`), dán vào `/admin` → **Google Sheets** → **Lưu URL** và nhấn **Kiểm tra kết nối**.
