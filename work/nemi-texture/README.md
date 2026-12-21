# Nemi • Nano Banana 3

Mở [review.html](review.html) trực tiếp trong trình duyệt. Kéo vạch sang trái để xem bản mới, sang phải để xem bản cũ. Tất cả ảnh ghép đặt bản gốc bên trái. Xem [GLB](result/Nemi.glb), [base color 4096 × 4096](result/Nemi.png), [cận mặt](result/game-front.png), [8 hướng](result/Turnaround.png), [video trong game](result/Nemi-motion.mp4) và [ảnh trận đấu](result/gameplay.png).

Nguồn là `public/assets/nemi.glb` của game và minh họa `work/art/nemi.png`. Pipeline dùng tọa độ bind gốc. GLB xuất ra thay ảnh base color nhúng, kiểu MIME, vị trí và độ dài ảnh trong buffer. Sau khi đọc lại, chương trình so sánh toàn bộ buffer view ngoài ảnh theo từng byte và kiểm tra cấu trúc glTF. [Báo cáo](result/Nemi.json) ghi SHA-256. Bản gốc có 79.977 đỉnh, 27.256 tam giác, 66 xương, 0 clip nhúng. Chuyển động và biểu cảm do game điều khiển ở `src/folio/actor.js` và `src/rift/meshy-face.js`. Mở riêng GLB sẽ thấy tư thế nghỉ.

## Chạy lại

Đứng ở thư mục gốc repo hoặc thư mục Nemi-NB3 sau khi giải nén. Đã dùng Python 3.12, Node 22, OpenCV, Numba và SciPy. Nếu máy đã có môi trường ở `work/record/nemi/nb3/.venv`, có thể kích hoạt nó và chạy ba lệnh Python cuối. Với môi trường mới, dùng các lệnh sau.

```sh
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r work/nemi-texture/requirements.txt
source .venv/bin/activate
python work/nemi-texture/run.py --verify
python work/nemi-texture/run.py --replay
python work/nemi-texture/test_pipeline.py -v
```

Replay không cần API key. Nó xác minh 8 cặp yêu cầu và phản hồi, đầu vào, model, hash, camera và bố cục rồi bake lại từ các sheet đã lưu. Đường dẫn mặc định là `work/record/nemi/nb3` (gọi tắt là thư mục chạy). GLB và PNG mới nằm ở `release/`. Thư mục `work/nemi-texture/result/` giữ bản đã duyệt. Repo bỏ qua thư mục chạy trong Git. Bản ZIP có sẵn dữ liệu replay và một bản sao nguồn để giải nén riêng.

Muốn tạo lượt ảnh mới có tính phí, đặt `GEMINI_API_KEY` trong môi trường cục bộ, rồi chọn **thư mục mới**. Không đặt khóa vào code hay dòng lệnh.

```sh
TEXTURE_RUN=work/record/nemi/new-run ALLOW_NB3=yes python work/nemi-texture/run.py --generate
```

Lượt mới gửi ảnh tham chiếu và prompt tới Google. Mỗi giai đoạn chỉ gửi một yêu cầu. Nếu ảnh bị đổi tỉ lệ, mất mốc mặt hoặc lệch đăng ký quá xa thì chương trình dừng và giữ các phản hồi đã nhận. Kết quả tạo mới có thể khác ảnh đã duyệt. Không có vòng lặp yêu cầu trả phí tự động. Tám phản hồi hiện tại gồm 2 ảnh 2048² cho mặt và 6 sheet 4K cho 20 camera còn lại. Ảnh chính 4992 × 3328 chia hai ô, năm sheet sau 4096². Số lần gọi giảm nhờ ghép các ô cùng tỉ lệ, chi phí thực còn phụ thuộc kích thước và token đầu vào. Xem [tài liệu model](https://aistudio.google.com/docs/image-generation) và [bảng giá](https://aistudio.google.com/docs/pricing). Phản hồi gốc trong cache đời đầu có đuôi .png dù máy chủ trả JPEG. Giữ nguyên byte và tên để kiểm tra hash. Phần xuất bản dùng PNG thật.

## Thuật toán và nguồn nghiên cứu

1. `raster.py` dùng camera trực giao, gốc pixel ở tâm, tọa độ mét và z-buffer. Mỗi thư mục `refs/<camera>/` có camera.json, clay.png, design.png, depth.npy float32 (NaN ngoài hình, giá trị lớn gần máy hơn), depth.png để xem, normal.png trong hệ camera, visible.png, semantic.png chứa ID và regions.png tô màu. `nemi.py` tách đảo UV cùng các thành phần liên thông. Cùng vị trí 3D chỉ được ghép trong đồ thị phân tích.
2. `portrait.py` dùng một khuôn mặt chính diện, ẩn tóc và mũ ở lớp tham chiếu. Lượt thứ hai chỉ yêu cầu sửa mắt, kết quả lượt này là nguồn duy nhất cho khuôn mặt. Căn từng tròng mắt và miệng theo mốc 3D, kiểm tra độ sâu của các lớp mi, tròng và lòng trắng, khóa vùng mặt. `refs/canonical/final-plate.png` là ảnh tạo để chiếu. `release/Face.png` cho thấy kết quả thực trên mesh.
3. `sheets.py` kế thừa ý tưởng cập nhật tuần tự của [TEXTure](https://arxiv.org/abs/2302.01721) và tham chiếu đa góc của [ConTEXTure](https://arxiv.org/abs/2407.10558). Lần lượt xử lý trước/sau, tóc, hai bên, bốn góc chéo, mũ, rồi bốn vùng cần sửa được chọn từ 13 camera. Mỗi lần tạo sheet mới, render lại atlas tạm kèm bản xám và bản đồ bảo vệ. `sheets/*/layout.png` là đầu vào thực, `defects.json` lưu điểm từng góc ứng viên. Replay giữ nguyên góc đã chọn.
4. `fuse.py` theo dõi điểm Lucas–Kanade hai chiều, ước lượng affine bằng RANSAC và nội suy phần dịch chuyển dư. Giảm trọng số tại nơi trường biến dạng bị nén, kéo giãn hoặc lệch mạnh. Mỗi texel phải qua kiểm tra độ sâu, hướng pháp tuyến, nhãn vùng và màu hợp lệ. Bỏ mẫu ở góc quá xiên. Nguồn mới phải tốt hơn ít nhất 8%. Chỉ pha hai màu gần nhau ở vùng chuyển tiếp. Điểm từ 0,76 trở lên được bảo vệ khỏi các lượt chiếu sau. `registration.json` ghi độ dịch chuyển và sai số quang độ. Độ dịch chuyển khác sai số hình học sau căn.
5. Theo mục tiêu albedo có thể chiếu sáng lại của [Paint3D](https://arxiv.org/abs/2312.13913), prompt yêu cầu tránh bóng đổ có hướng. Giữ gradient tóc, sắc má và chi tiết mắt. `repair.py` chỉnh từng vùng của Nemi bằng mốc vật lý, ví dụ dải cam, cổ áo, nơ và huy hiệu. `consolidate.py` ghép cạnh hàn theo vị trí 3D cùng nhãn vật liệu, lấy ý tưởng từ [Let There Be Color!](https://download.mmag.hrz.tu-darmstadt.de/media/FB20/GCC/paper/Waechter-2014-LTB.pdf). Lan màu theo đảo tối đa 10 texel, chuyển dần về trung vị vật liệu ở vùng khuất sâu, mở rộng viền ngoài UV 4 texel để lọc mip. Không làm mờ toàn bộ atlas.
6. `qa.py` render cùng camera không đèn cho 8 góc toàn thân và 5 cận mặt. `compare/*-inspect.png` đánh dấu chỗ thiếu nguồn bằng xám và chỗ nghi lẫn màu bằng trắng. `coverage.json` ghi số mẫu trước sửa cục bộ cuối. Khoảng 79,8% có nguồn chiếu hoặc màu được gán theo vùng, 3,5% được bù từ cạnh và 16,7% dùng màu trung vị vật liệu. Những chỉ số này dùng để tìm lỗi. Cần xem tận mắt cả chuyển động và ánh sáng game.

Ở các lọn tóc khuất, `hair.py` lấy mẫu màu tóc trong không gian 3D, giảm ảnh hưởng của nét viền nằm sát ranh giới giữa các góc chiếu. Để kiểm tra gáy trong trình xem xoay, chạy `node work/nemi-texture/build-viewer.mjs` từ repo game, mở Nemi-3D.html rồi bấm **Gáy**.

## Kiểm tra bằng game

Trong repo đã có gói npm của game, Chrome và FFmpeg, chạy `node work/nemi-texture/game.mjs --video`. Nếu chọn lượt khác, đặt cùng biến TEXTURE_RUN. Script dùng Vite cục bộ và Playwright, chỉ thay phản hồi GLB của tab thử nghiệm. Nó vào trận Nemi, chụp camera gameplay, sau đó dùng điều khiển QA trong game để chụp hai bản tại cùng thời điểm, xoay camera theo đầu, kích hoạt phép và biểu cảm. Video H.264 dài 4,8 giây, 30 fps, không âm thanh. `game/validation.json` chứa thông số và lỗi. ZIP không đóng gói mã nguồn game. `python work/nemi-texture/package.py` sao chép bản mặc định đã duyệt sang result và tạo ZIP ngay trong thư mục chạy.

Giới hạn quan sát được gồm tóc lộ qua khe mũ ở phía sau, mảng tối chóp mũ theo góc sáng, đường ráp nhỏ ở cổ tay và viền mắt ở góc rất xiên. Khi nhắm mắt, mặt nạ biểu cảm của game làm nhạt một phần đuôi tóc mái. Các khe thuộc mesh, còn mặt nạ nằm trong shader hiện có. Giữ nguyên cả hai.

## Áp dụng cho nhân vật khác

`profile_run.py` tái sử dụng camera, sheet, API, căn ảnh, chiếu, khóa vùng, xử lý seam và xuất GLB. [example.json](example.json) là ví dụ cấu hình rút gọn trên Nemi. Pipeline chuyên biệt trong run.py có mốc mắt, tóc và trang phục riêng cho bản T3.

```sh
TEXTURE_SOURCE=public/assets/nemi.glb TEXTURE_RUN=work/record/nemi/preview-profile \
  python work/nemi-texture/profile_run.py work/nemi-texture/example.json prepare
```

- Đầu vào là GLB với một primitive tam giác có chỉ mục, một ảnh màu opaque nhúng, POSITION, NORMAL, TEXCOORD_0 trong [0,1], UV không chồng vùng khác vật liệu. Camera đo trong hệ tọa độ cục bộ của mesh, trục Y lên, hướng chính diện +Z. metersPerUnit chỉ đổi đơn vị trong bản sao dùng để chiếu.
- Thay uvLabels bằng đường dẫn PNG một kênh 8-bit, tương đối với file cấu hình. Mỗi texel trên đảo cần ID khác 0. Ví dụ dùng 1 da, 2 mắt, 3 tóc, 4 mũ, 5 dải cam, 6 trang sức, 7 váy, 8 vải ngà, 9 nơ, 10 tất, 11 giày, 12 viền vàng. rgbBounds đặt khoảng RGB chấp nhận cho từng ID.
- Trong mỗi stage, show lọc tam giác theo nhãn ở tâm, paint quy định vùng nào được nhận màu. Chọn đúng một camera cho stage có lock để tránh trộn mặt. Đặt tên khác nhau, các ô cùng kích thước, số camera chia hết cho columns. Chọn ratio khớp cả sheet.
- prepare xuất bản xem thử chưa gọi API. generate cần ALLOW_NB3=yes và GEMINI_API_KEY. replay xác minh các phản hồi của cùng profile. Khi thay mesh, nhãn hoặc camera hãy chọn thư mục chạy mới. Đã kiểm tra prepare và thử bake lại một sheet thực trên Nemi. Chưa đánh giá thẩm mỹ của profile trên nhân vật thứ hai.
