from shell import *
def soft_ear(n):
    V,Q,L=load('Head','cap')
    x,y,d=V.T
    s=smooth(abs(x),45,65)*np.exp(-((y-1107)/23)**2-(d/24)**2)
    x-=np.sign(x)*s*n
    save('Head',V,Q,L,'finish')
    V,Q,L=load('Hair','cap')
    M,D,sa,N,sc,bd=edgegeom(V,Q)
    orig=V.copy()
    # Fair the crease between the occipital mass and inner nape layer.
    x,z,d=orig.T
    w=smooth(z,987,1052)*smooth(z,1164,1110)*smooth(d,40,2)*smooth(abs(x),10,50)*(L==1)
    for j in range(4):
        lap=M@V-V
        lap[bd]=(D@V-V)[bd]
        V+=.42*w[:,None]*lap
    x,z,d=V.T
    x+=np.sign(x)*np.exp(-((z-1106)/25)**2-((d-4)/23)**2)*smooth(abs(x),28,61)*smooth(abs(x),93,70)*float(sys.argv[2])
    print('hair',quad_metrics(V,Q))
    V=optimize(V,Q,L,'Hair')
    save('Hair',V,Q,L,'finish')
    save('Body',*load('Body','cap'),'finish')
if __name__=='__main__':soft_ear(float(sys.argv[1]))
