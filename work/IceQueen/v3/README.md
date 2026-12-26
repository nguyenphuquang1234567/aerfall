# Ice Queen v3

[Mở bản Blender](Ice%20Queen%20v3.blend) · [Xoay 360°](preview/Hair%20360.mp4) · [Gáy và vai](preview/Nape.png) · [Mặt cắt qua đầu](preview/Dome.png)

File mở ở góc nghiêng bên phải để thấy rõ tóc từ gáy xuống đuôi. Video đặt tóc riêng bên trái và nhân vật đã ghép bên phải, cùng góc máy. Màu trong ảnh lưới chỉ dùng để phân biệt các phần.

## Dáng tóc

Ở v2, phần đuôi bị đẩy về sau để né váy, khiến cả mảng tóc nghiêng chéo và mất độ cuộn. V3 chỉnh các đỉnh lưới theo từng vùng. Tóc rủ sát gáy rồi xòe qua vai. Từng lọn cong trở vào ở độ cao khác nhau để chừa chỗ cho váy. Trong Blender, ba nhóm đỉnh `Crown`, `Nape to shoulder` và `Lower curls` giúp chọn riêng từng vùng trên `Hair`.

[Meshy T3, v2 và v3 nhìn ngang](preview/Meshy.png) · [Hai bản đã ghép](preview/Profile.png) · [Lưới tóc ba góc](preview/Curls.png) · [Góc thấp và phía sau](preview/Face.png)

| Phép đo ở mép sau tóc | Meshy T3 | Blender v2 | Blender v3 |
|---|---:|---:|---:|
| Lệch ra sau từ gáy xuống vai | 3,0 mm | 49,2 mm | 4,9 mm |
| Cuộn về trước từ bụng lọn xuống gần ngọn | 108,1 mm | 28,0 mm | 109,2 mm |

Các số trên đo chênh lệch chiều sâu ở hai lát cắt ngang cố định cho mỗi đoạn, tương ứng các hàng 175 và 250, 500 và 640 trong hệ tọa độ ảnh tham chiếu. Tóc T3 được đặt cùng tỉ lệ chiều dài để so sánh. Số đo mô tả đường bao nhìn ngang. Độ dày ở vai và vị trí từng lọn vẫn khác bản tóc rời vì có đầu, tay áo và váy.

## Vòm và cổ

Mặt cắt dùng cùng tỉ lệ và cùng vị trí đầu. Đường xanh là tóc, đường cam là đầu và cổ. Khe đo thẳng lên đỉnh giảm từ 27,1 xuống 2,2 mm. Tia đo chếch ra sau và hướng lên 60° cho kết quả từ 37,1 xuống 2,2 mm. Phần trên của vòm phía sau có khe từ 0,8 đến 3,2 mm trên lưới tia đã đo. Các số này không áp dụng cho tóc mái và tóc rủ dưới gáy.

V3 giữ nguyên đầu và thân của v2. Tất cả 48 cặp đỉnh ở mép cổ khớp nhau, độ lệch lớn nhất là 0 mm. Chiều cao tính cả tóc ở bản này khoảng 1,672 m vì vòm được hạ sát sọ. Kích thước cơ thể không thay đổi.

## Tệp và kiểm tra

[Chân dung](preview/Portrait.png) · [Toàn thân](preview/Front.png) · [Mặt sau](preview/Rear.png)

| Phần | Số mặt bốn cạnh |
|---|---:|
| [Tóc](parts/Hair.obj) | 15.000 |
| [Đầu](parts/Head.obj) | 15.000 |
| [Thân](parts/Body.obj) | 15.000 |

Ba OBJ dùng chung gốc tọa độ, đơn vị mét, trục Y hướng lên và +Z hướng về trước. Giữ pháp tuyến có sẵn khi nhập. Có thể dùng riêng Hair.obj của v3 với Head.obj và Body.obj của v2. Tóc được chỉnh từ lần tạo Meshy T3 ban đầu.

Đã mở lại bản Blender và nhập lại ba OBJ. Không phát hiện tóc xuyên đầu hay thân trong tư thế T. Từng phần vẫn có lớp chi tiết tự giao và mép hở. Mẫu chưa có UV, texture hoặc rig. Video quay quanh mẫu tĩnh, chưa kiểm tra biến dạng khi cử động.

[Số đo](qa/fit.json) · [Kiểm tra Blender](qa/validation.json) · [Nhập lại OBJ](qa/obj_import.json) · [Mép cổ](qa/obj_seam.json) · [Lưới toàn thân](qa/review/wire.png)
