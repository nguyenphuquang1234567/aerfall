# Veyra 4K · Nano Banana 3

Mở [Veyra-3D.html](Veyra-3D.html) trong Chrome. Trình xem chạy ngoại tuyến, dùng mesh của game và đưa 12 clip lên cùng bộ xương. Nút **Cận mặt**, **Ẩn mũ**, **Ẩn tóc**, **Sau lưng** và **Đuôi tóc** giúp kiểm tra từng vùng. Nhấn **A** để so hai texture ở cùng góc. Chọn T-pose để trở về tư thế gốc.

[Ảnh Gemini](Gemini.html) mở 10 ảnh trả về kèm đầu vào và biên nhận. Giữ cấu trúc thư mục của ZIP khi mở trang này. [Mặt trước/sau](result/face0.png), [tóc sáu góc](result/hair.png), [ngọn tóc](result/tips180.png) và [clip trong game](result/Veyra-motion.mp4) là các ảnh và video dựng trên mesh.

## Tệp dùng trong game

- [Veyra.glb](result/Veyra.glb) giữ mesh của `public/assets/veyra.glb` với 20.207 đỉnh, 31.548 tam giác, 75 xương và thuộc tính `_LINING`. Actor của game điều khiển chuyển động bằng JavaScript. Bản này không có clip nhúng.
- [Veyra.png](result/Veyra.png) là ảnh RGBA 4096 × 4096 nhúng trong GLB. Game đọc A làm bóng tiếp xúc. Mỗi mẫu alpha 2K được giữ nguyên trên một ô 2 × 2. Dùng [Veyra-BaseColor.png](result/Veyra-BaseColor.png) để xem RGB riêng.
- [Veyra-Animated.glb](result/Veyra-Animated.glb) giữ mesh của `work/veyra-2k/output/Veyra-Animated-2K.glb` với 20.477 đỉnh, 31.900 tam giác, 75 xương và 12 clip nhúng. Hai bản có cùng tư thế nghỉ và ma trận bind. Các mặt bổ sung ở ống tay của bản có clip giữ màu gốc của chính nó trên phần UV riêng. Dùng [Veyra-Animated.png](result/Veyra-Animated.png) nếu thay ảnh rời cho bản này.
- Mỗi GLB có tệp JSON cùng tên ghi mã SHA-256 đầu vào, đầu ra và từng buffer view giữ nguyên. Kiểm tra lại sau khi xuất bằng `test_veyra.py`.

## Cách dựng

`veyra.py` kiểm tra đúng hash, phân loại các mảnh mesh và UV, tách mắt và da, rồi căn từng mắt của một ảnh mặt chính diện 2K lên UV. Đóng băng toàn bộ mặt trước các lượt tóc và trang phục. Các bảng sau dùng camera trực giao, render xám, màu hiện tại, độ sâu theo mét, pháp tuyến, vùng nhìn thấy và nhãn vật liệu. Mỗi lần gọi Gemini trả một bảng gồm 2 hoặc 4 góc chung 4K. Các góc mới nhìn thấy màu đã chiếu từ lượt trước.

`pipeline.py` dùng chung bộ dựng, công cụ gọi API, căn ảnh hai chiều và chiếu theo độ sâu của Nemi. Một lượt chỉ thay mẫu chưa khóa khi góc nhìn, độ sâu, vùng và màu đủ tin cậy. Giữ các đường viền vàng, biểu tượng và nếp gấp gốc ở vùng ảnh mới lệch. `finish.py` kiểm tra cả mặt trong của lớp tóc dài, nối màu theo vị trí 3D và phục hồi nét mảnh từ ảnh đã căn. `retouch.py` sửa hai mảng tóc hai bên vai. Nó chiếu lọn tóc rời thật lên bảng sửa để loại lọn trùng do Gemini vẽ lại.

`release.py` xuất 29 cặp cùng góc. Ảnh bên trái là gốc, bên phải là 4K. Kiểm tra trực quan cả các góc nghiêng, phía sau và dưới tóc. Một vài khe rất nhỏ ở đuôi lọn ngoài cùng có sẵn trên [mesh xám](../record/veyra/nb3/refs/tips180/clay.png). Dải nơ che một phần mặt ở góc nghiêng phía nơ. Không đổi topology hay di chuyển phụ kiện.

## Chạy lại

Từ thư mục gốc dự án hoặc thư mục gốc sau giải nén ZIP, dùng Python 3.12 và Node.js. Bản lưu ở `work/record/veyra/nb3` chứa đầu vào, ảnh gốc và biên nhận. Lệnh mặc định xác minh nội dung bằng SHA-256 và chạy lại không gọi API.

```sh
python3.12 -m venv .venv-veyra
. .venv-veyra/bin/activate
python -m pip install -r work/nemi-texture/requirements.txt
python work/veyra-texture/pipeline.py
python work/veyra-texture/test_veyra.py
```

Trong repo game có sẵn các gói npm, Chrome và FFmpeg, có thể chạy từng lệnh sau từ thư mục gốc. ZIP đi kèm trình xem đã dựng sẵn và phần chạy lại texture. Mã nguồn game nằm ở repo chính.

```sh
node work/veyra-texture/build-viewer.mjs
node work/veyra-texture/check-viewer.mjs
node work/veyra-texture/game.mjs --video
python work/veyra-texture/bundle.py
node work/veyra-texture/live.mjs
```

Server thử nghiệm trên cổng 5239 cấp GLB mới cho [Boss Rift](http://127.0.0.1:5239/?mode=veyra) và [Vesperport](http://127.0.0.1:5239/?mode=vesperport). Bản chạy game mặc định và tệp gốc giữ nguyên. Clip dài 6 giây, 30 fps, camera xoay quanh Veyra trong trận khi dùng Splinter Hex. Các ảnh game ghép đôi dùng cùng thời điểm, camera và shader.

## Tạo lượt mới có tính phí

Đặt `GEMINI_API_KEY` qua môi trường và dùng thư mục mới. Lệnh sau gửi các ảnh tham chiếu đến Google khi chưa có biên nhận. Không để khóa trong mã nguồn hay dòng lệnh. Kết quả lượt tùy chọn nằm ở `$TEXTURE_RUN/result`.

```sh
export TEXTURE_RUN="$PWD/work/record/veyra/lan-moi"
ALLOW_NB3=yes python work/veyra-texture/pipeline.py --generate
```

Dùng `--stop fringe` nếu cần duyệt trước phần mái. Các camera, mã vùng, điểm mắt và bước lọc tóc trùng được hiệu chỉnh cho Veyra hiện tại. Cần xem lại ảnh mới trước khi dùng vì Gemini có thể đổi nét và vị trí lọn tóc. Khi chuyển nhân vật, giữ bộ chiếu chung và thay phần hiệu chỉnh theo mesh.
