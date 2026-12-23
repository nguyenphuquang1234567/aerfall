# Kurome · The Velvet Wake

[Vào Kurome](http://127.0.0.1:5177/?mode=kurome) · [Kingdom of the Dead](../../Aerfall-Kurome-Kingdom-of-the-Dead.mp4) · [Cảm ứng giả lập](../../Aerfall-Kurome-Kingdom-of-the-Dead-Mobile.mp4) · [Các nhịp giao chiến](kingdom.jpg) · [Bốn mẫu 3D](kingdom-models.jpg)

Trong Sweet Madness, Kurome hạ Yatsufusa, ăn một chiếc bánh rồi lao vào chém bảy nhát. Tám bạn nhảy trong vũ hội gợi tám linh hồn trong kiếm. Trong Kingdom of the Dead, chỉ một cử động của lưỡi kiếm cũng đủ khiến cả vương quốc quỳ gối.

## VFX · Sweet Madness và Three Before Me

[Chơi Three Before Me offline](../../Aerfall-Kurome-Three-Before-Me.html) · [Xem đủ bốn nhịp](../../Aerfall-Kurome-Three-Before-Me-All.mp4) · [Cảm ứng giả lập](../../Aerfall-Kurome-Three-Before-Me-Touch.mp4) · [Cũ bên trái, mới bên phải](three-before-me.jpg) · [Ảnh lưu của hai chiêu ở bản trước](signatures.jpg)

Kurome cắm kiếm, kéo ba tử thi lên bằng chỉ đỏ rồi thu cả ba sợi về tay cầm kiếm. Mỗi con rối có một bàn tay sứ riêng. Dây căng lên trước khi vũ khí vung tới. Nhìn xem bàn tay nào đang khép ngón là biết tử thi nào sắp đánh.

Các mốc tính từ lúc bắt đầu chiêu theo đồng hồ chiến đấu. Video giữ cả khoảng khựng khi đòn trúng.

| Nhịp | [Sweet Madness](../../Aerfall-Kurome-Sweet-Madness-VFX.mp4) | [Three Before Me](../../Aerfall-Kurome-Three-Before-Me-All.mp4) |
| --- | --- | --- |
| Lấy đà | 0,36–1,14 giây. Chỉ vàng cuốn vào chiếc bánh trên tay trái. Khi Kurome cắn, bụi sáng chuyển sang bám theo môi. | 0,13–0,46 giây. Mũi Yatsufusa bắt sáng rồi cắm xuống sàn, tách ra ba đường chỉ. |
| Triệu hồi | 1,14–1,88 giây. Hoa bỉ ngạn cuộn cánh sau đầu, bướm vỗ cánh, mắt bắt sáng theo nhịp tim. | 0,59 / 0,81 / 1,04 giây. Ba tử thi trồi lên. Ngón sứ móc chỉ vào hai cổ tay và đỉnh đầu từng lính. |
| Tấn công | 1,88–4,71 giây. Từ cụm hoa trên sàn, Kurome lao vào sáu nhát chém. Tia sáng bật ra ở điểm chạm. | 1,76 / 2,55 / 3,36 giây. Thương đâm thẳng, lưỡi hái quét ngang, rìu bổ dọc. Sau mỗi nhịp, dây đứt và một bàn tay tan thành cánh hoa. |
| Kết đòn | 5,43–5,58 giây. Kurome giữ thế rồi chém nhát bảy. Khi trúng, hoa và bướm bung ra từ vị trí đối thủ. | 3,46–4,115 giây. Chỉ cuộn về chuôi kiếm. 4,34 giây. Kurome chém chéo, chỉ lóe tại chỗ trúng. |
| Hạ màn | Hoa và bướm tan trước 7,24 giây. Hết chiêu ở 7,84 giây. | Cánh hoa tản hai bên khi trúng hoặc đỡ. Khi né, vài cánh lướt dọc đường chém hụt. Lúc 5,46 giây phần hiệu ứng mới đã ngừng vẽ. Chiêu kết thúc ở 5,48 giây. |

[Hoa và bướm](../../src/kurome/lycoris.js) trong Sweet Madness giữ màu đỏ son và nhụy vàng. [Bàn tay sứ](../../src/kurome/puppetHands.js) của Three Before Me dùng một mẫu 3D, mỗi bàn tay có 15 khớp ngón và một lòng bàn tay. Viền sơn đen đỏ, thân đỏ thẫm và lõi trắng ngà là ba mức sáng của [chỉ và lụa](../../src/kurome/filigree.js). [Cánh hoa](../../src/kurome/salvo.js) cong, có nếp gấp và xoay trên ba trục. Tay, chỉ và cánh hoa dùng tối đa ba lượt vẽ. Ngắt chiêu sẽ ẩn cả ba và xóa đường chỉ.

[Bộ dựng hình](../../src/renderer.js) dùng lại độ sâu của cảnh đặc, bản đồ nhiễu 128 × 128, HDR half-float và bloom từ 1,05 đến 1,55 với cường độ 0,34. Hiệu ứng va chạm chỉ nhấn vết chém khi trúng trực diện. Không thêm đèn điểm, ảnh hay lượt xử lý toàn màn hình. Desktop dùng MSAA 2×. Trên cảm ứng, game bỏ MSAA, giảm số đoạn mỗi sợi từ 26 xuống 16 và giảm số cánh ở nhát chốt từ 92 xuống 36. Chế độ giảm chuyển động cũng giảm biên độ lắc tay, thu hẹp quỹ đạo cánh hoa và bỏ méo hình của chiêu.

[Ảnh đối chiếu](three-before-me.jpg) chụp cùng vị trí và góc máy ở 1,43 / 3,84 / 4,34 giây. Ở giây 1,43, độ sáng trung bình một mảng sàn bên trái tăng từ 25 lên 103 trên thang 255. Ở giây 4,06, con số tăng từ 8 lên 104. Phép đo dùng trọng số Rec. 709 trên ảnh JPEG thu về 420 × 236, vùng 36 × 14 pixel bắt đầu tại (38, 151). Số đo chỉ áp dụng cho mảng sàn đó.

Bản ghi trước của Sweet Madness có [video hai chiêu](../../Aerfall-Kurome-VFX.mp4), [bản chậm 0,5×](../../Aerfall-Kurome-VFX-Slow.mp4) và [bản cảm ứng](../../Aerfall-Kurome-VFX-Touch.mp4). Các clip lưu này vẫn dùng hiệu ứng cũ cho Three Before Me.

Với Vite ở cổng 5177, [bài kiểm tra hình](signatures.mjs) chụp 27 mốc mỗi chiêu, kiểm tra vị trí đầu dây so với khớp thực, độ sáng sàn, số lượt vẽ, tính lặp lại khi giữ khung và dọn hiệu ứng khi ngắt chiêu. Ảnh và số liệu nằm trong `work/record/duovfx`.

```sh
CAST=retainers node qa/kurome/signatures.mjs threads-final
node qa/kurome/signatures.mjs threads-both
NOBLOOM=1 node qa/kurome/signatures.mjs threads-no-bloom
TOUCH=1 QUIET=1 NOBLOOM=1 CAST=retainers node qa/kurome/signatures.mjs threads-touch
```

## The Ivory Centipede và Room for One

[Chơi The Ivory Centipede](../../Aerfall-Kurome-Ivory-Centipede.html) · [Chơi Room for One](../../Aerfall-Kurome-Room-for-One.html) · [Xem cả hai đòn ở Hard](../../Aerfall-Kurome-Funeral.mp4) · [Cảm ứng giả lập](../../Aerfall-Kurome-Funeral-Touch.mp4) · [Ảnh trong trận](funeral.jpg)

Đặt các lối tắt cạnh `Aerfall.html` và các gói `Aerfall.assets-*.js`. Chọn độ khó, vào trận rồi bỏ qua intro. Mỗi lối tắt chỉ ấn định chiêu đầu. Sau đó Kurome chọn đòn theo tình huống như khi vào từ bản đồ. Hai đòn mới thay Stay With Me và A Body Remembers ở cả Normal lẫn Hard. Mã `tailor` và `trace` vẫn dùng cho lịch sử chọn đòn. Lối tắt Stay With Me cũ mở The Ivory Centipede.

| Đòn | Thời điểm chạm tính từ đầu chiêu | Cách sống sót |
|---|---|---|
| [The Ivory Centipede](../../Aerfall-Kurome-Ivory-Centipede.mp4) | 1,34 · 2,22 · 2,98 · 4,06 giây | Kurome đoán hướng chạy trước khi giật dây. Khi đường cong đỏ đã hiện, bước ngang ra khỏi nó. Cú thứ ba đuổi dọc đường chạy. Cú cuối có hai con rết cắt chéo. Chọn một khoảng trống giữa hai vệt. Có 1,03 giây phản công. |
| [Room for One](../../Aerfall-Kurome-Room-for-One.mp4) | 1,46 · 2,42 · 3,25 · 4,14 giây | Ba hồi chuông báo ba khe xanh ngọc hẹp dần. Vào đúng khe lúc nắp đóng. Lướt sai vị trí vẫn mất máu. Ngay khi khe thứ ba chuyển đỏ, chạy ra ngoài. Chiếc quan tài lớn đóng đúng chỗ vừa an toàn. Có 1,10 giây phản công. |

Trúng cả bốn nhịp mất lần lượt 10.880 và 11.950 HP ở Normal, 14.144 và 15.535 HP ở Hard. Đứng yên từ đầu chỉ trúng ba nhịp đầu của Room for One, mất 10.452 HP ở Hard. Trên Hard, rết đón đầu tối đa 0,45 giây và mỗi bên vệt đỏ rộng thêm 0,17 đơn vị. Nửa bề rộng khe an toàn đầu tiên giảm từ 1,26 còn 1,03.

### Chuyển động, hình ảnh và âm thanh

- [Bản nhịp](../../src/kurome/funeral.js) khóa từng mục tiêu trên sàn. [Mực và dải lụa](../../src/kurome/funeralInk.js) dùng cùng trục, biên và độ cong với vùng trúng. Mực nhạt đi trước va chạm, lụa bật khỏi mép rồi rách dần. Mảnh giấy rơi theo quỹ đạo cố định.
- [Đạo cụ 3D](../../src/kurome/funeralCarvings.js) gồm mặt nạ ngà, 19 đốt giáp, chân lưỡi liềm, quan tài sơn mài, hai cánh cửa và tay rối. [Chuyển động](../../src/kurome/funeralFX.js) chạy từ đầu rết về đuôi. Rối vươn tay rồi rụt lại trước khi cửa sập. Bản cảm ứng dùng sáu quan tài thay cho tám.
- [Kurome](../../src/kurome/actor.js) kéo dây từ tay trái và mũi Yatsufusa, nghiêng người theo nhịp, bật lên trước cú cuối và hạ trọng tâm khi tiếp đất. [Máy quay](../../src/kurome/stage.js) giữ hướng do người chơi chọn. Giảm chuyển động tắt cú nhấn máy, giảm lóe và bớt giấy vụn.
- [Stable Audio 3 Medium](../../work/sound/kurome/funeral/generate.py) chạy MLX, decoder same-l, 8 bước, seed 731291–731301. [Bản phối](../../work/sound/kurome/funeral/mix.py) tạo 13 tiếng cho Kurome và tiếng phun mới cho Athanasia. Tiếng chân, dây kéo, chuông, khóa và nắp cửa đi theo từng nhịp. Âm va vào người chỉ phát khi mất máu.

### Kiểm tra

Chrome trên máy phát triển, Hard, Nightbloom. Video thu liên tục từ game và đầu ra Web Audio. Kịch bản chọn thứ tự hai đòn và dùng hướng di chuyển theo dấu đã hiện. Hai clip riêng để nhân vật đứng yên. Bản cảm ứng dùng Chrome giả lập, chưa đo trên điện thoại thật.

| Lượt chạy | Lượt vẽ khi chờ → cao nhất | HP sau hai đòn |
|---|---|---|
| 1280 × 720, HDR và bloom | 26 → 35 | 18.640 / 18.640 |
| 844 × 390, cảm ứng, giảm chuyển động, tắt bloom | 23 → 32 | 18.640 / 18.640 |

Trong hai đoạn tung chiêu của lượt né, khoảng cách giữa các khung hình được đo từ đồng hồ của trình duyệt. Máy tính đạt 59,99 và 60,00 FPS, với 95% khoảng cách không quá 17,9 ms ở cả hai chiêu. Cảm ứng giả lập đạt 60,02 FPS, với mốc 95% lần lượt là 18,0 và 18,1 ms.

Hai đòn dùng lại bộ đệm độ sâu, HDR và bloom hiện có. Mỗi đòn thêm tối đa năm lượt vẽ hình khối và bốn lượt hiệu ứng, không thêm đèn hoặc lượt hậu kỳ toàn màn hình. Trong mô phỏng 60 Hz, cả tám tiếng va được gọi trong vòng 15 ms kể từ mốc tương ứng. Đó là thời gian gọi phát trong game, chưa tính độ trễ của loa.

- `npm test` kiểm tra cả mười bộ vũ khí, hai chiều ra đòn, hai độ khó, 30/60/120 Hz, đường né ở giữa và sát mép sân, ngắt chiêu, lướt sai khe và đứng lại trong khe cuối.
- `npm run offline` rồi `node qa/kurome/funeral-offline.mjs` đối chiếu 14 WAV, mở từng lối tắt khi ngắt mạng, kiểm tra tên đòn, HP, tắt mở tiếng, lời nhắc phản công và trở về màn chọn.
- Chạy Vite ở cổng 5189 để ghi lại các mốc, kiểm tra ma trận khớp, độ sâu, sai số âm thanh và dọn hiệu ứng khi phá thế.

```sh
node qa/kurome/funeral.mjs final
NOBLOOM=1 node qa/kurome/funeral.mjs plain
TOUCH=1 QUIET=1 NOBLOOM=1 SERIAL=1 ANGLE=1.7 RANGE=13 node qa/kurome/funeral.mjs rail
for take in duet touch tailor trace; do node qa/kurome/live-funeral.mjs "$take"; done
```

## Cách đọc sân khấu

Vùng viền đỏ đồng gây sát thương ở thời điểm thanh báo kết thúc. Vùng xanh ngọc chỉ chỗ cần đứng hoặc cơ hội phong ấn. Đúng vị trí lúc chạm là đủ. Có thể lướt để tới đó. Miễn sát thương khi lướt chỉ có tác dụng với những nhịp không bắt buộc đứng đúng chỗ.

| Chiêu | Diễn biến và cách đối phó |
|---|---|
| Sweet Madness | Phá thế khi Kurome lấy bánh. Cô đón đầu người chạy thẳng. Khi dấu đỏ hiện ra, đổi hướng, lướt hoặc đánh thường sát lúc chạm. Sau sáu nhát liên tiếp, đợi cô khựng lại rồi né nhát cuối. |
| The Ivory Centipede | Đợi vệt đỏ hiện rồi bước ngang qua cạnh gần. Đổi hướng khi rết chặn đầu và rời cả hai đường cong ở nhịp cuối. |
| Room for One | Qua ba khe xanh ngọc theo tiếng chuông. Thoát ngay khi khe cuối chuyển đỏ. |
| Phantom Requiem | Bước ngang ra khỏi lưỡi đỏ. Mũi sáng báo hướng Kurome xuất hiện. Đếm bốn nhát, chờ nhịp nghỉ rồi né lần cuối. Đánh thường sát lúc chạm cũng đỡ được kiếm. Bóng đỏ giữ nguyên tư thế và không gây sát thương. |
| Waltz of the Unburied | Sáu lần đứng dưới chìa bạc đúng nhịp. Lúc hai con rối đổi vai, chạy thẳng tới lỗ khóa xanh được rọi sáng. Mỗi bước trượt thêm 22% cho bước kế, tối đa 66%. Bắt đúng một nhịp xóa hết. Chạy qua cửa lồng về phía lỗ khóa cuối để né đèn chùm. Cả bảy mốc đều kiểm tra vị trí. Đủ sáu bước được 2,75 giây phá thế sau màn diễn nếu chưa chạm ngưỡng chuyển hồi. |
| Kingdom of the Dead | Lách qua kiếm, ra khỏi hàng tên rồi tránh cả hai đầu búa. Qua hai nắm đấm, chọn một trong hai lối xanh ngọc giữa lưỡi đại kiếm và đoàn quân. |

Trận Normal có 159.000 HP. Mốc 68% và 34% mở hai màn diễn. Kurome lựa đòn theo khoảng cách, vận tốc và lịch sử, loại hai chiêu thường gần nhất. Thời gian nghỉ giữa các chiêu giảm từ 0,35 xuống 0,17 rồi 0,08 giây. Qua tám chiêu thường ở hồi II hoặc III, một màn diễn có thể trở lại. Giữ luật khóa R khi chuyển hồi và khi boss tung ultimate, phá thế tăng 48% sát thương. Khi Kurome còn 1 HP trong ultimate, đòn kết liễu có hiệu lực từ 0,24 giây cuối.

## Sweet Madness · Normal và Hard

[So sánh vệt kiếm ở cả bảy nhát, cũ bên trái và mới bên phải, chậm 3×](../../Aerfall-Kurome-Sweet-Madness-Edge.mp4) · [Lần sửa động tác nhát bảy trước đó, chậm 3×](../../Aerfall-Kurome-Sweet-Madness-Finish.mp4) · [Tay cầm bánh cũ bên trái và mới bên phải, chậm 2,5×](../../Aerfall-Kurome-Sweet-Madness-Grip.mp4) · [Normal đứng yên](../../Aerfall-Kurome-Sweet-Madness.mp4) · [Hard chạy ngang](../../Aerfall-Kurome-Sweet-Madness-Hard.mp4) · [Hard né trên cảm ứng giả lập](../../Aerfall-Kurome-Sweet-Madness-Touch.mp4) · [Âm thanh trong trận](../../work/record/sweet/Sweet-Madness-Ingame.wav)

Sweet Madness thay A Sword by Inheritance trong ô `heir` của AI. Ô này vẫn chịu quy tắc loại hai chiêu vừa dùng. [Lịch ra kiếm](../../src/kurome/sweet.js), [chuyển động](../../src/kurome/sweetPose.js) và [hiệu ứng](../../src/kurome/sweetFX.js) dùng giây mô phỏng.

- **0–1,68** · Tay trái lấy bánh từ túi. Ngón cái và ngón trỏ kẹp bánh đường kính 58 mm, ba ngón còn lại khum theo lòng bàn tay. Model thiếu xương ngón nên dùng hình dạng nắm tay dựng từ lưới gốc. Khuỷu hạ dần khi cổ tay xoay. Ở giây 1,14, mép bánh tới môi và vụn rơi xuống. Có thể đánh và phá thế ngay lúc này.
- **1,68–2,68** · Mắt chuyển đỏ, vai chùng, tay siết chuôi, chân đạp đất theo nhịp tim. Máy cắt về cảnh đấu ở 1,876 trước khi dấu đầu hiện ra. Áp sát hoặc ra đòn hủy cảnh cận cho phần còn lại của lần thi triển.
- **2,68–4,71** · Chém ngang, trả ngược, bổ chéo, đâm, hất từ dưới rồi xoay chém. Mốc chạm là 2,68 / 3,22 / 3,68 / 4,075 / 4,41 / 4,71. Khi hiện từng dấu, Kurome dùng vận tốc hiện tại của người chơi để đón đầu, giới hạn bởi tầm bước và mép sàn. Dấu đã hiện giữ nguyên vị trí và hướng. Cả sáu loại vũ khí đều có thể đỡ bằng đòn thường trong 130 ms trước khi chạm.
- **4,71–5,58** · Kurome bật lùi chéo từ chỗ đặt chân nhát sáu, chùng gối và giữ thế. Ở 5,274, cô bật lên, co một gối và giơ kiếm qua vai. Lưỡi kiếm bắt sáng ở đỉnh rồi bổ xuống đúng điểm đã chốt. Máy vẫn giữ góc rộng của Three Before Me. Mỗi nhát chỉ tính một lần. Cửa sổ trúng đòn là 43 ms, riêng nhát cuối 67 ms. Nhát cuối dừng hình 65 ms nếu trúng hoặc bị đỡ. Trượt và né hoàn hảo không gây dừng hình.
- **5,58–7,84** · Trượt theo đà tối đa 1,85 m, miết lưỡi kiếm xuống mặt sàn rồi đỡ cẳng tay. Khi sát lan can, Kurome hãm chân và trượt chếch vào trong. Sau 0,24 giây, hệ số phá thế trong hồi phục là 1,85. Chịu cả bảy nhát mất 9.510 HP ở Normal và 12.363 HP ở Hard.

| Độ khó | Thời gian báo trước cho bảy nhát, tính bằng ms | Chạy sang phải | Né theo dấu |
|---|---|---|---|
| Normal | 510 / 385 / 352 / 320 / 291 / 272 / 422 | Trúng 4, mất 6.540 HP | Trúng 0 |
| Hard | 452 / 330 / 301 / 270 / 248 / 229 / 357 | Trúng 7, mất 12.363 HP | Trúng 0 |

Mô phỏng ở 60 Hz bắt đầu cách 3,25 m và di chuyển từ giây 1,9. Trước lần chỉnh này, cùng đường chạy sang phải tránh được cả bảy nhát ở cả hai độ khó. Kết quả phụ thuộc hướng chạy và vị trí ban đầu.

[Vệt kiếm](../../src/kurome/sweetEdge.js) đi theo đường cong Hermite qua các vị trí mũi Yatsufusa sau khi đặt tay. Độ dài quãng đường quyết định độ vuốt ở hai đầu. Nét mực sẫm tách thành sợi đỏ, ánh ngà chạy trên mép và vụn thép văng theo tiếp tuyến. Mỗi nhát giữ 98–190 ms chuyển động gần nhất. Nhát đâm giữ vệt ngắn nhất và bắt sáng ngay điểm chạm. Bóng lưu ngắn xuất hiện ở 2,355 / 4,512 / 5,432. Gót giày để dấu quệt và hất vụn đá, tia thép chạy dọc lưỡi. [Nhát cuối](../../src/kurome/breaking.js) chuyển ánh sáng từ mũi kiếm sang một nét cong tại điểm chạm khi trúng hoặc bị đỡ. Khi né, chỉ còn đường vung thật của kiếm và phần cào sàn. Bản vẽ dùng độ sâu để tách người và sàn. Vệt cắt tan trong 285 ms. Kể cả khi trượt mục tiêu, mũi kiếm vẫn cào đá, để lại rãnh có tia lửa. Rãnh bám theo các điểm lấy mẫu từ mũi kiếm và nguội dần trong 780 ms. Rãnh và tia lửa không gây thêm sát thương. Đèn lồng sát mép sàn hạ khỏi đường ngắm khi cần.

Dùng lại bộ đệm độ sâu, màu HDR, nhiễu và bloom của game với ngưỡng 1,05 và cường độ 0,34. Khi nhát cuối chạm mục tiêu, cảnh lệch nhẹ quanh điểm trúng trong 150 ms bằng bước chỉnh màu hiện có. Không thêm đèn, sóng hoặc lượt hậu kỳ toàn màn hình. Giảm chuyển động tắt cận mặt, bóng lưu, dấu trượt, vụn thép dọc đường kiếm và khung tương phản, đồng thời thu ngắn vệt kiếm.

| Lượt quay Chrome | Lượt vẽ khi chờ → cao nhất | Đỉnh tam giác | Đỉnh lượt vẽ hiệu ứng, gồm cả người chơi |
|---|---|---|---|
| 1280 × 720, Normal đứng yên và Hard chạy ngang | 26 → 33 | 421.576 | 6 |
| 844 × 390, Hard né, giả lập cảm ứng, giảm chuyển động, tắt bloom | 23 → 31 | 382.996 | 7 |

Cả ba lượt quay trên máy tính thu được khoảng 60 khung hình mỗi giây. Chưa đo trên điện thoại thật. Chạy `SWEET=1 sh qa/kurome/hard.sh` để quay Normal. Thêm `RUN=1` cho Hard chạy ngang hoặc `TOUCH=1` cho Hard né. Các lượt quay chỉ định chiêu và đầu vào. Khi chạy [mô phỏng trọn trận](clear.mjs), AI tự chọn chiêu và cả sáu bộ vũ khí đều thắng trên mỗi độ khó.

[Stable Audio 3 Medium trên MLX](../../work/sound/kurome/sweet/generate.py) tạo 18 bản gốc, seed 419760–419777 và decoder same-l. Hai bản mới là tiếng thép cào đá (419776) và tiếng va trầm (419777). Tiếng va chỉ phát khi có tiếp xúc, tiếng cào bắt đầu ở 5,636 kể cả khi né được. [Bản thu tiếng Nhật](../../work/sound/kurome/sweet/yuki.wav) giữ giọng Yuki của ElevenLabs, ID `JTlYtJrcTzPC71hMLOxo`. Chạy `python3 work/sound/kurome/sweet/mix.py` để phối lại 26 tệp phát trong game.

Khi Vite chạy ở cổng 5177, dùng `node qa/kurome/sweet.mjs` và `TOUCH=1 node qa/kurome/sweet.mjs`. Ở 30, 60 và 120 Hz với mục tiêu đứng yên, cả bảy nhát đều có vệt bám mũi kiếm. Kiểm tra hai đầu vệt vuốt hết chiều dài, thứ tự điểm dọc đường kiếm, dừng hình khi chạm và trường hợp né nhát cuối. Độ lệch ngang lớn nhất của lưỡi kiếm so với mục tiêu dưới 2,7 cm. Ở nhát bảy, mũi kiếm lên tới 3,36–3,39 m, lưỡi lệch ngang tối đa 1,52 cm so với tâm mục tiêu khi tính trúng. Chiều dài rãnh đo được là 1,81–1,89 m. Góc giữa bàn tay và cẳng tay dưới 54° khi cầm bánh. Khoảng hở nhỏ nhất tại ngón cái và trỏ lần lượt khoảng 0,53 và 0,43 mm. Các đỉnh tay và mặt đã đo nằm ngoài bánh, kể cả phần viền lượn và mép vát. Phép đo bỏ qua các hạt sô-cô-la trang trí và chưa kiểm tra từng cặp tam giác. Kiểm tra thêm bốn hướng camera, áp sát giữa cảnh cận, gián đoạn, xóa hình và đồng bộ dấu báo. Đã mở bản offline khi tắt mạng, để AI nối từ Phantom Requiem sang Sweet Madness và [kiểm tra cảnh cận](../../work/record/sweet/offline.jpg).

## Kingdom of the Dead · Normal và Hard

Chiêu thay The Ninth String ở mốc 34% HP Normal và 51% HP Hard. [Nhịp sát thương](../../src/kurome/kingdom.js) tính bằng giây mô phỏng. Camera cận kết thúc trước lệnh đầu tiên. Từ lúc ra lệnh, vị trí các vùng đã khóa đứng yên cả khi người chơi xoay máy.

- **0–2,38** · Kurome nâng kiếm. Bóng tối lan dọc nền. Ba tầng lính trỗi dậy trong sân khấu chìm.
- **2,38–6,68** · [Ba binh chủng](../../src/kurome/legion.js) có ba dáng giáp, bộ vũ khí và nhịp riêng. Tối đa năm kiếm sĩ, tám cung thủ, hai lính búa xung trận theo từng lượt. Hàng sau có 96 hình nhân, giảm còn 57 khi cảm ứng là cách điều khiển chính. [Cận mẫu](kingdom-models.mjs) dùng đúng tư thế trong game và tách nền để soi giáp, tay, ngàm tên và kiếm.
- **6,68–11,65** · [Colossus](../../src/kurome/emperor.js) có hai tay trước đập lần lượt, hai tay sau giữ đại kiếm. Vị trí nắm đấm khớp trục dải đỏ. Đổi phía ngay sau cú đập đầu.
- **11,65–14,65** · Đoàn quân quỳ. Hai lối an toàn nằm cách trục kiếm hơn 4,38 và dưới 9,18 đơn vị. Sau khoảng lặng, đòn xử quyết chạm đất ở 14,38. Chế độ giảm chuyển động tắt khung tương phản đỏ và cận cảnh mở màn.
- **14,65–16,62** · Tro tàn rơi, từng hàng biến mất. Sau mốc 14,38 không còn lần tính sát thương nào của chiêu này.

[Stable Audio 3 Medium](../../work/sound/kurome/kingdom/generate.py) tạo 17 âm nguồn, seed 785621–785637. [Phối âm](../../work/sound/kurome/kingdom/mix.py) xuất 14 tệp stereo gồm nền hợp xướng, bước chân, dây cung, xích và những tiếng chạm. Hệ thống phát nhạc theo đồng hồ chiêu.

[Kiểm tra cảnh](kingdom.mjs) lấy mẫu 26 mốc, xoay góc máy, so vùng báo với lệnh tấn công, thử kết thúc sớm và chạy các chiêu còn lại. [Máy tính](kingdom-metrics.json) 1280 × 720 tối đa 40 lượt vẽ, 652.847 tam giác. [Cảm ứng giả lập](kingdom-mobile-metrics.json) 844 × 390 giảm chuyển động, tắt bloom, tối đa 37 lượt vẽ, 593.916 tam giác. Cả hai quay trong Chrome trên máy tính, dùng điều khiển tự động theo dấu sàn. Chạy `KINGDOM=1 bash qa/kurome/record.sh` rồi `KINGDOM=1 node qa/kurome/stills.mjs` để quay và trích khung. Thêm `TOUCH=1` cho bản cảm ứng.

## Phantom Requiem · Normal và Hard

[Trúng năm nhát, có tiếng](../../Aerfall-Kurome-Phantom-Requiem.mp4) · [Né bằng bước ngang trên giao diện cảm ứng giả lập](../../Aerfall-Kurome-Phantom-Requiem-Touch.mp4)

- Mỗi hướng khóa trước 0,70–0,72 giây. Vệt ngắn, mờ báo lần xuất hiện kế tiếp. Hướng đã khóa giữ nguyên dù đổi camera. Sát thương chỉ xét ở năm mốc trong bảng. Khi ở sát mép, Kurome đổi điểm vào trước lúc hiện cảnh báo và hãm bước ở lan can. Đánh thường trong 0,13 giây trước va chạm để đỡ. Lướt đúng nhịp hồi tối đa 560 HP. Sau nhát cuối có 0,72 giây hồi thế.
- [Tư thế](../../src/kurome/actor.js) và [di chuyển](../../src/kurome/phantom.js) cùng lấy mẫu đúng thời điểm lưỡi kiếm chạm trên khung hình đầu tiên vượt mốc. Khớp hông, cổ tay và hướng kiếm đổi theo từng nhịp. Camera cận chiến giữ hướng người chơi chọn. Nhát cuối dừng tối đa 54 mili giây do va chạm của chiêu.
- [Hình ảnh](../../src/kurome/phantomFX.js) gồm bóng co dưới chân, dấu cắt vát hai đầu trên sàn, mặt thép gấp màu đen và đỏ thẫm, nét trắng ngà, vệt nối chuôi và mũi kiếm qua các khung hình và tro rơi. Mỗi lần biến mất chụp một bộ xương và các món gắn cứng. Bóng đầu tan trước khi bốn bóng chiến đấu cùng hiện. Hiệu ứng dùng lại bản đồ độ sâu, màu cảnh HDR, nhiễu 128 px và bộ hậu kỳ của game. Khúc xạ chỉ ở mép đường chém cuối. Giảm chuyển động tắt lệch máy và khúc xạ, hạ độ đậm của bóng và giảm tro từ chín mảnh xuống ba mỗi bóng.
- [Stable Audio 3 Medium](../../work/sound/kurome/phantom/generate.py) tạo 11 âm nguồn với seed 918322–918332, bộ giải mã same-l, 8 bước. [Bản phối](../../work/sound/kurome/phantom/mix.py) xuất 13 âm stereo 32 kHz. Tiếng gió và bước chân đến từ hướng áp sát, tiếng thép đi qua phía bên kia. Ngắt đuôi gió trước lần xuất hiện thứ năm.
- [Kiểm tra trong Chrome](phantom.mjs) ở 30, 60 và 120 bước mô phỏng mỗi giây. Với Liora đứng tại tâm dấu, khoảng cách ngang lớn nhất giữa đoạn kiếm và tâm người khi tính sát thương là 0,077 đơn vị. Mũi kiếm thật cao hơn mặt sàn ít nhất 0,224 đơn vị ở những khung hình hiện thân đã lấy mẫu. Kiểm tra năm tư thế khác nhau, hủy khi vỡ thế và khi thua, cùng lần thi triển kế tiếp.
- Bản quay Chrome 1280 × 720 tăng từ 26 lên tối đa 32 lượt vẽ và từ 375.357 lên 547.597 tam giác. Bản 844 × 390 giả lập cảm ứng, giảm chuyển động, tắt bloom tăng từ 23 lên 29 lượt vẽ và từ 375.354 lên 547.464 tam giác. Cả hai có tối đa sáu lượt vẽ hiệu ứng trong lần quay, khoảng 60 khung hình thu được mỗi giây trên máy thử. Đây là phép đo trên máy tính. Trình quay chỉ định chiêu và đầu vào, giữ nguyên đồng hồ game, âm thanh và camera. Mô phỏng cả trận dùng [điều khiển theo cảnh báo](pilot.mjs) thắng cả sáu bộ vũ khí trên mỗi độ khó.

## Dàn dựng

Các mốc dưới đây tính bằng giây từ khi bắt đầu từng chiêu. [Bộ điều khiển](../../src/kurome/duel.js) dùng chung các mốc va chạm cho sát thương và âm thanh.

| Chiêu | Hình khối, nơi phát và màu từ tối đến sáng | Mốc chính |
|---|---|---|
| Sweet Madness | Tay trái cầm bánh. Mũi và gốc lưỡi kiếm tay phải kéo vệt đen, đỏ thẫm, viền ngà. Ba bóng lưu khi tăng tốc, vệt xước và đá dưới gót, tia thép dọc kiếm và tại chỗ va. | 1,14 · 1,68 · 2,68–4,71 · 5,58 · 7,84 |
| The Ivory Centipede | Mặt nạ ngà nhấc cao, dây đỏ siết vào đốt giáp. Hai thân rết chém chéo trước khi chìm xuống sàn. | 0,40 · 1,34 · 2,22 · 2,98 · 4,06 · 5,09 |
| Room for One | Rối xương trong quan tài viền vàng vươn ra đón. Nắp khép theo tiếng khóa. Quan tài cuối lấp khe vừa mở. | 0,41 · 1,46 · 2,42 · 3,25 · 4,14 · 5,24 |
| Phantom Requiem | Mũi kiếm lóe sáng. Chém ngang, trả kiếm, xoay chém xuống, rút kiếm từ thấp. Bốn bóng giữ nguyên tư thế và Yatsufusa. Sau nhịp lặng là đường chém xuyên đen đỏ. | 0,06 / 0,436 / 0,76 / 1,16 / 1,56 / 1,98 / 2,126 / 2,78 / 3,50 |
| Waltz | Sân khấu thành hộp nhạc. Tám thanh điều khiển kéo cổ tay rối, phím ngà hạ nhịp, ống đàn vươn cao. Nhịp cuối khóa lồng vào sàn, ngọc vỡ dưới từng chân lồng. Ánh kim chạy lên theo các thanh sắt đến lúc chìa trên đỉnh xoay mở khóa. | 0,62 · 5,47 · 7,72 / 9,77 / 11,79 / 13,94 / 16,09 · 19,32 · 21,80 |
| Kingdom | Kiếm, tên, búa, hai tay của Colossus rồi nhát xử quyết. Tro đổ về Yatsufusa trước khi đại kiếm hạ xuống. | 3,74 · 4,97 · 6,41 · 9,88 · 11,38 · 14,38 · hết chiêu ở 16,62 |

Lượt chỉnh hình ảnh trước Kingdom of the Dead giữ nguyên luật né, mốc sát thương, điều khiển, nhân vật Kurome, rig và 25 âm thanh đã tạo bằng Stable Audio 3 Medium trên MLX với seed 928510–928534. [Lời mô tả và cấu hình](../../work/sound/kurome/nocturne/generate.py) · [Điểm cắt và phối lớp](../../work/sound/kurome/nocturne/mix.py). Nhạc waltz vào ở 4,05 giây và hợp xướng vào ở 10,04 giây của màn tương ứng. Nhạc theo đồng hồ chiến đấu trong khoảng dừng ngắn khi đánh trúng. Vẫn dùng tiếng va trầm chung của game.

## Cắt dây và trao kiếm

[Bản trước khi khôi phục Inheritance](../../Aerfall-Kurome-Inheritance.mp4) · [Cảm ứng giả lập](../../Aerfall-Kurome-Inheritance-Touch.mp4) · [Kiểm tra cổ ủng](../../Aerfall-Kurome-Boot-Compare.mp4)

[Khóa ngọc](../../src/kurome/bequest.js) có hai nửa men đỏ, gờ vàng và lõi bạc. Dây căng từ giây 5,32 đến 6,37 của intro. Giữ trước khi kiếm quét qua sáu điểm đã lấy mẫu ở giây 6,85–6,951. Mỗi khóa bật riêng, rối rơi theo và chỉ thu hết ở giây 7,61.

Dùng chung bộ đệm độ sâu, HDR, bloom và hiệu ứng va chạm hiện có. Không thêm đèn hoặc texture. Mức giảm chuyển động rút ngắn mảnh vỡ và giảm khoảng bật của khóa. Lượt vẽ khi chờ, intro và lúc đánh lần lượt đạt 25, 31, 37 trên máy tính và 25, 28, 34 khi giả lập cảm ứng tắt bloom. Kiểm tra trọng số cổ ủng và đế bằng `node qa/kurome/model.mjs`.

## Tư liệu The Ninth String đã gỡ · Di cốt của Vua Rối

[Toàn chiêu](../../Aerfall-Kurome-Unbound.mp4) · [Cú chém](../../Aerfall-Kurome-Souls.mp4) · [Cảm ứng giả lập](../../Aerfall-Kurome-Souls-Touch.mp4)

Tám dây nâng hàm sọ xám tro từ giây 17,23. Vương miện đen dừng ở 19,66, kiếm chạm đường chỉ lúc 21,34. Ánh lạnh lóe trong hàm, cánh đỏ thu trong 0,62 giây. [Tám linh hồn](../../src/kurome/requiem.js) thoát từ vết cắt sau 55 mili giây, tỏa thành bốn cặp lệch nhịp rồi tan hết trước 23,94. Áo liệm xanh chàm, mặt tối và viền bạc. Một lượt vẽ cho cả nhóm, dùng lại độ sâu, HDR, bloom và phản ứng va chạm. Không thêm đèn hoặc bản đồ màu. Giảm chuyển động hạn chế độ văng của vạt áo. Máy tính từ 25 tới 43 lượt vẽ trong chiêu, cảm ứng giả lập tắt bloom tối đa 40. Kiểm tra ở 120 bước mỗi giây xác nhận tám bóng xuất hiện sau khi kiếm chạm, biến mất trước khi hết chiêu.

## Tư liệu trước khi thay trái tim

[Clip riêng của chiêu](../../Aerfall-Kurome-Ninth-String.mp4) bắt đầu trước lúc thi triển 0,31 giây. Mặt nạ vỡ ở giây 5,15 và 9,43. Năm rối con được kéo lên ở giây 7,04 và 11,51. Ba hàng kiếm cắt xích ở giây 13,34, 15,02 và 17,16. Kiếm đi qua tim ở giây 21,65. [Bản đối chiếu](../../Aerfall-Kurome-Ninth-Compare.mp4) đồng bộ hai lần quay theo lúc bắt đầu chiêu, dùng tiếng của bản mới và dừng ngay trước đoạn nâng tim.

[Bản máy tính](../../Aerfall-Kurome-Masque.mp4) và [bản cảm ứng giả lập](../../Aerfall-Kurome-Masque-Mobile.mp4) là tư liệu cũ của The Tailor’s Due, A Body Remembers và The Ninth String. Các số đo Masque bên dưới thuộc phiên bản đó.

## Tư liệu bản trước

[Trước khi thay lửa bằng rối sứ và xích](../../Aerfall-Kurome-Needles.mp4) · [So sánh cũ](../../Aerfall-Kurome-Needles-Compare.mp4) · [Ảnh](needles.jpg) · [Cảm ứng](../../Aerfall-Kurome-Needles-Mobile.mp4)

[Ba đòn trước khi thay họa tiết sân và cú đánh của rối](../../Aerfall-Kurome-BeforeNeedles.mp4) · [Ảnh](before-needles.jpg) · [Chỉ số](before-needles-metrics.json)

[Hộp nhạc và quan tài](../../Aerfall-Kurome-Musicbox.mp4) · [So sánh](../../Aerfall-Kurome-Musicbox-Compare.mp4) · [Ảnh](musicbox.jpg) · [Cảm ứng](../../Aerfall-Kurome-Musicbox-Mobile.mp4)

[Ba đòn trước đợt sửa hộp nhạc](../../Aerfall-Kurome-BeforeBox.mp4) · [Ảnh](before-box.jpg) · [Chỉ số](before-box-metrics.json)

[Loạt chỉnh trước](../../Aerfall-Kurome-Carmine.mp4) · [So sánh cũ](../../Aerfall-Kurome-Carmine-Compare.mp4) · [Chém chậm](../../Aerfall-Kurome-Carmine-Cut.mp4)

[Trước khi thay mặt sàn và thế cầm kiếm](../../Aerfall-Kurome-Threadcut.mp4) · [Chém chậm](../../Aerfall-Kurome-Contact.mp4) · [Ảnh](threads.jpg) · [Số liệu](thread-metrics.json)

[Video sáu chiêu](../../Aerfall-Kurome-Requiem.mp4) · [Ảnh](attacks.jpg) · [So sánh cũ](../../Aerfall-Kurome-Compare.mp4) · [Ảnh so sánh](comparison.jpg) · [Chỉ số](metrics.json)

| Thời gian trong video | Cảnh |
|---|---|
| 00:09 | Trao kiếm |
| 00:14 | Khép kéo |
| 00:18 | Ghi dấu chân |
| 00:23 | Phong ấn quan tài |
| 00:28 | Vũ hội bắt đầu |
| 00:47 | Đèn chùm rơi |
| 00:54 | Đảo vai giữa Kurome và rối khổng lồ |
| 01:15 | Chém đứt sân khấu |

## Kiểm chứng các bản trước

- Tại bước tính sát thương, cả hai lượt kéo móc và ba hàng kiếm đều đạt sai số dưới 0,001 đơn vị cho vị trí móc hoặc độ lệch ngang của mũi kiếm so với tâm làn giới hạn trong mép sân. Mũi kiếm thật cách tâm mắt xích gần nhất tối đa 0,79 đơn vị trên mặt sân. Bài thử còn kiểm tra độ tách hai nửa mặt nạ, vị trí của năm rối con theo từng móc và việc thu hết các đạo cụ trước cảnh nâng sọ từ giây 17,23. Đã đối chiếu chín mốc cuối với bản trước ở mỗi chế độ hiển thị.

- [Kiểm tra khoảng hở](clearance.mjs) lấy vị trí đã biến đổi của các đỉnh hình học trong game ở 120 bước mô phỏng mỗi giây. Khoảng cách nhỏ nhất tới mặt sàn y = 0, tính theo đơn vị thế giới, là 0,002 với mảnh khóa đang thu nhỏ, 0,365 với kéo, 0,103 với ghim, 0,127 với đèn chùm, 0,349 với ngón tay, 0,066 với bàn tay cầm kiếm, 0,348 với lồng, 0,158 với chìa, 0,120 với hàng kiếm và 5,574 với kiếm lớn. Vương miện và hàm dưới cách sàn ít nhất 4,140 và 0,407 ở các mẫu kiểm tra. Đo ở quỹ đạo thử, gồm chạy ngang lúc ghi dấu chân và đứng yên lúc triệu hồi rối. Kiểm tra xuyên sàn không chứng minh mọi cặp bề mặt đều tách biệt. [Ảnh](clearance.jpg) có bốn góc nhìn mỗi hàng. Máy quay nâng cao ở phía sườn, hạ rối nền khi người chơi xoay ra sau, giữ tay tấn công và dấu né trên sân.
- [Quỹ đạo kiếm](../../src/kurome/cut.js) đi qua tâm đường khâu ở giây 21,340, giữ 34 mili giây rồi thoát ra phía bên kia. Kiểm tra trong game đo khoảng cách từ điểm 61% dọc lưỡi đến tâm đường khâu, đồng thời lấy mẫu đỉnh trên ba bóng Liora để đối chiếu với các điểm ghi dấu. Sát thương vẫn tính theo hai dấu tay trên sân. [Kiếm mới](../../src/kurome/dirk.js) ghép mặt thép, dây quấn, chắn kiếm chạm thủng và hồng ngọc thành một lượt vẽ cho kiếm lớn với 13.928 tam giác. [Ảnh kiểm tra](steel.jpg) tách riêng thanh kiếm đang dùng trong game.
- Cả bảy lần hạ chìa được so với tâm từng vùng né trước lúc trừ máu một bước mô phỏng, sai số cho phép 0,001 đơn vị.

- Clip ba chiêu dùng Chrome 1280 × 720 và âm thanh từ bộ trộn trong game. Trình quay chọn chiêu, chuyển đến ngưỡng máu của hồi cuối và gửi thao tác di chuyển cho Liora. Kết quả thắng thua lấy riêng từ các trận bắt đầu đầy máu, để AI tự chọn chiêu.
- Đã thử 54 mốc với [bloom mặc định](default.jpg) và cùng 54 mốc [giảm chuyển động, tắt bloom, có cảm ứng giả lập](reduced.jpg). Máy quay bỏ nghiêng khung hình, bỏ cú kéo sát đầu ultimate và giảm rung ở chế độ này. Không đo trên điện thoại thật.
- Kiểm tra vùng báo với 30, 60 và 120 bước mô phỏng mỗi giây, đường về từ mép đối diện, phong ấn, vị trí khi đổi góc máy, khóa máu, phá thế và chuyển hồi. Tất cả 207 kiểm thử trong dự án đạt. Bản web và bản HTML chạy ngoại tuyến đều được thử bằng Chrome với chuột và cảm ứng giả lập. Kiểm tra model giữ nguyên 24.389 tam giác và 28 xương. Loạt ảnh nhiều góc dùng để kiểm tra tư thế, không chứng minh quần áo không bao giờ xuyên nhau ở mọi khung hình.
- [Kiểm tra tay](grip.mjs) đo vị trí giữa cán trong bàn tay ở các giây 19,72, 21,34 và 21,65. Ngón cái nằm phía chắn kiếm, ngón út phía đuôi chuôi. Cả ba góc cận tạm ẩn cánh kính để soi bàn tay. Bài kiểm tra bốn hướng và clip chơi thật giữ nguyên cánh. Khi lấy mẫu ở 120 bước mỗi giây, các đỉnh bàn tay và đốt ngón sau khi uốn đều nằm ngoài thân trụ của cán và viên ngọc bát diện ở chắn kiếm. Phép thử không bao quát mọi giao cắt giữa các mặt tam giác.
- Hoa văn sân cũ ghép hoa hồng, bóng người và dấu tay vào ba kênh của một ảnh 384 px, giảm còn 256 px trên cảm ứng. Bản khắc nhát cắt tim vẫn riêng. [Mặt nạ, rối nhỏ và xích](../../src/kurome/masque.js) dùng hình học dựng sẵn, men ngà, viền vàng và thép bạc. [Chuyển động](../../src/kurome/marionette.js) giữ các mắt xích liên kết khi co về hai phía. Vật liệu đọc độ sâu để giữ rõ bóng nhân vật. Khi cú đập sát máy quay trên máy tính, camera lùi để lấy đủ hai nửa mặt nạ. Chế độ giảm chuyển động bỏ nhịp lùi này.
- [Ảnh ba chiêu](masque.jpg) trích từ video. Đường kiếm cuối dùng tiếng thép, dây đứt, âm trầm và hơi thở.
- [Máy tính](masque-metrics.json) dùng Nightbloom, ghi 2.172 khung trong 36,18 giây trước khi cắt. Từ 25 lượt vẽ ở phòng chờ đến 37 ở Tailor và Remembers, 43 ở Ninth. Đỉnh toàn cảnh là 621.245 tam giác ở Ninth. [Cảm ứng giả lập](masque-mobile-metrics.json) ghi 2.177 khung trong 36,27 giây, đỉnh 40 lượt vẽ và 593.368 tam giác. [Ảnh trích bản cảm ứng](masque-mobile.jpg). Các số liệu này đo trên máy phát triển. Qua 54 mốc dùng Viridia, số lượt vẽ từ lúc chờ tới cực đại là 24–43 ở chế độ thường và 21–40 ở chế độ cảm ứng giả lập, giảm chuyển động và tắt bloom.
- [Hộp nhạc](../../src/kurome/clockwork.js) dùng lại các nhóm hình học dựng sẵn cho thanh điều khiển, chấn song, ống đàn, phím, khóa và xích. [Mặt sàn](../../src/kurome/score.js) dùng một bản khắc chung cho tám múi. Chế độ cảm ứng giảm số thanh lồng từ 11 xuống 8 và giảm số mảnh ngọc. Cài đặt giảm chuyển động cũng bỏ ánh sáng chạy lên thanh lồng. Không thêm đèn điểm hay lượt hậu kỳ.
- Các trận dùng bot đọc dấu hiệu đã hiện, chỉ gửi nút đánh, hướng chạy và lướt. Cả sáu bộ vũ khí đều thắng trong khoảng 108–119 giây mô phỏng, qua đủ hai ultimate. Đây là phép kiểm tra khả năng vượt màn. Độ khó cảm nhận cần người chơi thật đánh giá.

### Áp lực khi bỏ qua cơ chế

Thời gian trung bình chạy mô phỏng trước khi trận kết thúc, tính bằng giây trên sáu bộ vũ khí. Giới hạn 120 giây mỗi lượt. Với kiểu dồn chiêu, Ilyra có một lượt người chơi thắng và Mirelle có ba lượt thắng. Các lượt Kurome đều kết thúc bằng thất bại của bot khi bỏ qua cơ chế.

| Boss Normal | Đứng yên | Chạy vòng | Dồn chiêu tại chỗ |
|---|---:|---:|---:|
| Ilyra | 21,4 | 44,9 | 34,7 |
| Mirelle | 24,7 | 92,1 | 43,0 |
| Sayo | 37,0 | 61,4 | 39,5 |
| Nemi | 26,3 | 78,4 | 33,7 |
| Veyra | 20,2 | 120,0 | 29,8 |
| Kurome | 13,7 | 31,0 | 28,0 |

Các thử nghiệm độc lập chạy bằng `npm test`, `node qa/kurome/model.mjs`, `node qa/kurome/clear.mjs` và `node qa/kurome/pressure.mjs`. Các bài `check.mjs`, `ends.mjs`, `views.mjs`, `clearance.mjs` và `record.sh` dùng máy chủ phát triển cổng 5177. Sau khi chạy `npm run offline`, dùng `preview.mjs` với biến `AERFALL_URL` trỏ đến máy chủ bản dựng và `offline.mjs` để thử tệp HTML độc lập.

## Hard · Eternal Sisterhood

[Vào Hard](http://127.0.0.1:5177/?mode=kurome&difficulty=hard) · [Bốn nhịp mới trong 14 giây](../../Aerfall-Eternal-Sisterhood-V4-Highlights.mp4) · [Cắt ba dây](../../Aerfall-Eternal-Sisterhood-V4.mp4) · [Còn một dây, giảm chuyển động](../../Aerfall-Eternal-Sisterhood-V4-Touch.mp4)

Kurome có 238.500 HP. Sát thương tăng 30%. Ba mốc 68%, 51% và 34% lần lượt gọi Waltz of the Unburied, Kingdom of the Dead và Eternal Sisterhood. Bài thử Hard hoàn thành trận với cả mười bộ vũ khí. Normal giữ nguyên hai mốc cũ.

### Three Before Me · Ba kẻ đi trước

[Mở bản offline](../../Aerfall-Kurome-Three-Before-Me.html) · [Trước và sau](three-before-me.jpg) · [Trúng cả bốn đòn](../../Aerfall-Kurome-Three-Before-Me-All.mp4) · [Trúng cả ba đòn của lính](../../Aerfall-Kurome-Three-Before-Me-Contact.mp4) · [Né ba đòn rồi đỡ nhát chém cuối](../../Aerfall-Kurome-Three-Before-Me.mp4) · [Né cả bốn nhịp trên màn hình cảm ứng giả lập](../../Aerfall-Kurome-Three-Before-Me-Touch.mp4)

Đòn thường mở màn Hard kéo dài 5,48 giây. Kurome cắm Yatsufusa ở giây 0,46. Vòng sóng đỏ lan dưới chân, bóng dưới mũi kiếm tách ba nhánh. Ba tử thi lần lượt trồi lên ở giây 0,59, 0,81 và 1,04.

Máy quay giữ góc cận chiến sau Liora từ lúc Kurome cắm kiếm đến khi kết thúc chiêu. Cả bốn nhịp giữ nguyên khoảng cách, góc nhìn và hướng người chơi chọn, kể cả khi Kurome lao ra sau lưng.

Ba tử thi có giáp, trang phục và vũ khí riêng. The Rook đội mũ lông đỏ, The Mourner đeo mặt nạ sứ dưới mũ trùm, The Headsman mặc trọng giáp đội vương miện. Mỗi mẫu dùng 17 khớp và một lượt vẽ. Chạy `node qa/kurome/guards.mjs close` để xem [ba mẫu](../../work/record/kurome/court/close/lineup.png) và [góc giao chiến](../../work/record/kurome/court/close/fight1.43.jpg) từ các tư thế trong game.

| Chốt mục tiêu → va chạm (giây) | Đòn đánh | Sát thương Hard | Cách đối phó |
|---|---|---:|---|
| 0,99 → 1,76 | The Rook hạ giáo và đâm thẳng | 2.041 | Bước ngang hoặc đỡ |
| 1,79 → 2,55 | The Mourner vặn hông, quét lưỡi hái | 2.262 | Áp sát vào khoảng trống trong cung chém, ra sau lưng hoặc ra ngoài mép cung |
| 2,58 → 3,36 | The Headsman bật lên, bổ rìu xuống | 2.743 | Rời vòng báo ngay khi thấy điểm đáp |
| 3,40 → 4,34 | Kurome hút bóng về kiếm rồi lao xuyên qua vị trí đã khóa | 4.004 | Bước ngang hoặc đỡ nhát chém chéo |

Hai sợi sáng quấn quanh cán thương của The Rook và gặp nhau tại mũi. Lưỡi hái của The Mourner vẽ một cung lõm, chừa khoảng trống sát chân. Rìu của The Headsman bổ xuống, tách hai hàng vết nứt kể cả khi đánh hụt. Kurome thu chỉ về kiếm rồi chém chéo một đường đỏ viền trắng ngà. Cả bốn vệt vũ khí dùng chung một lượt vẽ.

Vệt lưỡi hái, rìu và kiếm nối các vị trí liên tiếp của lưỡi vũ khí trong sân. Khi các khung hình cách nhau quá ít, lần lấy mẫu mới thay thế điểm gần nhất để vệt giữ được độ cong. Vòng sóng chỉ xuất hiện lúc triệu hồi. Tia va chạm trên người Liora chỉ bật khi trúng đòn hoặc đỡ thành công.

Ba cú va làm khựng lần lượt 19, 27 và 44 mili giây khi mất máu hoặc đỡ giáo. Né thành công thì nhịp di chuyển liên tục. Các mốc trong bảng tính theo đồng hồ chiêu. Bụi, tia lửa và cánh hoa sau va chạm không gây thêm sát thương.

Cả mười bộ vũ khí đều có thể đỡ mũi giáo và nhát chém cuối bằng cách bắt đầu một đòn đánh thường trong 0,13 giây trước khi trúng. Mỗi lần đỡ thành công làm Kurome mất 3.200 điểm thế. Từ giây 4,58 đến hết chiêu, đánh vào Kurome gây sát thương thế gấp 1,85 lần.

Cùng một vị trí khóa điều khiển vùng báo, đường lao và va chạm. Khi Liora áp sát, Kurome lùi lấy đà trong phạm vi mép sân. Ba tàn ảnh lưu ba tư thế thật của cả người lẫn kiếm. Khi xoay góc nhìn, tay sứ, lụa và áo choàng phía trước mờ đi quanh nhân vật. Khi lính xuất hiện xa hơn do người chơi ở sát mép sàn, cổ tay hạ thấp xuống để tránh thanh máu. Tắt bloom và giảm chuyển động vẫn giữ vùng báo, cạnh lưỡi kiếm và các tư thế.

Chín bản thu nguồn do Stable Audio 3 Medium tạo được phối thành 13 âm thanh. Hai tiếng va kim loại có thêm lớp ivory từ bộ bloodline. Chạy `python3 work/sound/kurome/retainers/generate.py <đường-dẫn-optimized/mlx>` để tạo nguồn còn thiếu, sau đó `python3 work/sound/kurome/retainers/mix.py` để phối lại. Tiếng chạm vũ khí dùng chung mốc với sát thương.

Chạy `npm test` và `HARD=1 node qa/kurome/clear.mjs` để kiểm tra chiến đấu. Với Vite ở cổng 5177, chạy `node qa/kurome/retainers.mjs` để kiểm tra vị trí mũi kiếm, vùng báo, camera, các tư thế, hình học vũ khí, âm thanh và dọn hiệu ứng khi ngắt chiêu. Có thể đặt `HZ=30`, `HZ=60` hoặc `HZ=120` khi chạy bài kiểm tra để đối chiếu đường vũ khí và thời gian xuất hiện vòng triệu hồi. Chạy `RETAINERS=1 sh qa/kurome/hard.sh` để quay lại bằng bot. Thêm `ALL_HITS=1` để đứng yên nhận đủ bốn đòn, `CONTACT=1` để nhận đủ ba đòn và đỡ nhát cuối, hoặc `TOUCH=1` để giả lập cảm ứng với bloom tắt và giảm chuyển động.

Các clip chạy ở tốc độ thật, có tiếng game. Kịch bản đặt vị trí ban đầu và chọn chiêu, sau đó chỉ gửi lệnh di chuyển và tấn công. Bản cảm ứng giữ khoảng cách mở màn mặc định. Các cột dưới ghi đỉnh riêng trong lúc chiêu đang chạy. Trước chiêu, riêng hiệu ứng dùng 0 lượt vẽ. Tốc độ thu khung hình trên Chrome không phản ánh hiệu năng điện thoại thật.

| Bản quay Chrome trên máy tính | Lượt vẽ trước chiêu → đỉnh | Lượt VFX đỉnh | Tam giác đỉnh | Khung hình thu được mỗi giây |
|---|---:|---:|---:|---:|
| 1280 × 720, trúng cả bốn đòn | 26 → 36 | 6 | 513.512 | 60,14 |
| 1280 × 720, trúng ba đòn và đỡ nhát cuối | 26 → 37 | 7 | 523.662 | 60,14 |
| 1280 × 720, né ba đòn và đỡ nhát cuối | 26 → 37 | 7 | 523.626 | 60,15 |
| 844 × 390, cảm ứng giả lập, giảm chuyển động, tắt bloom | 23 → 33 | 6 | 505.881 | 60,14 |

### Eternal Sisterhood · Nghi thức đoàn tụ

**Eternal Sisterhood** kéo dài 36,8 giây. Giây 5,70 Kurome chém qua vị trí đã chốt. Giây 7,42 Akame cắt qua chính vị trí ấy từ góc khác. Giây 9,50 hai chị em kẹp chéo tại chỗ đứng mới.

Dẫn đường kiếm của Akame qua tâm hoa hồng cho đến khi hoa trắng. Nghe tiếng chốt rồi bước ngang ra khỏi đường kiếm. Ba nhát cắt ở giây 13,70, 19,45 và 25,05 có thời gian rời đường lần lượt là 1,38, 1,22 và 1,04 giây. Đứng yên trên hoa sẽ trúng đòn. Cẩn thận cú chặn của Kurome ở giây 15,50 và 21,18, vùng hoa đỏ ngoài mép sân lấn vào sâu hơn ở lần hai.

Giây 28,60 chọn một trong hai cánh trắng. Giây 32,10 chỉ còn nửa bên kia sau khi hoa xoay. Hai lần này cần đứng trong vùng trắng, lướt xuyên không cứu được. Mỗi dây cắt được tăng 0,59 đơn vị vào mỗi bên tại phần rộng nhất của cánh. Cắt đủ ba dây thì Akame ôm lại em, để lại hoa trắng và Kurome mất thế 2,75 giây sau chiêu. Còn dây thì cánh tay Akame buông thõng, Kurome chỉ giữ được bông hoa đỏ và không có cửa sổ phá thế.

### Eternal Sisterhood V4 · Hoa hồng và kính thánh đường

Các mốc dưới tính từ đầu chiêu. Hai clip có khoảng nửa giây lấy đà. Vùng báo đỏ trên sàn vẫn chỉ đường gây sát thương. Quạ đánh dấu ai ra kiếm và chỗ hai đường kiếm gặp nhau. `bladeContact` trong [bond.js](../../src/kurome/bond.js) tính điểm này cho cả bóng dưới sàn, quạ và camera. Khi dụ trượt, điểm rơi vẫn nằm trên đường kiếm đã chốt.

| Mốc trong chiêu | Chuyển động và dấu hiệu để đọc đòn |
|---|---|
| 5,70 và 7,42 giây | Năm lông vũ chụm vào mũi kiếm trước 1,13 giây. Quạ thu cánh từ −420 đến −184 ms, lao tới từ −168 ms, xòe cánh từ −105 đến +67 ms, nghiêng mình bay khỏi điểm chạm sau +193 ms. Lông ngoài tách dần và biến mất trong 1,06 giây. Quạ của Kurome bay vút lên, màu đen pha đỏ thẫm, mép đồng. Quạ của Akame bổ xuống, màu ngà, xám tím và trắng sứ. |
| 9,50 giây | Hai con quạ giao nhau ở chỗ hai đường kiếm cắt nhau, tách về hai hướng. Cánh hoa bung thấp giữa hai thân quạ. |
| 13,70 / 19,45 / 25,05 giây | Khi chém đứt dây, quạ trắng thoát khỏi nút hoa. Dụ trượt thì bóng quạ đỏ bị kéo ngược xuống. |
| 15,50 và 21,18 giây | Từng cụm hoa từ mép sân bò vào đến ranh giới gây sát thương, lần lượt cách tâm 9,2 và 7,2 đơn vị. Nụ nhô lên từ khoảng −1,17 giây, dừng ngắn ở −210 ms rồi bung lệch nhịp quanh lúc quạ đánh. Viền cánh đạt đỉnh ở +20 đến +40 ms, hoa tàn từ +130 đến +930 ms. Chừa trống đường kiếm. |
| 28,60 giây | Từ 26,78 giây, hai sợi chỉ ở cổ tay Akame kéo hai nụ hồng lên. Chị giữ tay từ −270 tới −159 ms rồi giật xuống. Mỗi bông có 34 cánh cong xếp năm lớp, bung từ −95 tới +94 ms. Sắc đỏ ở mép cánh đạt đỉnh từ +27 đến +63 ms. Hai luồng cánh hoa bay ra hai phía, tách khỏi dây và tan đi trong lúc Liora chuyển chỗ né. |
| 32,10 giây | Sau cú đầu, họa tiết cửa kính hiện dần dưới chân người chơi. Ánh sáng dịu xuống, các mối ghép hiện rõ. Đúng nhịp phán quyết, cửa kính vỡ từ tâm còn sàn tách từ ngoài vào. Đỉnh sáng kéo dài từ +15 đến +27 ms. Mảng giữa rơi xuống vực, hai bên lật lên như mở màn sân khấu. Cánh trắng và đỏ mở sau lưng Akame, đôi quạ bay ra. Cánh trắng trên sàn chỉ nơi trú đến khi tính sát thương. |
| 33,51–36,11 giây | Khi hai chị em ôm nhau, cửa kính hoa hồng chuyển xanh nếu đã cắt đủ dây, đỏ nếu còn dây. Akame mờ dần cả người trong tư thế ôm. Từ 35,12 giây, con quạ trắng cuối cùng bay lên sau vai chị hoặc quạ đỏ bị kéo xuống. Máy quay trở về sân khi chỉ còn Kurome và bông hoa. |

### Dựng hình và kiểm tra

- [briar.js](../../src/kurome/briar.js) dựng hai nhóm hoa dùng chung hình học trong mỗi nhóm và một nhóm cánh rời. [roseglass.js](../../src/kurome/roseglass.js) ghép 112 mảnh kính có độ dày thành một hoa cửa sổ, cùng một bộ hình dùng hai lần cho sàn và tường. Từng mảnh có tâm xoay, độ trễ và quỹ đạo riêng. [duet.js](../../src/kurome/duet.js) đặt cánh theo trâm áo khi Akame thu nhỏ trở lại. [sister.js](../../src/kurome/sister.js) chỉnh độ cao và tỷ lệ đồng bộ lúc chạm sàn, giữ nguyên model và texture.
- [corvid.js](../../src/kurome/corvid.js) và hoa dùng chung ảnh nhiễu 128 × 128. Các lớp hiệu ứng đọc màu và độ sâu cảnh để giữ rõ nhân vật. Giữ HDR half-float khi có hỗ trợ, ngưỡng bloom 1,05 và `focusImpact` của game. MSAA 2 mẫu trên máy tính, tắt trên cảm ứng. Không thêm đèn động. Giảm chuyển động tắt khúc xạ trên cánh, rút ngắn quãng bay, giảm từ 13 xuống 9 cụm hoa, từ 26 xuống 10 cánh rời mỗi bông và từ 16 xuống 8 quạ nhỏ ở đoạn cuối.
- Chạy `node qa/kurome/sister-stage.mjs` và `BOUND=1 node qa/kurome/sister-stage.mjs` để kiểm tra 44 mốc mỗi nhánh. Lần hai đổi góc, tắt bloom và bật giảm chuyển động. Kiểm tra tâm hoa so với ranh giới gây sát thương, độ cao hai nụ, chuyển cảnh kính vỡ, tiếp đất ở giây 33,31 và 33,83, thu hồi hiệu ứng và kết cục. Cắt đủ ba dây mở cửa sổ 2,75 giây, còn một dây thì không mở.
- Hai bản quay Chrome chạy liên tục với điều khiển tự động. Dùng `SISTERS=1 sh qa/kurome/hard.sh` cho nhánh cắt đủ ba dây và `SISTERS=1 TOUCH=1 sh qa/kurome/hard.sh` cho nhánh còn một dây. Đỉnh dưới đây lấy riêng lúc thi triển. Tốc độ ghi tính cả lần quay, gồm phần trước và sau chiêu.

| Chrome | Lệnh vẽ khi đấu thường | Đỉnh trong chiêu | Đỉnh lớp hiệu ứng riêng | Đỉnh tam giác toàn cảnh | Khung hình ghi mỗi giây |
|---|---:|---:|---:|---:|---:|
| Máy tính 1280 × 720 | 25 | 40 | 7 | 740.811 | 59,83 |
| Cảm ứng giả lập 844 × 390, giảm chuyển động và tắt bloom | 22 | 38 | 8 | 720.088 | 59,91 |

Đã chạy 217 bài kiểm tra và mô phỏng toàn trận Hard với cả sáu vũ khí. Hai clip quay từ máy chủ phát triển. Bản cảm ứng giả lập chạy trên máy tính, chưa đo trên điện thoại thật. Bản offline đã kiểm tra vào trận, đổi vũ khí, tấn công, tạm dừng và trở về Expeditions trên cả hai kích thước màn hình. Chưa chạy lại trọn chiêu từ file offline.

Nhạc và tiếng động được dựng từ chín bản Stable Audio 3 Medium MLX trong work/sound/kurome/bloodline. Sáu lời thoại dùng một lần thu Eleven v4, giọng Yuki (JTlYtJrcTzPC71hMLOxo), tệp kurome-ja.wav. Từ thư mục gốc chạy `python3 work/sound/kurome/bloodline/mix.py` để phối lại. Nhạc và lời dùng chung đồng hồ chiêu, tiếng kiếm và chốt dây phát theo sự kiện.

[Akame dùng trong trận](../../public/assets/akame-ritual.glb) giữ bộ xương Mixamo và texture nhúng của tệp Meshy. Chạy `python3 work/akame_weights.py` rồi `python3 work/akame_ritual.py` với đường dẫn GLB gốc nếu nằm ngoài Downloads. Bước hai kiểm tra chỉ tọa độ UV thay đổi giữa hai bản. `node qa/kurome/mixamo.mjs` so sánh mặt, khớp và các chuyển động với tệp gốc.

Chạy `npm test` để kiểm tra mốc máu, biên vùng đánh, lựa chọn trái và phải, hai kết cục và nhịp va chạm. `HARD=1 node qa/kurome/clear.mjs` chạy mô phỏng sáu vũ khí. Khi Vite chạy ở cổng 5177, `bash qa/kurome/hard.sh` quay hai chiêu theo thứ tự cố định. Thêm `TOUCH=1` để kiểm tra giao diện cảm ứng giả lập và bỏ lỡ nút thứ hai. Thêm `FULL=1` riêng để chạy trận tự động từ đầy máu theo lịch ra đòn của game.

## Bản nghiên cứu cũ từ Sis.png

[Xoay nhân vật](http://127.0.0.1:5177/qa/kurome/akame.html) · [Bản xem offline](../../Akame-Viewer.html) · [GLB](../../public/assets/akame.glb) · [Cảnh trong nghi lễ](../../Aerfall-Akame.mp4)

Bản GLB toàn thân mở mắt ở tư thế chữ T. Khung xương có 24 khớp, gồm hai nhóm điều khiển mắt và mí riêng, hai khóe miệng, tóc, cà vạt và một nhóm ngón cho mỗi tay. Tư thế ôm, nét mặt, vương miện và dây chỉ được điều khiển trong game tại `src/kurome/sister.js`. Cảnh triệu hồi chỉ để lộ thân trên. Cận cảnh diễn ra từ giây 1,09 đến 2,66 nếu không bật giảm chuyển động.

Từ thư mục dự án, chạy `node work/sister.mjs ../Sis.png` với ảnh gốc 1536 × 1024 để dựng lại GLB. Sau đó chạy `node work/sister-viewer.mjs` và `npm run offline` để đóng gói. `node qa/kurome/sister-rig.mjs` kiểm tra trọng số, khớp tay trái phải và pháp tuyến. Với Vite đang chạy ở cổng 5177, `node qa/kurome/sister.mjs` và `node qa/kurome/sister-stage.mjs` ghi các góc model và các mốc nghi lễ vào `work/record/kurome/sis/`.

## Cận mặt Kurome

[Trên là trước, dưới là sau](face/comparison.jpg) · [Chính diện](face/0.png) · [45°](face/45.png) · [90°](face/90.png) · [−45°](face/-45.png) · [−90°](face/-90.png) · [Mở màn](face/intro.png) · [Tám tư thế chiến đấu](face/moves.jpg)

Khi ẩn tóc, trên da vẫn có dấu lọn tóc. Khi ẩn mặt, trên mái vẫn có màu da và nét mắt. Mái và mặt có vùng UV riêng. Ở phần trước mắt có khoảng cách giữa hai lớp hình học. Một số mép chạm nhau gần thái dương. Sai màu nằm sẵn trong ảnh màu gốc. Lớp phủ cũ theo độ sâu cũng bỏ sót các chóp tóc.

Bản sửa lấy mẫu từ chính tóc, má, nét mày và mi còn sạch trên cùng bản đồ màu 2048 × 2048. Hai vùng mắt được khóa trừ viền lòng trắng bị lem và khoảng đệm. Không đổi mesh, UV, dữ liệu xương hay chuyển động. Bản gốc và mã tô màu cũ nằm tại [thư mục sao lưu](../../work/backup/kurome-face-93e1430/).

[So sánh riêng tóc mái](face/fringe.png) gồm bản gốc bên trái, bản đầu sau khi làm sạch mặt ở giữa và bản đã chỉnh lại độ mềm bên phải. Màu tóc phủ kín đến tận đỉnh tam giác từng làm lọn giữa trông dài thêm 26 px. Trong ảnh chính diện 1080 × 1080, điểm cuối của lọn giữa lần lượt ở (583, 721), (592, 747) và (582, 720). Phép đo lấy hàng tối cuối cùng giữa trán với kênh đỏ dưới 158, rồi lấy trung vị theo chiều ngang. Số đo chỉ áp dụng cho điểm cuối ở góc này.

Ba vùng UV của mái dùng kênh alpha để giữ chuyển sắc ở đuôi tóc. Game vẽ riêng 508 tam giác này bằng cùng khung xương với đầu. Trình xem GLB dùng ngưỡng cắt alpha có thể hiện viền cứng hơn trong game. Khi đổi topology cần kiểm tra lại ba vùng trong `src/kurome/fringe.js` trước khi tạo bản đồ màu.

Để tạo lại đúng bản này từ bản sao lưu, chạy `node work/kurome-portrait.mjs public/assets/kurome.glb`. Lệnh `node work/kurome.mjs` chỉ dựng bản thân người trước khi sửa mặt. Để kiểm tra, chạy `node qa/kurome/model.mjs`. Khi máy chủ game chạy ở cổng 5177, dùng `BEFORE=1 node qa/kurome/face.mjs` rồi `node qa/kurome/face.mjs` để chụp lại hai bộ ảnh ở cùng tư thế. `CLIP=1 node qa/kurome/face.mjs` ghi các khung hình mở màn vào `work/record/kface/clip`.
