# Ice Queen v2 · Color

Mở [Ice Queen v2 Color.blend](Ice%20Queen%20v2%20Color.blend) để chỉnh model. Ba ảnh màu đã nhúng trong file. Có thể bật hoặc tắt Hair trong Outliner. [Bản xám sửa mũi](Ice%20Queen%20v2%20-%20Nose%20Fix.blend) có cùng hình học và không có texture.

[Xoay 360°](preview/Ice%20Queen%20v2%20Color.mp4) · [Cận mặt](preview/Close.png) · [Toàn thân](preview/Front.png) · [Lưng](preview/Rear.png) · [Mũi trước và sau](preview/Nose%20-%20Before%20and%20After.png) · [So sánh khuôn mặt](preview/Face%20-%20Before%20and%20After.png)

Trong hai ảnh so sánh, cột trái là v2 gốc và cột phải là bản sửa. Hai bên dùng cùng camera, ánh sáng và vật liệu xám.

## Mesh và màu

- Head, Body và Hair vẫn là ba object riêng, mỗi phần 15.000 quad. Có 699 quad được dựng lại tại mũi. Chóp mũi thu vào khoảng 3,3 mm theo tỉ lệ nhân vật cao 1,70 m. Vị trí các đỉnh ngoài vùng chỉnh giữ nguyên. Khớp cổ có 48 cặp đỉnh trùng vị trí.
- Nano Banana 3 tạo bảy ảnh màu từ các góc render v2. PNG gốc chỉ hướng dẫn bảng màu. Ánh xạ theo chiều sâu, đường viền và từng lớp của mesh. Vùng bị che được nội suy theo bề mặt. Mặt trong bốt dùng chi tiết đối xứng. Sau khi sửa mũi, phần đầu được trải UV và chiếu màu lại.
- Thư mục textures chứa ba bản Base Color 4096 × 4096, PNG sRGB. Trong Blender, chế độ Solid dùng Texture và Flat để xem màu. Bản render Cycles có thêm chiếu sáng nhẹ.
- [GLB đủ tóc](IceQueen-v2-Color.glb) và [GLB không tóc](IceQueen-v2-Color-NoHair.glb) nhúng PNG, dùng KHR_materials_unlit và hiển thị hai mặt. GLB chuyển các quad thành tam giác theo chuẩn xuất. File Blender giữ quad.

## Kiểm tra

Đã mở lại file Blender, đối chiếu từng ảnh đã nhúng, nhập lại hai GLB và kiểm tra UV. Không có mặt UV chồng, lật hoặc diện tích bằng 0. Vùng mũi mới không có mặt tự cắt. Chi tiết nằm trong thư mục qa.

Model giữ tư thế T của v2, chưa rig. V2 có các lớp lưới hở ở tóc và trang phục. Một số mép khuất dưới nách và giữa các lọn tóc còn mềm khi phóng rất gần. Không có thay đổi hình học ngoài vùng mũi.
