# Thanh công cụ Ghi chú và Highlight

## Đưa lên GitHub
1. Giải nén `ielts-training-toolbar.zip`, bạn có 4 file: `tools.js`, `tools.css` (**file mới**), `index.html` và file hướng dẫn này.
2. Vào trang chính của repo → **Add file → Upload files**, chọn các file trên rồi **Commit changes**.
3. Đợi 1–2 phút, mở app và bấm tải lại. Vào một bài học sẽ thấy thanh công cụ nổi ở cuối màn hình.

**Chỉ một file cũ cần chạm vào là `index.html`**, vì cần gắn công cụ mới vào trang. File `index.html` trong gói giống hệt bản đang chạy, chỉ thêm 2 dòng. Nếu bạn không muốn ghi đè, hãy mở `index.html` trên GitHub (bấm biểu tượng bút chì) và tự thêm:
- ngay sau dòng `<link rel="stylesheet" href="style.css">` thêm dòng `<link rel="stylesheet" href="tools.css">`
- ngay sau dòng `<script src="app.js"></script>` thêm dòng `<script src="tools.js"></script>`

Các file khác (`app.js`, `sw.js`, `firebase-config.js`, `admin.html`, thư mục `lessons`, `audio`...) **không bị đụng đến**. Muốn gỡ tính năng, chỉ cần xóa 2 dòng trên.

## Cách dùng (ở mọi chế độ: flashcard, trắc nghiệm, dictation, đề đọc, giải thích, từ vựng đã lưu)
Bấm một công cụ để bật, bấm lần nữa (hoặc phím Esc) để tắt.
- **🖍 Tô chữ:** bật rồi bôi đen chữ để tô màu. Bấm một trong 4 chấm màu để đổi màu.
- **▭ Tô câu:** bật rồi bấm vào bất kỳ chỗ nào trong câu để tô cả câu.
- **📝 Note:** bật rồi bôi đen một từ hoặc cụm từ, nhập nghĩa hoặc ghi chú, bấm Lưu. Từ được gạch chân chấm màu tím kèm biểu tượng 📝; bấm vào để xem, sửa hoặc xóa. Mặc định ghi chú cũng được thêm vào “★ Từ vựng đã lưu” (bỏ tick nếu không muốn).
- **🧽 Xóa:** bật rồi bấm vào chữ đã tô hoặc đã ghi chú để xóa.
- **📒 Sổ:** mở sổ ghi chú (xem theo bài này hoặc tất cả bài, tìm kiếm, sửa, xóa, xuất CSV, xóa toàn bộ highlight của bài).
- **👁:** ẩn hoặc hiện toàn bộ highlight. **▾:** thu gọn thanh công cụ thành nút 🛠 ở góc màn hình. Kéo ⋮⋮ để di chuyển thanh công cụ (trên máy tính).

Khi đang bật 🖍 hoặc 📝 mà bôi đen trên flashcard, thẻ sẽ không bị lật. Muốn lật thẻ thì tắt công cụ.

## Dữ liệu
Highlight và ghi chú được lưu trên máy của học viên (theo từng bài). Khi bài được hiển thị lại (đổi chế độ, tải lại trang, làm lại bài), phần đã tô được tự đánh dấu lại; nếu nội dung bị tạo mới ngẫu nhiên (ví dụ câu trắc nghiệm từ vựng) thì phần tô ở đó không còn khớp nên sẽ không hiện. Mỗi lần thêm, sửa hoặc xóa ghi chú còn được gửi về Firebase (loại thao tác `note_add`, `note_edit`, `note_delete`); trang quản trị hiện chưa hiển thị các loại này.
