# Thiên Kính · Âm thanh chiến đấu

[Nghe F trong game](../../Aerfall-Thien-Kinh-F-Mirrors.mp4) · [So sánh âm thanh trước và sau khi phối](../../Aerfall-Thien-Kinh-F-Volley-Compare.mp4) · [Nghe riêng loạt kiếm](../../work/record/zephyr/f-tempest/F-volley.wav) · [Mở bản offline](../../Aerfall-Thien-Kinh.html)

## Loạt kiếm của F

Từ giây 32 của clip mẫu, nhiều tiếng lưỡi kiếm lướt qua nhau trên nền trầm liên tục. Trong game, sáu mặt gương mở từ khung hình 109. Tiếng mở gương bắt đầu ở khung hình 111. Từ 120 đến 165 có 15 tiếng xé gió theo hướng từng thanh kiếm. Ba khoảng đầu dài 4 khung hình, các khoảng sau dài 3 khung hình. Bốn lần va chạm ở 137, 146, 155 và 164 dùng ba tiếng thép khác nhau. Khi đánh hụt, chỉ còn tiếng mở gương và kiếm bay trong đoạn này.

[Sound tạo bốn nguồn âm mới](../../work/zephyr/foley/volley/takes.json). [Bản phối](../../work/zephyr/volley.py) ghép các đoạn thép, gió và kính với tiếng rung kim loại cùng tiếng trầm tổng hợp. Chạy `python3 work/zephyr/volley.py` để xuất lại sáu tệp WAV.

[Combo trước lần sửa F này](../../Aerfall-Thien-Kinh-Mixed-Live.mp4) dùng tiếng mới cho J, Q, E và 8 nhát đầu của F. Hai tiếng nổ cuối F và toàn bộ R dùng âm thanh gốc. Trong [video đối chiếu trước khi chọn](../../Aerfall-Thien-Kinh-Steel-AB.mp4), mỗi cặp A và B dùng chung hình và được cân về −14,5 LUFS trước khi nén. A là bản gốc, B là bản thử. Bản chơi trực tiếp giữ mức âm lượng trong game.

## Nghe gì trong newweapon.mp4

Đây là bản âm thanh stereo đã trộn sẵn. Các mốc dưới đây dựa trên hình, âm nghe được và năng lượng từng dải tần. Không thể xác định chính xác các lớp âm gốc của nhà sản xuất từ bản trộn.

| Mốc trong clip | Chi tiết nghe được | Cách áp dụng |
| --- | --- | --- |
| 0,39–0,70 giây | Tiếng bén ở dải cao nổi lên khoảng 0,42 giây. Phần trầm nở muộn hơn, khoảng 0,52 giây. Sau đó còn một vệt thép rung mảnh. | Cho cạnh kiếm chạm ngay khung hình trúng đòn. Để lực dồn lên sau khi lưỡi kiếm bắt đầu cắt. |
| 1,70–3,47 giây | Các nhát ngắn san sát, xen tiếng kim loại và tiếng xé. Cú cuối kéo dài qua khoảng trống sau chuỗi. | Rút ngắn tiếng kiếm phụ của J3 và Q. Đặt hai bên gương lệch trái, phải để nghe rõ hướng. |
| 9,25–10,55 giây | Trước khi bổ xuống có tiếng rít đi lên. Tiếng vỡ bật ở khoảng 9,85 giây, dải trầm đạt đỉnh gần 9,96 giây. | E có ba nhát ngắn cách nhau 0,10 giây. Cú tiếp đất thêm tiếng đá nứt bên dưới tiếng gương vỡ. |
| 23,0–28,7 giây | Một lớp âm ngân mở ra, hai tiếng thép tách nhau, rồi tiếng đổ vỡ trầm lan rộng. | R giữ nguyên toàn bộ bản gốc từ lúc bay lên đến khi hai đợt sóng tan. |
| 30,45–35,10 giây | Sau loạt đánh nhanh có một cú ghim, một nhịp lấy đà rồi tiếng xé khoảng 34,35 giây. Phần trầm đạt đỉnh gần 34,43 giây. | Tiếng thanh kiếm thứ 15 gối lên phần lấy đà ở khung hình 165. Hai cú nổ ở 194 và 229 cùng đuôi âm giữ nguyên bản gốc. |

## Độ chênh giữa nhát phụ và nhát chốt trước lần sửa loạt kiếm

Đo 100 mili giây đầu từ mỗi lần trúng trên hai bản chạy cùng chuỗi phím ở 60 khung hình/giây, sau bộ nén âm của game. Với một loạt nhát phụ, lấy trung bình năng lượng của cả loạt. Số dB càng lớn, cú chốt càng nổi so với phần dẫn. Chỉ số này mô tả độ chênh âm lượng trong một đoạn ngắn. Chất thép, hướng âm và độ dài đuôi âm cần nghe trực tiếp.

| Đòn chốt | Mốc so sánh | Bản gốc | Bản phối trước |
| --- | --- | --- | --- |
| J3 | Hai nhát gương trước cú bổ | +0,9 dB | +5,1 dB |
| Q | Hai nhát hai bên | +1,1 dB | +4,3 dB |
| E | Ba thanh kiếm rơi | +2,4 dB | +6,3 dB |
| F | Cú ghim trước khi bung | +1,0 dB | +1,0 dB |
| R bổ xuống | Nhát đầu của R | +0,6 dB | +0,6 dB |
| R quật ngược | Nhát đầu của R | 0,0 dB | 0,0 dB |

Cả 29 thời điểm trúng đều giữ nguyên. Mỗi cú chém hụt vẫn có tiếng chuyển động của vũ khí, còn tiếng va chạm chỉ phát khi gây sát thương. Bộ hiện tại gồm 26 hiệu ứng mới phối từ 30 bản thu do Sound tạo và 15 tệp âm gốc giữ nguyên. Clip tham chiếu chỉ dùng để đối chiếu. [Nguồn âm](../../work/zephyr/foley/takes.json) · [Cách phối](../../work/zephyr/mix.py) · [Thời điểm phát](../../src/zephyr/moves.js)
