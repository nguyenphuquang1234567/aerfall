# Ice Queen v2 · Rig Fit

Mở **Ice Queen Fit.blend** để làm animation. File đứng ở T-pose, không gắn sẵn chuyển động. Ba mesh Body, Hair, Head giữ nguyên UV và 15.000 quad mỗi phần. Cả ba ảnh màu 4K đã nhúng trong file. Bản trước vẫn nằm ở thư mục rig.

## Điều khiển

- Chọn IceQueen_Rig, vào Pose Mode. Root di chuyển toàn thân. Mở Armature Data → Bone Collections để hiện Fingers, Hair, Sleeves hoặc Skirt. Rig dùng FK. Xoay các xương cha để đưa tay, chân đến vị trí mong muốn.
- Hệ xương có 170 xương, trong đó 163 xương biến dạng. Xương thân dùng tên mixamorig với xương phụ ở vai. Cần retarget clip ngoài theo khớp và tư thế nghỉ. Không gán trực tiếp action khác hệ trục.
- Object Properties → Custom Properties → **Sleeve clearance** mặc định bằng 1. Khi hạ hoặc giơ tay, xương phụ điều chỉnh vai để tay áo tránh váy và giáp vai. Đặt về 0 khi cần giữ đúng đường tay gốc, chẳng hạn lúc cầm vũ khí. Khi đó cần kiểm lại tay áo. Giữ chế độ Quaternion cho Arm và ForeArm.
- **Skirt follow** mặc định bằng 1, điều chỉnh độ váy đi theo chân. Có thể xoay các đốt dưới của tà váy, tóc và tay áo để chỉnh tiếp. Chuyển động tự động được tính theo góc khớp. Rig không chạy mô phỏng va chạm thời gian thực.

## Kiểm tra

Mở **Pose Test.blend**, nhấn Space. Chọn armature, vào Dope Sheet → Action Editor và chọn một trong bốn Action. Mỗi bài có 121 khung ở 24 fps. Đây là bài thử biến dạng tại chỗ. Chân không khóa xuống sàn.

| Action | Vùng cần nhìn |
|---|---|
| 01 Fit | Khung 31 hạ tay, 61 nâng một gối và xoay đầu, 91 gập hai gối |
| 02 Mirror | Đảo trái phải để thử phía túi và nơ tóc |
| 03 Stride | Chuyển trọng tâm, vung tay, khép và mở hai chân |
| 04 Reach | Vươn tay cao từng bên, gập gối và xoay thân |

**Compare.mp4** đặt bản cũ bên trái và bản sửa bên phải với cùng phím chuyển động đầu vào. **Rig Test.mp4** cho xem cả bốn bài từ hai góc đồng thời.

Quét giao cắt trên lưới Blender sau biến dạng từng khung. Bản cũ có giao cắt giữa các vùng chính ở 121/121 khung bài Fit. Bản sửa có 0/484 khung ở bốn bài. Cả 48 cặp đỉnh nối cổ giữ trùng vị trí. Không có đỉnh thiếu weight, sai tổng hoặc quá 4 ảnh hưởng. Váy nhận weight từ hông và các xương váy. Tay áo không nhận weight ngón tay.

Đã thu cục bộ 291 đỉnh đùi dưới váy, dịch tối đa 19,56 mm để xử lý giao cắt ngay tư thế nghỉ. Giữ nguyên lưới đầu và tóc ở tư thế nghỉ. Độ kéo dài lớn nhất của cạnh váy trong bài Fit giảm từ 4,00 xuống 2,52 lần, vẫn thấy giãn ở động tác co gối sâu.

Số khung trên chỉ tính các phần tách biệt. Các lớp tóc cùng vùng, nếp vải và các chỗ gắn như túi với thắt lưng, giáp vai với ống tay, đai với chân vẫn có mặt lưới giao nhau. QA.json ghi riêng các nhóm này và cách đo. Không suy rộng kết quả sang clip khác, thời điểm giữa các khung hoặc engine chưa thử.

## Xuất file

- **IceQueen-Fit.fbx** và **IceQueen-Fit.glb** là bản có skin ở tư thế nghỉ. **IceQueen-Fit-NoHair.fbx** giữ cùng bộ xương và bỏ mesh tóc.
- **IceQueen-Fit-Test.fbx** và **IceQueen-Fit-Test.glb** có bài 01 Fit đã bake. Sau khi nhập lại Blender, cả hai qua kiểm tra giao cắt giữa các vùng chính ở 121 khung. Sai lệch vị trí đỉnh so với Blender dưới 0,002 mm với FBX và 0,017 mm với GLB. Khi nhập FBX vào Blender, đặt Animation Offset bằng 0 để bắt đầu từ khung 1.
- Driver và constraint chỉ chạy trong Blender. Với clip mới, xuất từ file Blender và bake chuyển động mỗi khung cho toàn bộ xương, gồm xương phụ. Khi xuất FBX, bật Bake Animation và Key All Bones, đặt Sampling Rate bằng 1, Simplify bằng 0, tắt Add Leaf Bones, All Actions và NLA Strips nếu chỉ xuất action đang chọn. Bản FBX và GLB tĩnh không tự phản ứng theo góc khớp khi phát clip mới.
