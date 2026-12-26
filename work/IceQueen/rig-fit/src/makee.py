from pathlib import Path
s=Path("src/d.py").read_text()
s=s.replace("min(0.39,max(0,{sgn}*q-0.18)*(0.51+max(0,-e-0.31)*0.85))","min(0.455,max(0,{sgn}*q-0.18)*(0.66+max(0,-e-0.31)*1.20))")
s=s.replace('ctr.influence=.61','ctr.influence=.5').replace("ramp(h,330,419)*ramp(a,208,260)","ramp(h,316,435)*ramp(a,160,253)").replace('[0,14,50,50,22]','[0,9,27,20,12]')
s=s.replace("  gain=[.94,.97,.86][idx]", """  if idx>0:amt='min(0,'+side+','+str([0,.71,.42][idx])+'*min(l,r))'
  gain=[.94,.94,.78][idx]""")
s=s.replace('amt=side;gain=.49','amt=side;gain=.42')
s=s.replace("ax=[0,22,37,54,24,8,0]","ax=[0,15,32,39,24,8,0]")
s=s.replace("'14*max(0,-l)*f','-16*max(0,-l)*f','-2*max(0,-l)*f'","'22*max(0,-l,-0.56*r)*f','-24*max(0,-l,-0.56*r)*f','5*max(0,-l,-0.56*r)*f'").replace("0.7*max(0,-l)","0.47*max(0,-l,-0.56*r)").replace("0.52*max(0,-l)","0.68*max(0,-l,-0.56*r)")
s=s.replace("    o.data.vertices[idx].co.y*=1-.08*fac","""    o.data.vertices[idx].co.y*=1-.08*fac
    t=ramp(h,512,617)
    mixleg=.5*(1-np.clip(a/47,0,1))*(1-np.clip((h-615)/56,0,1))
    other='Right' if side=='Left' else 'Left'
    assign(o,idx,blend(H,blend(M+side+'UpLeg',M+other+'UpLeg',mixleg),t))""")
s=s.replace("753)/163","759)/149").replace("ramp(h,430,462)","ramp(h,423,483)")
Path('src/refine.py').write_text(s)
