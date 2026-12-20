#include "surface.hpp"
Vec code(int i){return {float((i*61+44)%190+32),float((i*101+160)%223+26),float((i*157+8)%230+22)};}
int main(){
 mesh();
 Image uv(S,S);vector<int> owner(S*S,-1);int over=0,used=0;
 atlas(S,[&](int i,int x,int y,Vec b){uv(x,y)=code(chart[i]);if(owner[y*S+x]>=0)over++;else used++;owner[y*S+x]=i;});
 uv.save("bake/regions.png");
 cout<<"UV used "<<used<<", overlap "<<over<<" pixels\n";
 for(int k:{0,8,4,12,16,32}){
  Camera camera(k,false);
  Image mask;mask.open("bake/mask-"+num(k)+".png");
  Image labels(S,S),charts(S,S),overlap(S,S);
  int diff=0,uni=0;
  for(int i=0;i<S*S;i++){
    int j=camera.ids[i];
    if(j>=0){labels.d[i]=code(faces[j].id());charts.d[i]=code(chart[j]);}
    bool a=mask.d[i].r>127,b=j>=0;
    diff+=a!=b;uni+=a||b;
  }
  cout<<"camera "<<k<<", clay overlap "<<1.-diff/double(uni)<<", mismatch "<<diff<<"\n";
  labels.save("bake/parts-"+num(k)+".png");charts.save("bake/charts-"+num(k)+".png");
 }
}
