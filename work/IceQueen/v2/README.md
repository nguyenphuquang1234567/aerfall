# Ice Queen v2

Mở [Ice Queen v2.blend](Ice%20Queen%20v2.blend) trong Blender. Đây là bản riêng, giữ nguyên file trước khi sửa.

[So sánh trước và sau](preview/Before%20and%20After.png) · [Video cận cảnh](preview/Ice%20Queen%20v2.mp4) · [Chân dung](preview/Portrait.png) · [Toàn thân](preview/Front.png) · [Mặt sau](preview/Rear.png)

Trong các ảnh so sánh, bên trái là bản cũ và bên phải là bản mới. Ảnh dùng cùng góc máy, ánh sáng và màu hiển thị trên hai bản. Hàng cuối tạm ẩn tóc để lộ rõ đường chuyển từ hàm xuống cổ.

## Phần đã sửa

- Cổ có 48 cặp đỉnh khớp nhau. Đã bỏ phần lưới chồng bên trong, nối lại đường cong dưới hàm và khớp hướng pháp tuyến của hai mép để ánh sáng chuyển mượt. Mỗi object có nhóm đỉnh `Neck seam` để tiện chỉnh sau này.
- Tóc có thêm một lớp chân mái ôm trán và hai lọn sát tai. Nhóm đỉnh `Hairline` chứa phần này. Hai lọn trước ngực được uốn lại ở đoạn cong gần vai. Dùng cùng tia đo hướng về phía trước tại đường giữa trán, khoảng cách từ da đến mặt trong của phần tóc gần nhất giảm từ 41,0 mm xuống 9,8 mm. Khoảng cách thay đổi dọc theo mái.
- Không đổi tỉ lệ 1,70 m hay tư thế gốc. Vật liệu trơn, không texture, chưa có UV hoặc rig. Ba phần vẫn chỉnh riêng. Nếu dịch chuyển đầu độc lập, hai mép cổ có thể tách khỏi nhau.

| Object | OBJ đã căn vị trí | Mặt quad | Tam giác sau quy đổi |
|---|---|---:|---:|
| Đầu | [Head.obj](parts/Head.obj) | 15.000 | 30.000 |
| Tóc | [Hair.obj](parts/Hair.obj) | 15.000 | 30.000 |
| Thân | [Body.obj](parts/Body.obj) | 15.000 | 30.000 |

Các OBJ dùng chung hệ tọa độ, đơn vị mét, Y hướng lên, +Z hướng về phía trước. Giữ normals trong file khi nhập. Dùng cả ba phần của v2 cùng nhau để khớp đúng vòng cổ.

## Kiểm tra

- Đã mở lại bản Blender và nhập lại ba OBJ. Độ lệch lớn nhất giữa 48 cặp đỉnh cổ là 0 mm. Không phát hiện giao cắt giữa tóc với đầu hay thân ở tư thế này. Các lớp chi tiết của từng phần vẫn có mép hở và chỗ tự giao. Video quay quanh mẫu tĩnh, chưa kiểm tra biến dạng khi chuyển động.
- [Kết quả Blender](qa/validation.json) · [Kiểm tra OBJ](qa/obj_import.json) · [Mép cổ trong OBJ](qa/obj_seam.json) · [Lưới bốn góc](qa/review/wire.png).
- Bản này được chỉnh từ ba mesh T3 của lần tạo đầu tiên. Không dùng thêm credit Meshy.
