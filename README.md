# ATM Ngân hàng XYZ Demo

Ứng dụng web mô phỏng máy rút tiền tự động **ATM Ngân hàng XYZ Demo** áp dụng **Giải thuật Tham lam** (Greedy Algorithm) cho 6 mệnh giá tiền Việt Nam (`500.000đ`, `200.000đ`, `100.000đ`, `50.000đ`, `20.000đ`, `10.000đ`).

## Cấu trúc thư mục
- `index.html` — Giao diện chính của máy ATM và bảng quản lý kho tiền
- `css/style.css` — Định dạng giao diện, hiệu ứng khay xuất tiền và bố cục responsive
- `js/algorithm.js` — Giải thuật Tham lam phân phối tiền và các hàm tiện ích dùng chung
- `js/vault.js` — Quản lý trạng thái kho tiền trong bộ nhớ (RAM) và xử lý nạp/rút/reset
- `js/ui.js` — Điều khiển tương tác DOM, bàn phím số, bàn phím máy tính và khay tiền
- `js/tests.js` — Bộ kiểm thử 5 kịch bản chuẩn theo báo cáo đồ án
- `images/` — 6 hình ảnh tờ tiền Polymer Việt Nam (`500k.png`, `200k.png`, `100k.png`, `50k.png`, `20k.png`, `10k.png`)

## Cách mở và chạy chương trình
1. Mở trực tiếp tệp `index.html` bằng trình duyệt web bất kỳ (Google Chrome, Microsoft Edge, Firefox...) thông qua giao thức `file://` (nhấp đúp chuột vào `index.html`).
2. Không cần cài đặt Node.js, npm, thư viện ngoài hay máy chủ web.
3. Dữ liệu kho tiền chỉ lưu trong bộ nhớ RAM; tải lại trang (`F5`) sẽ đưa kho tiền về mặc định (`50` tờ mỗi loại, tổng `44.000.000đ`).

## Cách chạy kiểm thử (5 kịch bản)
- **Cách 1 (Trên giao diện):** Nhấn nút **CHẠY KIỂM THỬ** ở khung *KIỂM THỬ GIẢI THUẬT (5 KỊCH BẢN)* để xem kết quả `ĐẠT` / `KHÔNG ĐẠT` cho từng kịch bản.
- **Cách 2 (Qua Console):** Mở Developer Tools (`F12` → tab **Console**) và gọi `chay_kiem_thu_atm()` để xem log chi tiết cả 5 kịch bản.
