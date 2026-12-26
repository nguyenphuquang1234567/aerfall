s=open('rig.py').read().replace("if g==0 and h<263:return neck(h)","if g==0 and h<263 and a<41:return neck(h)").replace("if g==0 and a>41 and h<346:return mix(C,p+'Shoulder',smooth(a,41,105)*smooth(h,346,291))","if g==0 and a>41 and h<346:return mix(C,mix(p+'Shoulder',p+'Arm',smooth(a,74,151)),smooth(a,41,100)*smooth(h,346,291))")
s=s.replace('  return chain(h,[H,p+','  if g==10 and h<666:return mix(H,p+"UpLeg",smooth(h,530,632)*(.34+.66*smooth(a,0,51)+(1-smooth(a,0,51))*.66*smooth(h,609,666)))\n  return chain(h,[H,p+')
s=s.replace("if digit=='Thumb':t=min(t,(d-26)/15)","if digit=='Thumb':t=min(t,(d-30)/19)\n   else:t=min(t,(a-516)/42)")
s=s.replace('[.97,1.03,.89,.25,.72,.93,.94,.93,.72,.25,.89,1.03]','[.84,.88,.70,.2,.63,.78,.83,.78,.63,.2,.70,.88]')
s=s.replace("if name=='Head':return {D:1}","if name=='Head':return {D:1}").replace(" if g in [6,52]:"," if g in [6,52]:")
s=s.replace("  if a>439:", "  if a>439:").replace("  return mix(normal,hang,smooth(h,320,399)*smooth(a,211,277))","  return mix(normal,hang,smooth(h,320,399)*smooth(a,211,277))")
s=s.replace(" if h<444:return", " if h<444:return")
s=s.replace(" sets=[]",""" sets=[]
 weights=[]
 for idx,((x,z,d),g) in enumerate(zip(m['v'],m['l'])):
  weights.append(weight(name,x,1282-z,d,g))
 if name=='Body':
  adj=[[] for _ in weights]
  for e in o.data.edges:
   a,b=e.vertices;adj[a].append(b);adj[b].append(a)
  for iteration in range(4):
   out=weights.copy()
   for idx,((x,z,d),g) in enumerate(zip(m['v'],m['l'])):
    h=1282-z
    if not ((g==0 and (abs(x)>463 and abs(x)<532 and h<352 or 37<abs(x)<166 and 240<h<350)) or (g==10 and h<665)):continue
    avg={}
    for j in adj[idx]:
     for k,v in weights[j].items():avg[k]=avg.get(k,0)+v/len(adj[idx])
    out[idx]=mix(weights[idx],avg,.58)
   weights=out
""").replace("  ws=weight(name,x,1282-z,d,g)","  ws=weights[idx]")
s=s.replace("for col in arm.collections:","""for j in range(7):
 pb=rig.pose.bones['Hair%d.1'%j]
 pb.rotation_mode='XYZ'
 dr=pb.driver_add('rotation_euler',1).driver
 v=dr.variables.new();v.name='yaw';v.type='TRANSFORMS';t=v.targets[0];t.id=rig;t.bone_target=D;t.transform_space='LOCAL_SPACE';t.transform_type='ROT_Y'
 dr.expression='yaw*0.38'
for col in arm.collections:""")
open('rig.py','w').write(s)
