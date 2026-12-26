from pathlib import Path
s=Path("src/k.py").read_text().replace("clearance*({lift}+min","clearance*(-{lift}+min").replace("1,f'{sgn}*clearance*{lift}'","1,f'{-sgn}*clearance*{lift}'").replace("0.91*max(0,-({sgn})*q-.16)","0.77*max(0,-({sgn})*q-.16)")
s=s.replace("   elif (reg[idx].startswith", """   elif g in [5,47] or (g==0 and 41<a<=151 and 242<h<346):
    top=blend(C,M+side+'Shoulder',ramp(a,41,115)*ramp(h,346,296))
    assign(o,idx,blend(top,M+side+'Arm',ramp(a,65,151)*max(ramp(h,346,310),ramp(a,90,117))))
   elif (reg[idx].startswith""")
Path("src/refine.py").write_text(s)
