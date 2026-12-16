# IELTS TRAINING – Hướng dẫn (bản v3)

## Cấu trúc thư mục
```
├── index.html · style.css · app.js     giao diện + logic chung cho mọi bài
├── firebase-config.js                   cấu hình Firebase (CHỈ dán ở file này)
├── admin.html                           trang xem kết quả học viên
├── manifest.json · sw.js                cài đặt app + cập nhật tự động (số phiên bản ở dòng 2 của sw.js)
├── lessons/
│   ├── index.json                       DANH MỤC bài (thêm bài mới = thêm 1 dòng ở đây)
│   ├── listening-p1-l1.json             1 file = 1 bài
│   └── reading-p1-l1.json
├── audio/L-P1-L1.mp3                    audio của bài Listening
└── icons/
```

## A. Nâng cấp từ bản v2 lên v3 (làm 1 lần)
1. Giải nén gói mới. **Trước khi upload**, mở file `app.js` CŨ của bạn (bản đã dán firebaseConfig), copy khối `const firebaseConfig = { ... };`.
2. Mở `firebase-config.js` MỚI, thay 6 dòng `DÁN_...` bằng giá trị trong khối vừa copy (giữ nguyên `window.FIREBASE_CONFIG = {` ở đầu và `};` ở cuối). Từ nay file này không bị ghi đè khi bạn cập nhật code.
3. Vào bên trong thư mục, Ctrl+A, kéo thả toàn bộ lên GitHub (ghi đè file cũ) → Commit.
4. Làm tiếp Phần B (Rules + tài khoản quản trị) để xem được kết quả.

## B. Xem kết quả học viên (trang quản trị)
Dữ liệu vẫn nằm trong Firestore, nhưng giờ bạn xem bằng trang `admin.html`:
`https://swtobiven7-collab.github.io/IELTS-TRAINING/admin.html`
(bảng học viên + điểm từng bài + nhật ký từng thao tác + xuất CSV mở bằng Excel).

Thiết lập 1 lần (để chỉ mình bạn đọc được dữ liệu):
1. Firebase console → **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**.
2. Tab **Users → Add user**: nhập email và mật khẩu của riêng bạn (đây là tài khoản quản trị).
3. **Firestore Database → Rules**, thay toàn bộ bằng đoạn dưới (đổi `EMAIL_CUA_BAN@gmail.com` thành đúng email ở bước 2), bấm **Publish**:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /events/{id} {
      allow create: if request.resource.data.keys().hasAll(['uid','name','type','ts'])
                    && request.resource.data.name is string && request.resource.data.name.size() <= 60
                    && request.resource.data.type is string;
      allow read: if request.auth != null && request.auth.token.email == 'EMAIL_CUA_BAN@gmail.com';
      allow update, delete: if false;
    }
  }
}
```
4. Mở `admin.html`, đăng nhập bằng email và mật khẩu đó. Nếu báo `auth/unauthorized-domain`, vào Authentication → Settings → **Authorized domains → Add domain**, thêm `swtobiven7-collab.github.io`.

Lưu ý: mỗi lần bấm "Tải lại" trang quản trị đọc tối đa số thao tác bạn chọn (200–2000) và tính vào hạn mức đọc miễn phí (khoảng 50.000/ngày). Học viên không đọc được dữ liệu của nhau.

## C. Thêm bài mới (Listening hoặc Reading)
Mỗi bài là 1 file `.json` trong `lessons/` (+ 1 file mp3 trong `audio/` nếu là Listening). **Bạn chỉ cần gửi tài liệu cho Claude** (đề, đáp án, transcript hoặc bài đọc, file mp3), Claude sẽ tạo sẵn:
- `lessons/<ten-bai>.json`
- `audio/<ten>.mp3` (nếu có)
- `lessons/index.json` đã thêm dòng cho bài mới

Bạn làm 2 bước:
1. Upload các file đó vào đúng thư mục trên GitHub (Add file → Upload files; với file trong thư mục con, kéo cả thư mục `lessons` hoặc `audio` vào), Commit.
2. Mở `sw.js`, tăng số phiên bản (`v3` → `v4`), Commit.

Người dùng mở app sẽ tự nhận bài mới và tải sẵn để dùng offline. Nếu đổi nội dung bài cũ thì chỉ cần thay file `.json` rồi tăng phiên bản.

Mẫu dòng trong `lessons/index.json`:
`{"id":"reading-p1-l2","type":"reading","title":"Reading · Passage 1 · Lesson 2","desc":"Tên chủ đề","file":"lessons/reading-p1-l2.json"}`
(Listening thêm `"audio":"audio/ten-file.mp3"`. `id` phải trùng `id` trong file bài và không đổi về sau.)

## D. Cập nhật code về sau (2 bước)
1. Sửa file và đổi `VERSION` ở dòng 2 của `sw.js`.
2. Commit lên GitHub. Người dùng tự nhận bản mới khi mở app, khi quay lại tab, hoặc mỗi 5 phút; bài đang làm dở được lưu nháp.

## E. Các loại dữ liệu ghi nhận (`type`)
open_lesson, login, mode, step, card_flip, quiz_answer, quiz_done, dictation_play, dictation_input, dictation_check, answer_input, ielts_submit, ielts_reset, audio_play, audio_pause. Trường `lesson` cho biết bài nào.

## F. Đổi tên app
Tên hiển thị nằm ở `index.html` (thẻ `<title>` và `<h1>`) và `manifest.json` (`name`, `short_name`). Máy đã cài app bản cũ có thể giữ tên cũ trên biểu tượng cho đến khi gỡ và cài lại.
