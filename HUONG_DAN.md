# IELTS Listening PWA – Hướng dẫn

## Cấu trúc thư mục
```
ielts-listening-pwa/
├── index.html        giao diện
├── style.css         kiểu dáng
├── app.js            logic + Firebase + hàng đợi offline + tự cập nhật (cấu hình Firebase ở ĐẦU PHẦN PWA)
├── manifest.json     khai báo cài đặt ứng dụng
├── sw.js             Service Worker (số phiên bản nằm ở dòng 2)
├── icons/            icon-192.png, icon-512.png, icon-maskable-512.png
└── audio/L-P1-L1.mp3
```
Thử trên máy: mở Terminal trong thư mục, chạy `python3 -m http.server 8000`, vào `http://localhost:8000`.
(Không mở bằng cách bấm đúp file: Service Worker chỉ chạy trên https hoặc localhost.)

## Phần 1. Tạo Firebase miễn phí và lấy firebaseConfig
1. Vào https://console.firebase.google.com, đăng nhập Gmail, bấm **Create a project** (Thêm dự án), đặt tên (vd `ielts-listening`), tắt Google Analytics, bấm **Create project**.
2. Menu trái: **Build → Firestore Database → Create database**. Chọn vị trí gần nhất (vd `asia-southeast1` Singapore), chọn **Production mode**, bấm **Enable**.
3. Tab **Rules**, xóa nội dung cũ, dán đoạn dưới rồi bấm **Publish**. Đoạn này cho học sinh **chỉ ghi được**, chỉ bạn (đăng nhập console) mới đọc được:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /events/{id} {
      allow create: if request.resource.data.keys().hasAll(['uid','name','type','ts'])
                    && request.resource.data.name is string && request.resource.data.name.size() <= 60
                    && request.resource.data.type is string;
      allow read, update, delete: if false;
    }
  }
}
```
4. Bấm biểu tượng bánh răng cạnh **Project Overview → Project settings**. Kéo xuống **Your apps**, bấm biểu tượng web **`</>`**, đặt tên app, bấm **Register app** (không cần Firebase Hosting).
5. Màn hình hiện đoạn `const firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ..., storageBucket: ..., messagingSenderId: ..., appId: ... };`. Sao chép **phần trong ngoặc nhọn**.
6. Mở `app.js`, tìm dòng `DÁN firebaseConfig CỦA BẠN VÀO ĐÂY`, thay 6 dòng `DÁN_...` bằng giá trị vừa sao chép. (apiKey của Firebase web không phải bí mật; việc bảo mật nằm ở Rules ở bước 3.)
7. **Xem dữ liệu:** Firebase console → **Firestore Database → Data → collection `events`**. Mỗi thao tác là một dòng: `name` (tên đăng nhập), `uid` (mã thiết bị), `type` (loại thao tác), `data` (chi tiết, vd đáp án và điểm), `ts` (giờ trên máy học sinh), `serverTs` (giờ máy chủ), `ver` (phiên bản app). Dùng nút lọc (Filter) theo `name` để xem từng học sinh.

Các loại `type`: login, mode, step, card_flip, quiz_answer, quiz_done, dictation_play, dictation_input, dictation_check, answer_input, ielts_submit, ielts_reset, audio_play, audio_pause.
Gói Spark miễn phí cho khoảng 20.000 lượt ghi/ngày. Nếu lớp đông, hãy bớt các sự kiện nhiều (audio_play/pause, card_flip) trong phần "Ghi nhận thao tác" của app.js.

## Phần 2. Đưa lên hosting miễn phí
**Cách A: GitHub Pages**
1. Tạo tài khoản https://github.com, bấm **New repository**, đặt tên (vd `ielts-listening`), chọn **Public**, bấm **Create**.
2. Bấm **uploading an existing file**, kéo thả **toàn bộ nội dung** thư mục (gồm cả `icons`, `audio`), bấm **Commit changes**.
3. **Settings → Pages → Branch: `main`, thư mục `/ (root)` → Save**. Sau 1–2 phút, link có dạng `https://TENBAN.github.io/ielts-listening/`.

**Cách B: Vercel**
1. Làm bước 1–2 ở trên để có repo GitHub. Vào https://vercel.com, đăng nhập bằng GitHub.
2. **Add New → Project →** chọn repo → **Framework Preset: Other** → **Deploy**. Mỗi lần bạn đẩy code lên GitHub, Vercel tự triển khai lại.

Mở link bằng Chrome/Edge trên máy tính, bấm biểu tượng **Cài đặt** ở thanh địa chỉ (hoặc menu ⋮ → Cài đặt ứng dụng) để cài thành app chạy cửa sổ riêng. Trên điện thoại: **Thêm vào màn hình chính**.

## Phần 3. Quy trình 2 bước để cập nhật
1. Sửa code (vd `index.html`, `app.js`...), **và đổi số phiên bản** ở dòng 2 của `sw.js`: `const VERSION = 'v1';` thành `'v2'` (lần sau `v3`...).
2. Đẩy lên: trên GitHub bấm file → biểu tượng bút chì (hoặc **Add file → Upload files**) → **Commit changes**. Hosting tự cập nhật.

Điều gì xảy ra với người dùng: khi mở app, khi quay lại tab, và mỗi 5 phút, app kiểm tra `sw.js`. Thấy số phiên bản mới, nó tải bản mới, xóa cache cũ và tự tải lại trang. Bài đang làm dở được lưu nháp nên không mất. Nếu học sinh đang nghe audio thì hiện nút "Cập nhật ngay" thay vì tải lại đột ngột. Nếu quên đổi số phiên bản, người dùng online vẫn nhận mã mới (mã nguồn tải ưu tiên từ mạng) nhưng cache cũ không được dọn, nên hãy luôn tăng số.

Nếu thay file audio, hãy **đặt tên file mới** (vd `L-P1-L2.mp3`) và cập nhật tên trong `sw.js` và `app.js`, vì audio được giữ lại trong máy và không tải lại.

## Offline
Sau lần mở đầu tiên có mạng, app (cả audio) chạy được khi mất mạng. Thao tác lúc offline lưu trong máy (nhãn góc trên: "Offline · n chờ gửi") và tự gửi về Firestore khi có mạng lại. Mỗi sự kiện có mã riêng nên gửi lại không bị trùng.
