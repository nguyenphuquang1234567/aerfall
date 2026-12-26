"""Final silhouette offsets measured on a registered orthographic render."""
from refine import *
def gentle(y,knots,w):return flowing(y/1000-.75,[(u/1000-.75,val) for u,val in knots],w/1000)
def align():
    V,Q,K=load('Body','finish')
    x,z,d=V.T
    a=abs(x); s=np.sign(x);y=1282-z
    cuff=smooth(a,270,410)*smooth(a,502,425)*smooth(y,246,303)
    x-=s*cuff*gentle(y,[(220,6),(300,9),(386,14),(556,22),(660,22)],20)
    z+=cuff*4.0*smooth(y,515,630)
    # Center the dangling crystals 211 pixels from the midline and lift the trailing hem.
    skirt=smooth(y,573,702)*smooth(a,97,162)*(a<347)
    z+=skirt*gentle(y,[(550,0),(650,0),(723,-7),(781,-3),(824,14),(916,45),(978,66),(1050,69),(1150,89)],16)
    width=gentle(y,[(510,1),(660,.935),(755,.919),(806,.907),(866,.85),(955,.844),(1040,.824),(1170,.818)],19)
    x*=1.-skirt*(1.-width)
    # Partial boot and ankle correction on both sides.
    boot=np.isin(K,[12,16,18,20,34,36,37,41]) * smooth(y,1142,1275)
    x-=(x-48*s)*boot*.099
    # Maintain a small, natural space between the legs.
    inside=np.isin(K,[10,11,17,19,22,33,43])
    x[inside]+=s[inside]*3.4*smooth(y[inside],648,681)*smooth(y[inside],889,770)
    # Keep the five-fingered palms level with the original reference.
    z-=4.7*smooth(a,410,545)
    print('Body',quad_metrics(V,Q))
    save('Body',V,Q,K,'aligned')
    V,Q,K=load('Hair','finish')
    x,z,d=V.T
    y=1282-z
    # Ease in the back locks near the shoulders, keeping the tips fanned out.
    x*=1-.13*np.exp(-((y-346)/87)**2)*smooth(abs(x),102,167)*smooth(d,5,-56)
    # Reduce the point on the thin temple loop next to the crystal.
    print('Hair',quad_metrics(V,Q))
    save('Hair',V,Q,K,'aligned')
    save('Head',*load('Head','finish'),'aligned')
if __name__=='__main__':align()
