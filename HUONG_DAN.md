# Cập nhật v4: Lesson 2 + chế độ học mới

**Cách đưa lên (2 bước):**
1. Giải nén `ielts-training-update-v4.zip`. Vào repo GitHub → **Add file → Upload files**, kéo thả **toàn bộ nội dung** vừa giải nén (các file `index.html`, `style.css`, `app.js`, `sw.js`, `HUONG_DAN.md` và các thư mục `lessons`, `audio`) rồi bấm **Commit changes**. Gói này **không có** `firebase-config.js` và `admin.html`, nên cấu hình Firebase và trang quản trị hiện có của bạn được giữ nguyên.
2. Đợi 1–2 phút, mở app và bấm Ctrl+Shift+R. Số phiên bản trong `sw.js` đã được tăng lên `v4`, nên học viên sẽ tự nhận bản mới.

**Có gì mới:**
- 2 bài mới: *Listening Part 1 · Lesson 2* (Homestay application) và *Reading Passage 1 · Lesson 2* (The potential to sniff out disease).
- Chế độ học từ: chỉ còn flashcard. Học viên phải lật hết mọi thẻ thì nút "Xem danh sách từ vựng" mới mở khóa (tiến độ được nhớ lại). Mỗi thẻ có nút **☆ Lưu từ**; từ đã lưu xem ở nút "★ Từ vựng đã lưu" trên trang thư viện bài (lưu trên máy của học viên và ghi nhận về Firebase).
- Listening: dictation dạng đục lỗ (26 chỗ trống, chia 22 câu nghe từng câu, có nghe chậm). Bài IELTS: lần làm đầu tiên chỉ nghe **một lần**, không tua được (có thể tạm dừng; tải lại trang sẽ nghe tiếp từ chỗ cũ). Nộp bài xong mới mở khóa tua và các nút "Mở đầu / Câu 1–5 / Câu 6–10".
- Reading: thêm bước "Chép chính tả từ vựng" (đọc nghĩa tiếng Việt, gõ từ tiếng Anh). Bước này cũng áp dụng cho Reading Lesson 1.
- Cả hai kỹ năng: nộp bài xong có **giải thích chi tiết từng câu** (bằng chứng, bảng paraphrase, giải thích, từ vựng). Câu sai tự mở sẵn, câu đúng bấm để xem. Giải thích của Lesson 2 lấy từ file đề của bạn.
- Dạng câu hỏi mới trong bài IELTS: trắc nghiệm một đáp án, chọn hai đáp án (Listening câu 6, chấm đúng khi chọn đủ B và D).

**Lưu ý khi sửa đáp án:** đáp án nằm trong file `lessons/<tên-bài>.json`, mục `answers` (`accept` là các cách viết được chấp nhận, ví dụ muốn nhận "20 weeks" cho Listening câu 4 thì thêm vào `accept` của câu 4). Sửa xong nhớ tăng `VERSION` trong `sw.js`.

---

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
Trang đi theo từng cấp: **Kỹ năng** (Listening / Reading) → **Lesson** → **Học viên** → **Lịch sử làm bài** (Lần 1, Lần 2...) → **Kết quả chi tiết** (điểm, ô xanh/đỏ từng câu, học viên trả lời gì, đáp án đúng, giải thích). Thanh đường dẫn phía trên ("Trang chủ › Listening › ...") bấm được để quay lại. Ở cấp danh sách học viên có mục "Thống kê từng câu của cả lớp" (câu dưới 50% đúng được đánh dấu "Câu khó"). Nút "Nhật ký thao tác" xem 300 thao tác mới nhất.
Có nút xuất CSV (mở bằng Excel). Trang tự chấm lại bài từ đáp án trong `lessons/`, nên bài thêm mới cũng tự có kết quả từng câu.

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
