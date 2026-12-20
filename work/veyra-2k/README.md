# Veyra · Texture 2K

Mở [Veyra.html](output/Veyra.html) để xoay nhân vật, xem cận mặt, đổi texture hoặc chạy 12 clip từ bản rig gốc. File có sẵn model và ảnh, dùng được ngoại tuyến trên trình duyệt hỗ trợ WebGL 2. Chế độ màu hiển thị trực tiếp Base Color, không cộng ánh sáng của màn chơi.

[So sánh với tranh gốc](qa/Compare.png) · [Cận cảnh trước và sau](qa/Details.png) · [48 góc không màu](qa/Clay-48.png)

Cả bốn GLB đã [bo mượt tóc mái và hai lọn ôm mặt](qa/Fringe.png). Để thấy đường cong mới, dùng GLB trong output. File PNG chỉ chứa màu và đường viền.

## Chọn file

| File | Dùng khi nào |
| --- | --- |
| [Veyra-BaseColor-2K.png](output/Veyra-BaseColor-2K.png) | Thay ảnh màu trên UV gốc. PNG RGB, sRGB, 2048 × 2048. Trong Blender, nối Color vào Base Color và chọn UV hiện có. |
| [Veyra-Base-2K.glb](output/Veyra-Base-2K.glb) | Mở bản tĩnh của veyra-base.glb đã nhúng texture mới. |
| [Veyra-Rig-2K.glb](output/Veyra-Rig-2K.glb) | Bản dùng trong Boss Rift và Vesperport, có 75 khớp và 1 vật liệu. Shader trong game lấy màu lót tím từ thuộc tính `_LINING` ở mặt trong tà áo. |
| [Veyra-Animated-2K.glb](output/Veyra-Animated-2K.glb) | Giữ UV, rig và 12 clip của Veyra-Animated.glb. |
| [Veyra-Violet-2K.glb](output/Veyra-Violet-2K.glb) | Xem mặt trong tà áo tím như tranh. Có 12 clip, 3 vật liệu và thêm 3.870 tam giác hướng vào trong. |

Trên mesh gốc, hai mặt tà áo dùng chung UV. Thay riêng PNG sẽ giữ mặt trong cùng màu với mặt ngoài. Bản Violet dùng màu đỉnh cho lớp lót và chỉ vẽ mặt trước của mỗi lớp. Nếu viết shader riêng, giữ vertex colors và culling theo từng vật liệu. Lớp lót và mặt ngoài dùng chung vị trí và trọng số xương.

## Nguồn và cách làm

- Ảnh gốc là [veyra-reference.png](../art/veyra-reference.png). Blender 5.3 chụp [veyra-base.glb](../meshy/veyra/veyra-base.glb) ở tư thế T, gỡ toàn bộ vật liệu trong phiên tạm và làm mượt pháp tuyến bản chụp. Có 16 hướng cách nhau 22,5° ở ba góc nâng 0°, +28° và −24°. [Thư mục clay](clay/) chứa 48 PNG vuông 2048 px và [ma trận camera](clay/cameras.json).
- Sáu lần gọi [Gemini Nano Banana 3](https://aistudio.google.com/docs/models/gemini-nano-banana-3) tạo sáu ảnh màu 2K. Mỗi lần dùng ảnh chính diện gốc, bảng 48 góc cùng một góc clay và mask riêng. Năm lượt sau còn có ảnh màu chính diện. Thư mục [nano](nano/) chứa ảnh trả về và JSON ghi model, prompt, thông số và mã kiểm tra file.
- Chương trình trong [src](src/) chiếu ảnh màu lên các tam giác nhìn thấy được từ từng camera, xử lý các nhóm bề mặt và bake vào UV gốc. Vùng mắt và miệng lấy trực tiếp từ tranh. Hai [chân mày](qa/Brows.png) được vẽ lại theo nét gốc để bỏ phần tóc mái in lên da. Đai mũ, viền, khóa và một số phần bị che được hiệu chỉnh theo hình học. Màu được mở rộng ra ngoài rìa các mảnh UV để tránh lộ đường đen khi thu nhỏ.
- Tranh chỉ cho biết góc trước. Mặt sau và những phần bị che là phần suy diễn. Mái được bo theo đường cong với hai lượt chia nhỏ lưới dọc viền trong [fringe.py](src/fringe.py). Hình dáng nón, tay và móc trăng phụ thuộc vào mesh gốc.

## Kiểm tra

[Ảnh so sánh mắt](qa/Eyes.png) ghi lại bước bỏ nét tóc xiên trước khi bo mái. Khi kiểm tra lại sau khi bo, hai vùng tròng mắt 44 × 42 px tại (498, 455) và (672, 455) khớp từng pixel với bản trước ở [góc Cận mặt](output/playwright/portrait.png). Hai vùng UV chứa mắt và mi giữ nguyên màu.

| So với tranh ở góc chính diện | Sai lệch màu trung bình mỗi kênh trên thang 0–255 |
| --- | ---: |
| Cũ 4K | 33,32 |
| Mới 2K, UV gốc | 21,85 |
| Mới 2K, có lót tím | 20,13 |

Các ảnh được căn giữa và đưa về cùng chiều cao nhân vật 1.300 px. Phép đo lấy trung bình độ lệch tuyệt đối của ba kênh sRGB trên 396.912 pixel chung sau khi loại nền gần trắng. Giá trị nhỏ hơn cho biết màu khớp hơn ở góc trước. Hình dáng và vị trí chi tiết cũng ảnh hưởng đến kết quả. Xem [dữ liệu và mã kiểm tra](qa/verification.json).

- [Khronos glTF Validator](qa/glTF.json) ghi nhận 0 lỗi định dạng trên cả bốn GLB. Các bản có rig giữ cảnh báo node chứa skinned mesh nằm dưới một node cha như file nguồn.
- Blender đo bản rig khoảng 1,550 × 0,710 × 1,960 m, 1 mesh, 31.548 tam giác, đủ trọng số xương. Phần tóc tăng 2.970 tam giác. Cả cụm tóc mái theo xương đầu.
- [Mesh gốc](qa/check-original.json) và [bản rig 2K](qa/check-rig.json) có cùng 5 lỗi trong kiểm tra hình học của Blender. Có 20 cạnh có thứ tự đỉnh không nhất quán, 13 cặp tam giác có nguy cơ chồng mặt và ba chi tiết rời ở móc mũ cùng hai bàn tay. Ngoài ra có 14 cạnh không đa tạp, 27 cặp mặt áp lưng và hai phần nhỏ nằm bên trong. Giữ các đặc điểm này để tương thích với rig nguồn. [Bản Violet](qa/check-violet.json) có 35.418 tam giác. Lớp lót cố ý dùng mặt đảo chiều, có đỉnh và UV trùng với tà áo ngoài.
- Đã kiểm tra viewer bằng Chrome với Playwright ở khung desktop và khung 390 × 844, thử đổi chế độ và chọn lần lượt 12 clip. [Ảnh kiểm tra](output/playwright/) ghi lại một số thời điểm. Đã kiểm tra [cảnh mở đầu Boss Rift](qa/InGame-Boss.png) và [Veyra thi triển phép ở Vesperport](qa/InGame-Sandbox.png) cùng hai bản HTML ngoại tuyến.

## Dựng lại trên máy này

Chạy `bash src/rebuild.sh` từ thư mục này để bake lại bằng sáu ảnh đã lưu và [rig gốc](../meshy/veyra/editable/Veyra-Fitted.glb). Script cần Python với NumPy và SciPy, trình biên dịch C++17, libpng và jpeg-turbo ở Homebrew arm64, cùng các gói Node của dự án. Script ghi bản xuất trong output và không gọi API.

Để cập nhật game sau khi bake, chạy các lệnh sau từ thư mục gốc dự án.

```sh
cp work/veyra-2k/output/Veyra-Rig-2K.glb public/assets/veyra.glb
npm run offline
node work/standalone.mjs --sandbox
```

Để chụp lại, dùng Blender ở chế độ nền với `src/shoot.py -- clay`. Script bỏ qua ảnh đã có nếu không truyền chỉ số góc. `bash src/prepare.sh` tạo bảng 48 góc và các mask. `src/paint.mjs` là bước riêng có thể phát sinh phí API khi chạy với chỉ số góc chưa có ảnh. Khóa chỉ được đọc từ biến môi trường.
