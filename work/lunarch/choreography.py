"""Blender blocking at 60 Hz. All controls are in the fighter's frame.
Arm controls: swing, raise, swivel, elbow flexion, forearm roll, wrist.
"""
rest = (-10,-55,9,29,27,12)
guard = (12,-35,23,47,20,13)
cock = (-29,17,32,43,-6,13)
reach = (60,-8,17,26,13,14)
high = (6,58,12,27,-12,12)
wide = (-17,-5,5,19,0,10)
trail = (-39,-21,6,19,13,9)
scoop = (-16,-38,9,27,15,11)
lift = (41,21,26,32,-11,11)
low = (50,-28,3,26,9,12)
cut = (60,-13,14,38,0,14)
hook = (63,-10,12,51,8,13)
fold = (20,-27,37,55,10,13)
lead = (27,-13,18,28,22,9)
floatarm = (-23,28,16,26,-23,9)

def k(f, dip, bend, twist, bank, split, width, shift, right, left, spin=0, tuck=0, drive=0, foot=0):
    return (f, dict(pelvis=[dip,shift,drive],chest=[bend,twist,bank],feet=[split,width,tuck,foot],
                    right=right,left=left,turn=[spin]))

def ready(f,spin=0):
    return k(f,-.065,5,-14,-2,.145,.19,.024,rest,guard,spin)

def load(f):
    return k(f,-.224,23,-53,10,.221,.248,.083,cock,fold,0,0,-.048)

def across(f):
    return k(f,-.18,24,52,-11,-.256,.247,-.084,hook,trail,0,0,.097)

def rise(f):
    return k(f,-.115,-5,-49,9,.242,.242,.075,wide,lift,0,0,.053)

# Dips oppose the first hook. The second hand draws under it, then rises.
clips = {
'wake': [ready(0),k(5,-.245,30,-27,8,.216,.225,.048,scoop,guard,0,0,-.046),
         k(9,-.17,3,13,-7,.22,.245,-.07,wide,high,0,0,.01),
         k(13,-.11,-11,2,4,.22,.234,.01,floatarm,wide),load(18),ready(22)],
'fang': [ready(0),load(4),k(7,-.19,21,-20,7,.026,.23,.045,lead,guard,0,0,.008,-1),
         k(10,-.117,17,24,-10,-.208,.227,-.056,reach,trail,0,0,.088,-.28),
         across(14),across(16),ready(24)],
'rake': [across(0),k(5,-.253,29,57,11,-.216,.264,-.08,fold,scoop,0,0,-.01),
         k(8,-.242,28,25,16,.023,.25,-.022,wide,low,0,0,.018,1),
         k(11,-.15,12,-22,8,.208,.235,.063,trail,reach,0,0,.117,.34),
         rise(15),rise(17),ready(26)],
# Jump with the rear knee leading. Right hook before the turn, left as the
# feet reverse. Whole-body spin is continuous, including the final 30 degrees.
'reel': [rise(0),k(5,-.25,28,-53,6,.236,.234,.09,cock,guard,0,0,-.026),
         k(10,-.078,15,21,-17,-.185,.207,-.064,cut,wide,18,.63,.05),
         k(14,-.049,13,38,-23,-.19,.176,-.025,hook,trail,98,.97),
         k(18,-.046,18,6,-11,-.14,.156,.02,wide,cock,236,.99),
         k(22,-.099,18,-26,14,.14,.21,.058,trail,reach,337,.58,.08),
         k(26,-.215,32,-41,6,.223,.246,.079,trail,lift,360,0,.041),
         k(28,-.18,22,-39,6,.225,.248,.051,wide,lift,360),ready(38,360)],
'sunder':[rise(0),k(6,-.074,-17,-23,-8,.151,.188,.024,high,high,0,.49,-.03),
          k(10,-.1,6,28,-17,.078,.2,-.049,floatarm,lead,0,.51,.015,-.8),
          k(13,-.156,24,-16,12,.19,.218,.042,trail,reach,0,.34,.084),
          k(16,-.182,16,-34,11,.06,.24,.04,wide,wide,0,.29,.032,-.84),
          k(21,-.265,35,32,-8,-.258,.274,-.084,reach,trail,0,0,.112),
          k(24,-.276,38,54,-14,-.265,.276,-.096,hook,trail,0,0,.084),
          k(27,-.203,21,33,-10,-.24,.256,-.052,cut,wide),ready(37)],
'bloodstep':[ready(0),k(3,-.237,37,-33,12,.19,.224,.051,guard,wide,0,0,-.036),
             k(7,-.101,44,-12,27,-.13,.176,.04,trail,wide,0,.89),
             k(12,-.082,41,23,30,-.24,.155,-.029,wide,trail,0,1),
             k(15,-.127,28,46,18,-.25,.182,-.073,cut,trail,0,.77,.084),
             k(18,-.213,31,43,-4,-.214,.235,-.067,hook,wide,0,0,.061),
             k(23,-.18,19,33,-8,-.196,.244,-.046,guard,cock),ready(29)],
'riposte':[across(0),k(5,-.231,21,55,-11,-.199,.239,-.081,fold,cock,0,.21,-.052),
           k(9,-.081,-4,15,5,.036,.173,.015,wide,lead,0,.69,.012),
           k(12,-.081,12,-27,13,.189,.194,.064,trail,reach,0,.78,.102),
           k(15,-.134,11,-47,8,.154,.221,.047,cock,wide,0,.65,-.011),
           k(19,-.223,29,18,-13,-.22,.241,-.07,reach,trail,0,.23,.091),
           across(24),ready(33)],
'moonfall':[ready(0),k(5,-.29,32,28,-11,-.193,.249,-.066,lead,scoop,0,0,-.042),
            k(10,-.075,-11,43,-16,-.15,.186,-.034,high,wide,-47,.56),
            k(15,-.038,-17,6,-7,-.118,.156,.018,floatarm,high,-193,1),
            k(20,-.093,-14,-49,9,.199,.194,.065,high,floatarm,-343,.65,-.078),
            k(23,-.114,-9,-53,13,.22,.212,.08,high,wide,-355,.41,-.084),
            k(25,-.159,6,-21,8,.121,.239,.04,lead,wide,-360,.18,.004,-.72),
            k(27,-.267,34,28,-12,-.233,.267,-.093,cut,trail,-360,0,.131),
            k(31,-.317,41,55,-17,-.273,.28,-.102,hook,trail,-360,0,.112),
            k(37,-.303,37,53,-16,-.266,.28,-.091,hook,trail,-360,0,.101),
            k(46,-.188,15,28,-8,-.18,.251,-.057,lead,wide,-360,0,.038),
            k(54,-.106,-6,-28,5,.127,.218,.046,wide,guard,-360,0,-.016,.9),ready(64,-360)]
}
