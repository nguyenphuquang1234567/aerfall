# Ice Queen v2 · Rig

Mở Ice Queen Rig.blend để tạo dáng. Pose Test.blend có bài kiểm tra riêng, nhấn Space để xem hoặc tới các frame 31, 61 và 91.

Chọn IceQueen_Rig và vào Pose Mode. Trong Armature Data → Bone Collections, bật Fingers, Sleeves, Skirt hoặc Hair để hiện xương phụ. Các nhóm này được ẩn lúc mở file. Root di chuyển cả nhân vật. Xương thân theo tên Mixamo, trục nghỉ và các khớp đã được đặt lại. Cần retarget khi dùng clip từ bộ xương khác.

Rig FK có 159 xương. Trong Blender, thuộc tính Skirt follow trên armature điều chỉnh độ nâng váy theo đùi. Xương gốc của các dải váy dùng trục X và các dải tóc sau dùng trục Y có driver. Dùng những đốt tiếp theo để chỉnh dáng. Các phần này không mô phỏng va chạm. Khi co gối cao hoặc xoay mạnh, kiểm tra tà trước, mặt trong tay áo và lọn tóc sát vai.

FBX và GLB chứa xương, trọng số và texture. Driver chỉ chạy trong Blender. Khi xuất chuyển động cần bake cả các xương phụ. FBX NoHair dùng cùng hệ xương để chia sẻ chuyển động, chỉ bỏ mesh tóc.
