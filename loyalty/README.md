# WMT Loyalty Club – Hướng dẫn triển khai

Bộ code gồm 3 phần, dùng chung một database:

| Phần | Đường dẫn | Ai dùng |
|---|---|---|
| **Web chính** (landing) | `loyalty/index.html` | Mọi khách |
| **Dashboard thành viên** | `loyalty/member/login.html` → `loyalty/member/index.html` | Khách đã đăng nhập |
| **CMS Admin** | `loyalty/admin/index.html` | Team admin (chỉ tài khoản có quyền admin) |

Công nghệ: HTML/CSS/JS thuần (không cần build) + **Supabase** (đăng nhập Email OTP + database Postgres).
Chạy được trên **GitHub Pages** của repo `wemastertrade-th.github.io`.

---

## 1. Xem thử ngay (chế độ demo)

Khi `assets/js/config.js` để trống `SUPABASE_URL`, web chạy **chế độ demo**: dữ liệu mẫu lưu trong trình duyệt.

- Mã OTP luôn là **123456**
- Đăng nhập khách: `somchai.k@gmail.com` (hạng Gold, 6,500 LP) hoặc bất kỳ email nào (tạo mới ở Bronze)
- Đăng nhập admin: `admin@wemastertrade.com` → tự chuyển vào CMS
- Nút "รีเซ็ตข้อมูลเดโม" trên thanh vàng để làm lại từ đầu

Chạy trên máy: mở thư mục này bằng một web server bất kỳ, ví dụ `python3 -m http.server`, rồi vào `http://localhost:8000/loyalty/`.

---

## 2. Đưa lên chạy thật

### Bước 1 – Tạo project Supabase (≈10 phút)
1. Vào https://supabase.com → New project (chọn region **Singapore** cho gần Thái Lan).
2. Vào **SQL Editor** → dán toàn bộ file `supabase/loyalty-schema.sql` → Run.
3. Vào **Authentication → Providers → Email**: bật Email provider (đăng nhập bằng mã OTP qua email).
4. Vào **Authentication → Email Templates → Magic Link**: thay nội dung bằng mẫu ở mục 4 bên dưới (để email gửi **mã 6 số**, không phải link).
5. Vào **Authentication → URL Configuration**: thêm `https://wemastertrade-th.github.io` vào Site URL / Redirect URLs.
6. **Quan trọng – gửi email thật:** email mặc định của Supabase chỉ dùng thử và bị giới hạn số lượng. Vào **Project Settings → Auth → SMTP** và nối SMTP riêng (ví dụ Resend, SendGrid, Amazon SES hoặc Google Workspace) với tên người gửi "WeMasterTrade".

### Bước 2 – Nối web với Supabase
Mở `loyalty/assets/js/config.js`, điền:
```js
SUPABASE_URL: 'https://xxxx.supabase.co',
SUPABASE_ANON_KEY: 'eyJ...',   // Project Settings → API → anon public
BUY_URL: 'link trang mua gói',
LINE_URL: 'link LINE OA hỗ trợ',
```
Anon key **được phép công khai** – quyền truy cập được khóa bằng Row Level Security trong `schema.sql`.
**Không bao giờ** dán `service_role` key vào web.

### Bước 3 – Đưa lên GitHub Pages
Copy thư mục `loyalty/` vào repo `wemastertrade-th.github.io` → commit → push.
Trang sẽ ở: `https://wemastertrade-th.github.io/loyalty/`

### Bước 4 – Tạo tài khoản admin
1. Mỗi admin vào `/loyalty/member/login.html` đăng nhập 1 lần bằng email công ty.
2. Trong Supabase SQL Editor chạy (thay email):
```sql
insert into public.admins (user_id, name)
select id, 'Tên admin' from auth.users where email = 'admin@company.com';
```
3. Đăng nhập lại → tự vào CMS.

### Bước 5 – Điền mã giảm giá thật
Trong CMS → **ตั้งค่าระดับสมาชิก** → cột "โค้ดส่วนลดจริงในระบบชำระเงิน": điền đúng mã đã tạo trên hệ thống thanh toán WMT cho từng hạng.

---

## 3. Quy tắc đã cài trong hệ thống

- Đăng nhập: **mọi email** đều nhận OTP; lần đầu tự tạo tài khoản **Bronze, 0 LP**.
- Khách gửi: MT5 ID (4–12 số), gói, số tiền sau giảm giá → trạng thái **รออนุมัติ**. LP luôn = số tiền làm tròn xuống, khách không tự sửa được.
- Tối đa 10 yêu cầu chờ duyệt / khách (chống spam).
- Admin phải tick đủ **6 mục checklist** mới bấm được Duyệt. Từ chối bắt buộc chọn lý do.
- Duyệt → hệ thống tự tính lại LP và hạng; khách thấy **popup lên hạng** ở lần vào tiếp theo.
- Hoàn điểm → trừ LP. Mặc định **không hạ hạng** (bật/tắt trong CMS khi phòng tài chính chốt chính sách).
- Account thưởng: admin bấm "+ บันทึก" sau khi đã gửi account cho khách; hệ thống **chặn ghi trùng** cùng hạng.
- Cộng điểm thủ công: bắt buộc ghi lý do; khách phải đăng nhập ít nhất 1 lần trước.
- Mọi thao tác admin được ghi vào bảng `audit_log`.
- Đầu năm: nút "รีเซ็ตยอดประจำปี" → mọi khách về Bronze 0 LP, quyền account thưởng làm lại; lịch sử vẫn giữ.

## 4. Mẫu email OTP (Supabase → Email Templates → Magic Link)

Subject: `รหัสเข้าสู่ระบบ WMT Loyalty Club / Your login code: {{ .Token }}`

```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2 style="margin:0 0 8px">WMT Loyalty Club</h2>
  <p>รหัสเข้าสู่ระบบของคุณคือ / Your login code is:</p>
  <p style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#FACC15;padding:12px 16px;border-radius:10px;text-align:center">{{ .Token }}</p>
  <p style="color:#666;font-size:13px">รหัสใช้ได้ภายในเวลาจำกัด ห้ามส่งรหัสนี้ให้ผู้อื่น · This code expires soon. Never share it.</p>
</div>
```

## 5. Việc còn cần chốt trước khi chạy
- Admin Thái có quyền tra đơn hàng / MT5 theo email trên hệ thống WMT.
- Chính sách khi hoàn tiền sau khi đã lên hạng / đã nhận account thưởng.
- Mã giảm giá thật cho từng hạng và link mua gói, LINE OA.
- Team Thái đọc lại câu chữ tiếng Thái.
- Giá thuê Supabase và SMTP theo lượng khách (gói miễn phí của Supabase đủ để bắt đầu – cần kiểm tra giới hạn hiện hành).

## Cấu trúc thư mục
```
loyalty/
  index.html                ← Web chính
  member/login.html         ← Đăng nhập OTP
  member/index.html         ← Dashboard thành viên (gửi điểm, popup lên hạng)
  admin/index.html, admin.js← CMS Admin (4 tab)
  assets/css, assets/js     ← config.js · api.js (Supabase + demo) · ui.js
  assets/img                ← Logo, thẻ kim loại, nền
supabase/loyalty-schema.sql         ← Database, phân quyền, hàm duyệt/hoàn điểm
```
