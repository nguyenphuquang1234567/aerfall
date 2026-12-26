# Ice Queen · 45.000 quad

Mở [Ice Queen.blend](Ice%20Queen.blend) để xem bản đã căn khớp. Chọn riêng `Hair`, `Head` hoặc `Body` trong Outliner để sửa. Nhân vật cao khoảng 1,70 m, đặt chân ở mặt sàn, giữ T-pose theo hình gốc. Scene đã có camera chính diện và đèn studio. Nhấn F12 trong Blender để render.

[Xem tóc 360°](preview/Hair%20360.mp4) · [Xem nhân vật 360°](preview/Ice%20Queen%20360.mp4) · [Mặt trước](preview/Front.png) · [Mặt sau](preview/Back.png) · [Cận mặt](preview/Portrait.png) · [Tóc từ phía sau](preview/Hair.png)

| Bộ phận | Ảnh màu đưa vào Meshy | Render riêng 2.048 × 2.048 | OBJ đã ghép đúng vị trí | Số quad |
|---|---|---|---|---:|
| Tóc, nơ và bông tuyết | [PNG](references/Hair.png) | [PNG](preview/Hair-Mesh.png) | [Hair.obj](parts/Hair.obj) | 15.000 |
| Đầu, tai và nét mặt | [PNG](references/Head.png) | [PNG](preview/Head-Mesh.png) | [Head.obj](parts/Head.obj) | 15.000 |
| Cổ, thân, tay, trang phục và giày | [PNG](references/Body.png) | [PNG](preview/Body-Mesh.png) | [Body.obj](parts/Body.obj) | 15.000 |

Ba OBJ dùng cùng gốc tọa độ, đơn vị mét, trục Y hướng lên và mặt hướng +Z. Khi nhập, dùng cùng thiết lập cho cả ba phần và giữ normals của file. Bản Blender dùng vật liệu trơn, không có texture, UV hay rig. Màu nhạt trong viewport giúp phân biệt ba phần.

## Hình học và kiểm tra

- Ảnh gốc chỉ có mặt trước. Hình dáng ở mặt sau và các vùng bị che được dựng suy theo ảnh. Tóc đã được chỉnh đường cong dưới tai, ở gáy và dọc hai lọn trước ngực. Các đuôi tóc giữ độ cong và tách lớp.
- Kiểm tra trên Blender 5.3 sau khi mở lại file và nhập lại từng OBJ cho kết quả 45.000 mặt tứ giác, không có mặt tam giác. Khi quy đổi sang tam giác để render sẽ có 90.000 tam giác.
- Ở tư thế này, không phát hiện mặt tóc cắt qua đầu hoặc thân. Phần cổ lồng vào dưới hàm để che đường nối và vẫn tách rời đầu. Các lớp hình học trong từng phần còn mép hở và có chỗ tự giao. Chưa kiểm tra khi biến dạng hay chuyển động. Hai video quay quanh mẫu đứng yên.
- [Kiểm tra Blender](qa/validation.json) · [Kiểm tra OBJ nhập lại](qa/obj_import.json) · [Kiểm tra tự giao](qa/reopen.log) · [Lưới bốn góc](qa/review/wire.png)

## Nguồn

[Ba ảnh và câu lệnh tạo ảnh](references/prompts.json) được dựng từ Ice queen.png. Ảnh màu đầu vào thực tế là 1.254 × 1.254 px. [Ba tác vụ Meshy T3 Preview](meshy/tasks.json) đặt mục tiêu 15.000 mặt mỗi phần, topology quad, tắt texture, tổng cộng 30 credit.

Thư mục `meshy` giữ kết quả gốc trước khi căn chỉnh. Meshy trả về cả quad và tam giác. Tóc có 14.445 quad và 2.148 tam giác, đầu có 12.503 quad và 2.274 tam giác, thân có 13.306 quad và 2.805 tam giác. Bản Blender và các OBJ trong `parts` đã được chỉnh lại lưới và đưa về đúng số quad trong bảng.
