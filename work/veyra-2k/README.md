# Veyra · Texture 2K

Mở [Veyra.html](output/Veyra.html) để xoay nhân vật, xem cận mặt, đổi texture hoặc chạy 12 clip từ bản rig gốc. File có sẵn model và ảnh, dùng được ngoại tuyến trên trình duyệt hỗ trợ WebGL 2. Chế độ màu hiển thị trực tiếp Base Color, không cộng ánh sáng của màn chơi.

[Cận mái trước và sau](qa/Fringe-Closeup.png) · [So ba góc](qa/Fringe-Before-After.png) · [Trong Vesperport](qa/Fringe-InGame.png) · [48 góc của đầu](qa/Fringe-Review-48.png)

[Dáng mái](src/fringe.py) có đuôi cong, ngắn hơn và hai lọn bo vào má. [Nét tóc, vùng sáng và bóng](src/fringe-color.hpp) được dựng lại theo ảnh Nano chính diện rồi bake vào hai mảnh UV của mái. Viền đi theo bề mặt 3D để tránh in nét chân mày lên tóc. Lần sửa này đổi 21.108 pixel trên tóc và 11.831 pixel đệm. Bản game giữ 31.548 tam giác, toàn bộ UV, trọng số xương, clip và kênh alpha. Màu trên da trán, mắt và tóc dài giữ nguyên.

[Mặt trong tóc sau lưng trước và sau khi sửa](qa/Veyra-Inner-Hair.png) · [48 góc trên rig](qa/LongHair-48.png)

Trong chế độ **2K · Lót tím**, nhìn từ phía trước và xoay nhẹ lên xuống để kiểm tra tóc hai bên thắt lưng. Mặt trong dùng màu trên UV cố định. Các nét tóc khuất sau áo choàng được nối theo lọn dựa trên ảnh 00. Bước chiếu theo camera bỏ qua mặt trong để viền áo và thắt lưng không in lên tóc. Bóng dưới vành mũ được làm mềm theo độ nghiêng của mũ. Trong game, kênh alpha của ảnh màu trên vật liệu đục điều chỉnh cường độ bóng tiếp xúc ở hai vùng tóc này.

[Hai tay trước và sau](qa/Arms-Before-After.png) · [Cận cảnh hai tay trong Vesperport](qa/Arms-InGame.png)

[Phần sửa tay](src/arms.hpp) nối viền vai và cổ tay theo tọa độ 3D. Bóng giữa các ngón theo bề mặt bàn tay, dùng bảng màu da đo từ 48 ảnh Nano. Khi xoay, hai góc 04 và 12 giữ màu đã bake trên tay để nét vẽ của ảnh chụp ngang không in lên ngón tay. Bản game giữ nguyên mesh 31.548 tam giác. Chỉ màu ở tay, vai, tay áo và vùng đệm UV thay đổi.

[So sánh với tranh gốc](qa/Compare.png) · [Cận cảnh trước và sau](qa/Details.png) · [48 góc không màu](qa/Clay-48.png)

[Tóc dài trước và sau](qa/LongHair-Pair.png) · [Đối chiếu với Nano](qa/LongHair-Compare.png) · [Ba góc trong Vesperport](qa/LongHair-InGame.png)

[Lưng áo trước và sau](qa/Coat-Before-After.png) · [Kiểm tra khi ẩn tóc và tay áo](qa/Coat-Layers.png) · [Cận cảnh trong game](qa/Coat-InGame.png)

[48 ảnh Nano](qa/LongHair-Nano48.png) · [48 góc của rig mới](qa/LongHair-48.png) · [Hai bên và sau gáy](qa/LongHair.png)

[So mái ở lần chỉnh trước với ảnh Nano chính diện](qa/Fringe-Nano.png). Dùng GLB trong output để thấy dáng mới. PNG chỉ chứa màu và đường viền.

[Ảnh Nano chính diện 2K](reference/Nano-Front-2K.jpg) · [48 góc ở bước sửa mái](qa/Fringe-48.png) · [Bước bo mái ban đầu](qa/Fringe.png)

[Mi mắt trước và sau](qa/Eyelashes.png) · [Cận mặt trong Vesperport](qa/InGame-Eyes.png)

## Chọn file

| File | Dùng khi nào |
| --- | --- |
| [Veyra-BaseColor-2K.png](output/Veyra-BaseColor-2K.png) | Thay ảnh màu trên UV gốc. PNG RGB, sRGB, 2048 × 2048. Trong Blender, nối Color vào Base Color và chọn UV hiện có. |
| [Veyra-Base-2K.glb](output/Veyra-Base-2K.glb) | Mở bản tĩnh của veyra-base.glb đã nhúng texture mới. |
| [Veyra-Rig-2K.glb](output/Veyra-Rig-2K.glb) | Bản rig 75 khớp có thêm lớp lót tay áo và dữ liệu chiếu 48 góc. Boss Rift và Vesperport dùng bản nhẹ trong public/assets/veyra.glb. Shader trong game lấy màu lót tím từ thuộc tính `_LINING` ở mặt trong tà áo. |
| [Veyra-Animated-2K.glb](output/Veyra-Animated-2K.glb) | Giữ UV, rig và 12 clip của Veyra-Animated.glb. |
| [Veyra-Violet-2K.glb](output/Veyra-Violet-2K.glb) | Xem mặt trong tà áo tím như tranh. Có 12 clip, 3 vật liệu và thêm 3.870 tam giác hướng vào trong. |

Trên mesh gốc, hai mặt tà áo dùng chung UV. Thay riêng PNG sẽ giữ mặt trong cùng màu với mặt ngoài. Bản Violet dùng màu đỉnh cho lớp lót và chỉ vẽ mặt trước của mỗi lớp. Nếu viết shader riêng, giữ vertex colors và culling theo từng vật liệu. Lớp lót và mặt ngoài dùng chung vị trí và trọng số xương.

## Nguồn và cách làm

- Ảnh gốc là [veyra-reference.png](../art/veyra-reference.png). Blender 5.3 chụp [veyra-base.glb](../meshy/veyra/veyra-base.glb) ở tư thế T, gỡ toàn bộ vật liệu trong phiên tạm và làm mượt pháp tuyến bản chụp. Có 16 hướng cách nhau 22,5° ở ba góc nâng 0°, +28° và −24°. [Thư mục clay](clay/) chứa 48 PNG vuông 2048 px và [ma trận camera](clay/cameras.json).
- Bản 2K ban đầu dùng sáu lần gọi [Gemini Nano Banana 3](https://aistudio.google.com/docs/models/gemini-nano-banana-3) tạo sáu ảnh màu 2K. Mỗi lần dùng ảnh chính diện gốc, bảng 48 góc cùng một góc clay và mask riêng. Năm lượt sau còn có ảnh màu chính diện. Thư mục [nano](nano/) chứa ảnh trả về và JSON ghi model, prompt, thông số và mã kiểm tra file.
- Chương trình trong [src](src/) chiếu ảnh màu lên các tam giác nhìn thấy được từ từng camera, xử lý các nhóm bề mặt và bake vào UV gốc. Tròng mắt và miệng lấy từ tranh. Hai [chân mày](qa/Brows.png) được vẽ lại theo nét gốc để bỏ phần tóc mái in lên da. Các đường cong trong [paint.cpp](src/paint.cpp) dựng cung mi trên, đuôi mi và đường gấp mí theo [ảnh mẫu](qa/Eyelashes.png), rồi giảm độ sắc ở viền sáng quanh mi. Đai mũ, viền, khóa và một số phần bị che được hiệu chỉnh theo hình học. Màu được mở rộng ra ngoài rìa các mảnh UV để tránh lộ đường đen khi thu nhỏ.
- [Ảnh chính diện 00](reference/Nano-Front-2K.jpg) định hướng dáng tóc mái. [fringe.py](src/fringe.py) căn viền, giữ khoảng hở trên trán và chia nhỏ lưới hai lượt. [fringe.hpp](src/fringe.hpp) đọc hình học đã uốn. Mái dùng 6 × 6 mẫu cho mỗi pixel khi xác định vùng UV, các phần khác dùng 3 × 3.
- Ảnh chính diện chỉ cho biết dáng ở góc trước. Độ sâu của lọn dựa trên lưới 3D, có chỉnh ở thái dương và ngọn tóc. Hình dáng nón, tay và móc trăng phụ thuộc vào mesh gốc.
- Toàn bộ tóc, kể cả mái, dùng [48 ảnh Nano 2K](reference/hair48.json) từ nhánh `retexture`, commit `cab559e6`. Mỗi yêu cầu của bộ ảnh này có một ảnh xám, bảng 48 góc xám và prompt. [Bước chiếu](src/locks-project.cpp) kiểm tra độ sâu từng góc, căn đường biên theo [độ lệch camera](reference/hair-camera-offsets.bin.gz) rồi phân bố RGB của mẫu ảnh lên các pixel UV lân cận cùng mảnh. [Bước chọn màu](src/locks.cpp) ưu tiên giữ từng mảng từ cùng camera, lọc vùng lệch và nối viền bằng mẫu lấy từ Nano. Góc 40 cho thấy phần tóc bị mũ che ở góc 08. Phần mái khuất dưới vành mũ lấy tiếp màu bóng từ các cột tương ứng của ảnh 00.
- [Lưng áo và dây đai](src/outfit.hpp) dùng ảnh 05 và 11 cho các nếp vải và đai da, ảnh 08 cho phần vạt dưới đuôi tóc. Mỗi dải được căn theo bề mặt riêng. Ở đoạn dây đai chìm vào vạt áo, phần nối tiếp được chiếu lên vải bên dưới. Các vùng bị che là phần phục dựng từ mẫu cùng chất liệu.

## Kiểm tra

[Ảnh so sánh mắt](qa/Eyes.png) ghi lại bước bỏ nét tóc xiên trước khi bo mái. Ở lần chỉnh mi sau đó, 2.418 pixel thay đổi trên texture 2048 × 2048, đều nằm ở hai vùng quanh mắt. Ở bước sửa mi, bốn file GLB giữ nguyên hình học, UV, trọng số xương và các clip có sẵn. [Ảnh cận mặt trong game](qa/InGame-Eyes.png) dùng camera kiểm tra đặt gần mặt ở Vesperport.

Ở lần đổi mái đầu tiên sau khi sửa mi, 28.450 pixel tóc thay đổi trên các mảnh UV có bề mặt, các vùng ngoài tóc giữ nguyên. Sau lần bo đuôi mái mới nhất, Blender không phát hiện tam giác của mái cắt da hoặc tự cắt nhau trong tư thế nghỉ. Các giao điểm sẵn có với mũ và lớp tóc bên trong vẫn giữ nguyên. Bảng 48 góc chụp bản rig ở ba độ cao, nhiều góc bị vành mũ che.

Ở lần sửa tóc và lưng áo, 437.069 pixel tóc, 396.545 pixel ở các mảnh trang phục và 392.944 pixel đệm ngoài UV đổi màu. So từng pixel trên 53.036 pixel UV mặt và 1.478.263 pixel UV khác ngoài các nhóm trên không thấy thay đổi. Cả bốn GLB giữ nguyên dữ liệu ngoài ảnh màu. [Khe nhỏ giữa hai lọn tóc](qa/Coat-Geometry.png) xuất hiện cả trên lưới xám. Trong bảng đối chiếu, camera sau của rig nhìn từ dưới lên 6° để thấy gáy, ảnh Nano nhìn ngang.

Trong 440.684 pixel UV tóc, 342.086 pixel có camera nguồn được chọn. Trong số đó, 156.713 pixel giữ đúng RGB của mẫu sau khi chiếu, các pixel còn lại có lọc hoặc ghép biên. 44.893 pixel lấy mẫu viền hoặc bóng từ vùng tương ứng và 53.705 pixel được lấp ở phần thiếu dữ liệu. Cả 48 ảnh đều có mẫu được chọn và mẫu giữ nguyên RGB. Xem số liệu `longHair.views` trong [báo cáo](qa/verification.json).

So màu tóc dài trên ảnh Blender 2048 px với ảnh Nano theo cùng tọa độ ảnh, sai lệch trung bình mỗi kênh giảm từ 20,10 xuống 16,52 ở góc 90°, từ 14,99 xuống 11,03 ở góc 180° và từ 21,10 xuống 17,85 ở góc 270°. Phép đo lấy vùng tóc dài nhìn thấy trên lưới, không tính mái và không căn lại ảnh Nano sau khi render. Khác biệt về đường bao và vị trí lọn cũng ảnh hưởng đến số đo.

| So với tranh ở góc chính diện | Sai lệch màu trung bình mỗi kênh trên thang 0–255 |
| --- | ---: |
| Cũ 4K | 33,305 |
| Mới 2K, UV gốc | 22,184 |
| Mới 2K, có lót tím | 20,444 |

Các ảnh được căn giữa và đưa về cùng chiều cao nhân vật 1.300 px. Phép đo lấy trung bình độ lệch tuyệt đối của ba kênh sRGB trên 396.865 pixel chung sau khi loại nền gần trắng. Giá trị nhỏ hơn cho biết màu khớp hơn ở góc trước. Hình dáng và vị trí chi tiết cũng ảnh hưởng đến kết quả. Xem [dữ liệu, số mẫu từng góc và mã kiểm tra](qa/verification.json).

- [Khronos glTF Validator](qa/glTF.json) ghi nhận 0 lỗi định dạng trên cả bốn GLB. Các bản có rig giữ cảnh báo node chứa skinned mesh nằm dưới một node cha như file nguồn.
- [Rig 2K](qa/check-rig.json) có 31.900 tam giác, đủ trọng số xương. [Bản Violet](qa/check-violet.json) có 35.770 tam giác do thêm lớp lót tà áo. Hai bản có 20 cạnh không nhất quán về hướng mặt, 13 cặp tam giác chồng mặt và chi tiết rời trên mũ như [mesh gốc](qa/check-original.json). Blender cũng báo 14 cạnh không đa tạp, các mặt áp lưng và hai chi tiết nằm bên trong. Bản Violet dùng chung UV và vị trí đỉnh ở hai mặt lớp lót. Bước sửa tay giữ nguyên hình học, UV và các clip.
- Đã kiểm tra viewer bằng Chrome với Playwright ở khung desktop và khung 390 × 844, thử đổi chế độ và chọn lần lượt 12 clip. [Ảnh kiểm tra](output/playwright/) ghi lại một số thời điểm. Đã kiểm tra [cảnh mở đầu Boss Rift](qa/InGame-Boss.png) và [Veyra thi triển phép ở Vesperport](qa/InGame-Sandbox.png) cùng hai bản HTML ngoại tuyến.

## Dựng lại trên máy này

Để thử riêng phần mái, chạy `bash src/stage-fringe.sh` trong thư mục này. Script dùng bốn GLB và PNG trong `output/` cùng GLB hiện tại của game, lưu các bản thử ở `bake/soft-fringe/staged/`. So sánh các góc trước khi thay file tương ứng trong `output/` và `../../public/assets/`. Chạy lại `node src/pack.mjs` và `node src/pack-splats.mjs` để cập nhật hai viewer.

Chạy `bash src/rebuild.sh` từ thư mục này để bake lại bằng sáu ảnh ban đầu cho phần thân, bộ 48 ảnh Nano cho tóc và lưng áo cùng [rig gốc](../meshy/veyra/editable/Veyra-Fitted.glb). [Script lấy ảnh](src/hair-sources.mjs) kiểm tra SHA-256 và lấy ảnh còn thiếu từ commit `cab559e6` qua `git show` vào `bake/hair48/`. Giữ commit này hoặc bản sao 48 JPEG trong thư mục đó. Script cần Python với NumPy và SciPy, trình biên dịch C++17, libpng và jpeg-turbo ở Homebrew arm64, cùng các gói Node của dự án. Script ghi bản xuất trong output và không gọi API.

Chạy `node src/review-hair.mjs` sau khi bake để chụp lại 48 góc trên rig bằng Chrome và Playwright. Ảnh riêng nằm trong `bake/hair48/rig-*.png`. Bảng tổng hợp ở `qa/LongHair-48.png`. Sau khi cập nhật ảnh Blender và viewer, chạy `node src/review.mjs` để kiểm tra đầu vào, số mẫu của từng góc và các file xuất.

Để cập nhật tay và vùng tóc đã sửa trên bản game nhẹ rồi đóng gói lại viewer sau khi bake, chạy các lệnh sau từ thư mục gốc dự án.

```sh
node work/veyra-2k/src/game-arms.mjs
node work/veyra-2k/src/pack.mjs
npm run offline
node work/standalone.mjs --sandbox
```

Để chụp lại, dùng Blender ở chế độ nền với `src/shoot.py -- clay`. Script bỏ qua ảnh đã có nếu không truyền chỉ số góc. `bash src/prepare.sh` tạo bảng 48 góc và các mask. `src/paint.mjs` là bước riêng có thể phát sinh phí API khi chạy với chỉ số góc chưa có ảnh. Khóa chỉ được đọc từ biến môi trường.
