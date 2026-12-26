from atlasmap import *
def readout(name,views):
 m=Mesh(name);tex=read(P/'textures'/('IceQueen_'+name+'.png'))
 for title,yaw,pitch,center,span,ratio in views:
    c=view(name,800,yaw,pitch,span,center,ratio)
    img,d,ids=paint(m,tex,c)
    write(P/'qa'/(title+'.png'),img)
if __name__=='__main__':
 readout('Body',[('Boots',41,0,(0,143,10),305,1),('hand',0,62,(470,948,-10),176,1.25),('bhand',134,-52,(-474,952,-10),180,1.3),('band',-58,0,(0,562,10),255,1.05),('belt',-41,5,(0,821,15),330,1),('dress',173,0,(0,598,-110),590,1),('arm',65,26,(260,910,-36),396,1.4),('chest',10,0,(0,937,20),280,1.65)])
 readout('Hair',[('back',180,0,(0,1107,-60),323,1),('fringe',0,-17,(0,1140,18),267,1),('tilt',46,21,(0,1155,18),316,1)])
