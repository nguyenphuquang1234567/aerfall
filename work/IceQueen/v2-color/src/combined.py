from atlasmap import *
cams=[
('front',0,0,(0,637,0),1357,1),('port',-24,1,(0,1080,9),410,.95),('fr',0,-9,(0,1125,0),325,1.1),('rise',-42,-29,(0,1118,0),300,1),
('belt3',28,10,(0,835,71),354,1.14),('back3',159,1,(0,637,-100),1348,.87),
('left',-57,2,(0,899,-30),863,.91),('rear',180,0,(0,638,-70),1348,1),
('head3',64,-2,(0,1113,24),376,1),('face3',43,3,(0,1117,27),325,1),
('frontb',0,0,(0,725,-35),572,.98),('neck',60,-15,(0,1068,20),150,1.2),('jaw',-45,-15,(0,1068,20),150,1.2)]
def run():
 meshes={n:(Mesh(n),read(P/'textures'/('IceQueen_'+n+'.png'))) for n in ['Head','Body','Hair']}
 for title,yaw,pitch,center,span,ratio in cams:
    if sys.argv[1:] and title not in sys.argv[1:]:continue
    c=view('Body',1600 if span>530 else 1060,yaw,pitch,span,center,ratio)
    merged=np.zeros((c.h,c.w,3),'uint8');merged[:]=[51,64,88];depth=np.full((c.h,c.w),-1.e5,'f')
    for name,(m,tex) in meshes.items():
        if name=='Hair' and title in ('neck','jaw'):continue
        img,d,ids=paint(m,tex,c)
        b=d>depth
        merged[b]=img[b];depth[b]=d[b]
    write(P/'qa'/('Mix-'+title+'.png'),merged)
if __name__=='__main__':run()
