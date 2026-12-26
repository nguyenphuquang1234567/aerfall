from base import *
m=Mesh('Body')
for name,y,tilt,res,span,tar in [('back',180,0,1180,1235,(0,535,0)),('side',-74,3,930,1235,(0,535,-44)),('outfit',0,0,1040,555,(0,836,0)),('train',180,0,810,770,(0,660,-12)),('shoes',17,0,790,435,(0,187,5))]:
    c=view('Body',res,y,tilt,span,tar)
    write(P/'qa'/(name+'.png'),clay(m,c))
