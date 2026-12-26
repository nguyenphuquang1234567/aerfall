# Ice Queen v2 · Gió nhẹ

**Ice Queen - Gentle.mp4** cho xem chuyển động 8 giây ở 30 fps. **Ice Queen - 3 Views.mp4** cho xem cùng lúc ba góc máy. Nền và bóng đổ được dựng riêng khi render video.

## Chọn file

- **Ice Queen - Dynamics.blend** để chỉnh chuyển động và mô phỏng trong Blender 5.3. Mở từ khung 1 rồi nhấn Space. Mô phỏng tính tuần tự. Sau khi đổi động tác, về khung 1 và chạy lại. Nếu tua ngẫu nhiên qua các khung chưa tính, kết quả có thể khác.
- **Ice Queen - Gentle.blend** đã ghi chuyển động lên 170 xương. Dùng để phát vòng lặp, tua tới lui hoặc xuất lại. Khung 1 đến 240 dùng để phát. Khung 241 trùng khung 1 để khép vòng đúng 8 giây.
- **IceQueen-Gentle.fbx** và **IceQueen-Gentle.glb** chứa chuyển động đã bake. Khi nhập FBX vào Blender, Animation Offset bằng 0 sẽ đặt khóa đầu tại khung 1. Với GLB, khóa đầu tại thời điểm 0 giây. Chọn 30 fps. Các file này không tự mô phỏng lại khi đổi động tác.

## Chỉnh mô phỏng

Trong Dynamics, chọn **IceQueen_Rig** trong Outliner rồi vào **Object Properties → Custom Properties**. Muốn thấy xương để sửa pose, bật Overlays bằng biểu tượng hai vòng tròn trên thanh Viewport.

| Tham số | Tác dụng |
|---|---|
| Hair motion | Độ lắc của bảy dải tóc sau và hai lọn phía trước |
| Skirt motion | Độ bay của các tà váy |
| Sleeve motion | Độ trễ hai ống tay |
| Loop ease | Giảm chuyển động phụ sát khung 1 và 241 để khép vòng. Đặt 0 khi làm clip khác |
| Sleeve clearance | Tự chỉnh vai để ống tay có khoảng trống |
| Skirt follow | Độ nâng váy theo chân |

Ba tham số motion mặc định là 1. Đặt 0 để so với chuyển động gốc. Để thay đổi gió, chỉnh đường cong Strength của **Breeze** trong collection **Dynamics  |  Ice Queen**.

Ba lưới ẩn dùng Cloth của Blender với 12 bước giải mỗi khung. Lưới tóc gồm chín dải có chân ghim vào rig. Lưới váy và ống tay cũng ghim ở phần trên. Xương phụ nhận độ dịch chuyển từ các đỉnh mô phỏng. Hệ xương **IQ · Deform** ẩn điều khiển mesh, còn **IceQueen_Rig** dùng để tạo dáng. Muốn bake clip mới, lấy kết quả sau constraint của IQ · Deform trên từng khung. File Dynamics không phụ thuộc addon hoặc script chạy khi mở. Cache mô phỏng mặc định đến khung 721.

## Phạm vi kiểm tra

Giữ mesh ba phần, mỗi phần 15.000 quad, và ba ảnh màu 4K nhúng trong Blender. Đã đo giao cắt từng khung của riêng clip này trên file Dynamics, bản bake và cả hai bản xuất nhập lại Blender. Cả bốn lần kiểm tra đều gồm 240 khung và một khung khép vòng.

Rig dùng ghim, giới hạn chuyển động và xương tự chỉnh. Không bật va chạm vải toàn thân hay tự va chạm cho các lưới mô phỏng. Phép đo sau biến dạng phân biệt vùng tóc, váy, chân, thân, ống tay, bàn tay và phụ kiện. Các giao cắt trong cùng một vùng và tại chỗ gắn như túi với đai, cổ với thân hoặc giáp vai với ống tay được ghi riêng. Mesh gốc có sẵn các lớp lồng nhau. Cần kiểm tra lại nếu tăng gió, đổi tư thế hoặc đưa vào engine khác. Xem QA.json để biết chi tiết.
