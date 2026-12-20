// Bake from six 2K Nano Banana 3 projections into Veyra's original TEXCOORD_0.
// Positions, UVs and camera vectors are in glTF coordinates (Y up).
#include "surface.hpp"
#include <set>
#include <numeric>
#include <tuple>
using V=Vec;
const V cloth{65,56,73}, ink{43,34,52}, hair{225,213,233}, plum{112,75,121}, gold{211,185,166}, skin{251,237,231};
vector<Camera> cams;
Image design;
float bandY[4096];
vector<vector<int>> silhouette;
vector<int> hairEdge,faceEdge;
// A one-pixel stair step in the ID mask becomes very visible in close-up.
// Trace the actual open edge in projection space for a continuous ink width.
struct Bangs {
    vector<pair<V,V>> segments;
    void prep(const Camera& camera) {
        map<array<float,6>,int> edges;
        for(const auto& f:faces) if(f.id()==7) {
            array<V,3> v{f.a.p,f.b.p,f.c.p};
            for(int i=0;i<3;i++){
                auto a=v[i], b=v[(i+1)%3];
                if(tie(a.x,a.y,a.z)>tie(b.x,b.y,b.z))swap(a,b);
                ++edges[{a.x,a.y,a.z,b.x,b.y,b.z}];
            }
        }
        for(const auto& [e,count]:edges) if(count==1){
            V a=camera.proj({e[0],e[1],e[2]}), b=camera.proj({e[3],e[4],e[5]});
            if(max(a.z,b.z)<50 || min(a.y,b.y)>445)continue;
            a.z*=.23f;
            b.z*=.23f;
            segments.emplace_back(a,b-a);
        }
    }
    float distance(V pos) const {
        pos.z*=.23f;
        float closest=16;
        for(auto [start,dir]:segments){
            V v=pos-start;
            V delta=v-dir*sat(v.dot(dir)/dir.dot(dir));
            closest=min(closest,delta.dot(delta));
        }
        return sqrtf(closest);
    }
} bangs;
bool in(int id,initializer_list<int> options){return find(options.begin(),options.end(),id)!=options.end();}
bool hairId(int i){return in(i,{3,5,6,7,8,9,14,22,23});}
bool brim(int c){return in(c,{0,1,46,48});}
bool panels(int c){return in(c,{2,4,6,8});}
struct Rim {
  vector<V> edge;
  // The original underside has very long tris which cross the top near the back.
  // Compare top/underside locally to follow the actual visible envelope of the brim.
  vector<int> bins[48*48];
  int cell(float x){return clamp(int((x+.24f)*100),0,47);}
  void prep(){
    for(int i=0;i<faces.size();i++)if(brim(chart[i])){
        auto f=faces[i];
        auto a=f.a.p,b=f.b.p,c=f.c.p;
        for(int x=cell(min({a.x,b.x,c.x}));x<=cell(max({a.x,b.x,c.x}));x++)
        for(int z=cell(min({a.z,b.z,c.z}));z<=cell(max({a.z,b.z,c.z}));z++)bins[x+z*48].push_back(i);
        if(chart[i]==0||chart[i]==46)for(auto p:{a,b,c}){
          if(hypotf(p.x,p.z)<.15f)continue;
          bool novel=true;
          for(auto v:edge)if((v-p).length()<.000001f)novel=false;
          if(novel)edge.push_back(p);
        }
    }
    sort(edge.begin(),edge.end(),[](V a,V b){return atan2f(a.z,a.x)<atan2f(b.z,b.x);});
  }
  float dist(V p) const {
    float d=.1;
    for(int i=0;i<edge.size();i++){
        V a=edge[i], ab=edge[(i+1)%edge.size()]-a, ap=p-a;
        V dif=ap-ab*sat(ap.dot(ab)/ab.dot(ab));d=min(d,dif.dot(dif));
    }
    return sqrtf(d);
  }
  bool above(int i,V p,float& distance){
    bool top=chart[i]==1||chart[i]==48;
    for(int j:bins[cell(p.x)+48*cell(p.z)]){
        if((chart[j]==1||chart[j]==48)==top)continue;
        auto &f=faces[j]; V a=f.a.p,b=f.b.p-a,c=f.c.p-a,r=p-a;
        float det=b.x*c.z-b.z*c.x;
        if(abs(det)<1e-10f)continue;
        float u=(r.x*c.z-r.z*c.x)/det,v=(r.z*b.x-r.x*b.z)/det;
        if(u<0||v<0||u+v>1)continue;
        float gap=r.y-u*b.y-v*c.y;
        if(abs(gap)>1.e-7){distance=abs(gap);return gap>0;}
    }
    return top;
  }
} rim;
struct Samples{
  V rgb[6],pos[6];float dot[6],vis[6];
  Samples(int i,V p,V n){
    for(int k=0;k<6;k++){
        auto&cam=cams[k];
        pos[k]=cam.proj(p);dot[k]=cam.eye.dot(n);
        vis[k]=cam.vis(pos[k],i,dot[k]);
        rgb[k]=cam.color.sample(pos[k].x,pos[k].y);
    }
  }
};
V clothColor(V c,float bias=0){
    float l=c.luma();V base=cloth+V{1,.96f,1}*clamp(l-62+bias,-25.f,28.f);
    return mix(base,c,ramp(86,128,l)*.9f+.1f);
}
V hatBrim(int i, V p,const Samples& s){
    float r=hypotf(p.x,p.z),d=rim.dist(p);
    float delta=.25f;bool upper=rim.above(i,p,delta);
    V base=upper?mix(V{51,42,59},V{70,60,76},sat((r-.056f)*7.0f)):mix(V{66,42,77},V{109,74,118},sat((r-.049f)*7.1f));
    float tot=.48,add=0;
    for(int k=0;k<6;k++)if(s.vis[k]){
        V c=s.rgb[k];float l=c.luma();
        float w=(k==4&&upper)||(k==5&&!upper)?1.3f:.45f;
        if(upper&&l>33&&l<93&&c.z-c.y<24){add+=w*clamp(l-base.luma(),-13.f,12.f);tot+=w;}
        if(!upper&&l>49&&l<116&&c.z-c.y>23){add+=w*clamp(l-base.luma(),-10.f,10.f);tot+=w;}
    }
    V col=base+V{1,1,1}*(add/tot*.60f);
    // Keep both sides close in value where the original surfaces intersect.
    if(p.z<-.02f)col=mix(col,V{66,50,75},ramp(-.02f,-.09f,p.z)*.52f);
    col=mix(col,V{68,52,77}, .82f*ramp(.0014f,.0001f,delta)*ramp(.0007f,.004f,d));
    float stripe=(upper?.0051f:.0016f);
    col=mix(col,ink,.58f*(1-ramp(stripe,stripe+.0015f,d)));
    col=mix(mix(gold,V{233,211,185},.22f+.14f*sinf(38*p.x)),col,ramp(stripe-.00065f,stripe+.0002f,d));
    return mix(ink,col,ramp(.00009f,.0008f,d));
}
V faceColor(V p,const Samples& s){
    float x=s.pos[0].x,y=s.pos[0].y,ax=abs(x-1024);
    V base=mix(V{228,190,190},skin,ramp(.006,.051,p.z));
    if(p.y<.292f)base=mix(V{212,171,176},base,ramp(.269,.292,p.y));
    // Preserve Veyra's exact expression from the original 2D facial landmarks.
    float rx=588.1f+(x-1024.0f)/1.54f, ry=226+(y-396.0f)/1.49f;
    V original=design.sample(rx,ry);
    // Restrained sharpening for the eye islands, each just 0.51 percent of the atlas.
    V blur=(design.sample(rx+1.15f,ry)+design.sample(rx-1.15f,ry)+design.sample(rx,ry+1.15f)+design.sample(rx,ry-1.15f))*.25f;
    original=original+(original-blur)*.65f;
    V c=s.rgb[0];
    if(c.y<151||c.z>c.x+3||c.x<225)c=base;
    c=mix(base,c,.67f*ramp(81,54,ax)*ramp(345,399,y)*ramp(486,450,y));
    if(p.z>.031f&&y>335&&y<478){
        float eye=ramp(344,354,y)*ramp(422,413,y)*ramp(86,77,ax)*ramp(22,29,ax);
        if(ax<32&&y>384)eye*=ramp(411,391,y);
        float mouth=ramp(410,427,y)*ramp(473,459,y)*ramp(30,20,ax);
        float f=max(eye,mouth);
        if((original.x>182&&original.z>original.x+3)&&y<371)f=0;
        c=mix(c,original,f);
        // Retain the original eye projection, including the fine lid crease
        // and outer lash tips. Remove the drawn fringe only above the lid.
        const float outward = abs(rx - 588.1f);
        // Match the two visible arcs in the design in reference coordinates.
        const float browOffset = outward - 34.f;
        const float browY = 198.9f + .011f * browOffset * browOffset;
        const float taper = ramp(12,21,outward) * ramp(50,38,outward);
        const float brow = taper * ramp(1.43f,.18f,abs(ry - browY));
        const V clean = mix(base,V{108,76,91},brow * .86f);
        // Follow the crease near the nose and the two lash points at
        // 41 and 47 pixels from the centerline of the source portrait.
        const float edge = 209.7f + 3.6f*ramp(30,34,outward)
                         + 1.25f*ramp(41,44,outward) + 2.35f*ramp(47.5f,49.5f,outward)
                         + 4.0f*ramp(22,18,outward);
        c = mix(clean,c,ramp(edge-.8f,edge+.65f,ry));
    }
    const int ix=int(x)+S*int(y);
    float att=ramp(1.f,5.2f,faceEdge[ix]);
    c=mix(c,mix(c,V{165,120,141},.26f),ramp(0,.5,1-att)*ramp(455,400,y)*ramp(.025,.048,p.z));
    return c;
}
V bakeColor(int i,V p,V n){
    int id=faces[i].id(),ch=chart[i];
    Samples s(i,p,n);
    float ax=abs(p.x),y=p.y,z=p.z,fx=s.pos[0].x,fy=s.pos[0].y;
    if(brim(ch)){
        V col=hatBrim(i,p,s);
        if(s.vis[0]&&fx>1083&&fx<1128&&fy>235&&fy<289&&z>.055f&&z<.12f){
            V c=s.rgb[0];
            float match=ramp(19,30,c.z-c.y)*ramp(35,65,c.luma());
            col=mix(col,c,match);
        }
        return col;
    }
    if(id==1&&in(ch,{27,28,45}))return faceColor(p,s);
    if(id==4&&ax<.0125f&&z>.053f&&y>.211f&&y<.248f&&s.vis[0])return s.rgb[0];
    if(id==7&&z>.022f&&fy<443){
        float dx=fx-1024.0f;
        float shadow=fy-(319+.235f*dx+.0037f*dx*dx);
        V c=s.rgb[0];float l=c.luma();
        V fallback=mix(V{191,171,204},V{237,227,241},ramp(-2,3,shadow));
        float bright=ramp(0,5,shadow)*ramp(22,13,shadow);
        fallback=fallback+V{10,13,9}*bright;
        float cool=ramp(-4.f,9.f,c.z-c.x)*ramp(127,168,l);
        if(c.y<100||c.z-c.y>49)cool=0;
        if(abs(dx)<29&&fy>344)cool*=ramp(14,3,c.x-c.z);
        float line1=abs(dx-(-24+.0024f*(fy-319)*(fy-319)));
        float line2=abs(dx-(8+.013f*(fy-286)+.0025f*(fy-286)*(fy-286)));
        V fringe=mix(fallback,c,sat(cool+.04f)*.88f);
        float stripe=min(line1,line2);
        fringe=mix(fringe,V{143,117,157},.55f*ramp(1.55f,.15f,stripe)*ramp(387,362,fy));
        int j=int(fx)+int(fy)*S;
        float oldInk = s.vis[0] && hairEdge[j]>0 ? 1-ramp(.45f,2.65f,hairEdge[j]) : 0;
        float fade = ramp(294,320,fy)*ramp(442,426,fy)*ramp(123,107,abs(dx));
        if(fade>0){
            float rim = bangs.distance(s.pos[0]);
            // Taper the outline where the locks meet at the temples.
            float temple = ramp(77,83,abs(dx))*ramp(97,88,abs(dx))*ramp(383,371,fy);
            float weight = (.91f-.42f*temple)*(1-ramp(.12f,2.3f,rim));
            V soft = mix(fringe,fallback,.25f*ramp(334,385,fy));
            soft = mix(soft,V{138,115,154},weight);
            return mix(mix(fringe,V{130,106,145},oldInk),soft,fade);
        }
        fringe=mix(fringe,V{130,106,145},oldInk);
        return fringe;
    }
    if(id==24){
        V c=s.rgb[0];
        if(c.x<105||c.y>220||c.z>c.x)c=mix(gold,V{158,129,117},sat(.5f-n.z*.6f));
        return mix(gold,c,.83f);
    }
    bool isHair=hairId(id),hand=id==0||id==25,bow=id==19||id==21,leg=id==11;
    bool tail=in(ch,{2,4}),frontPanel=in(ch,{6,8}),boot=id==12||id==16;
    bool star=id==15,strap=id==18,clasp=id==20,crown=id==2;
    if((leg&&p.x>0&&y>-.097f&&y<-.067f)||strap||clasp){
        const float yy=abs(y+.0822f);
        V neutral=V{56,46,62}+V{6,5,6}*n.z;
        V trim=V{217,192,168}+V{9,9,8}*sin(450*y);
        float xx=p.x-.0437f;
        float edge=max(abs(xx)-.0108f,yy-.0114f);
        float loop=max(abs(xx-.0166f)-.0033f,yy-.0095f);
        float inside=max(abs(xx)-.0117f,yy-.0122f);
        V backing=mix(skin,neutral,ramp(.0102f,.0093f,yy));
        if(strap||clasp)backing=neutral;
        if(z>.037f){
            if(inside<0||loop<.0003f)backing=neutral;
            float border=max(ramp(.00155f,.00072f,abs(edge)),ramp(.0011f,.0004f,abs(loop)));
            backing=mix(backing,trim,border);
        }
        return backing;
    }
    if(crown&&ch>=210)return mix(gold,ink,.27f);
    if(crown){
        float rad=atan2f(p.x,z+.015f)*4096.f/(2*M_PI)+4096.f;
        int j=int(rad);float t=rad-j;
        float h=y-(bandY[j%4096]*(1-t)+bandY[(j+1)%4096]*t);
        if(h<.0238f){
            float wave=.0017f*sinf(rad*.004602f);
            float yh=h+wave;
            V ribbon=mix(V{83,55,94},V{128,85,134},ramp(.001,.019,yh));
            ribbon=ribbon+V{6,5,6}*sinf(rad*.009204f);
            ribbon=mix(ribbon,V{59,43,67},ramp(.013,.014,yh));
            ribbon=mix(ribbon,gold,ramp(.0145,.0154,yh)*ramp(.020,.019,yh));
            return mix(ribbon,ink,ramp(.020f,.022f,yh));
        }
    }
    V base=cloth;
    if(isHair)base=mix(V{185,168,205},V{237,227,241},.34f+.44f*ramp(-.12,.07,z)+.13f*ramp(.23,.14,y));
    if(hand)base=skin;
    if(leg)base=V{64,54,70};
    if(leg&&y>-.114f)base=skin;
    if(bow)base=plum;
    if(star||clasp)base=gold;
    if(strap)base=ink;
    if(boot)base=V{55,46,61};
    if(crown)base=V{60,51,67};
    if(id==4)base=V{57,47,65};
    if(tail)base=V{63,53,70};
    if(leg&&y>-.114f){
        float h=ramp(-.044f,-.086f,y);
        V c=mix(V{234,201,198},skin,h*.91f+.09f);
        if(s.vis[0]&&s.rgb[0].x>224&&s.rgb[0].y>175&&s.rgb[0].z<=s.rgb[0].x)c=mix(c,s.rgb[0],.54f*ramp(.1f,.83f,n.z));
        base=c;
    }
    float sum=0;V acc{};
    for(int k=0;k<6;k++){
        if(!s.vis[k])continue;
        V c=s.rgb[k];float l=c.luma(),a=s.dot[k],d=abs(a);
        float w=(.08f+d*d)* (k<2?1.f:(k<4?.78f:.43f));
        if(a<0)w*=.08f;
        float border=silhouette[k][int(s.pos[k].x)+int(s.pos[k].y)*S];
        if(!isHair&&!hand&&!star&&!bow){
            w*=ramp(.3,5,border)*(.04f+.96f*ramp(.02f,.46f,d));
            if(border<3.f&&l<49)continue;
            if(w<.0002f)continue;
        }
        if(isHair){
            if(l<130||c.x>c.z+28||c.y>c.z+10)continue;
            c=mix(c,base,ramp(0,18,c.x-c.z)*.75f);
            if(k==0&&z>.027f&&l>209)c=mix(c,V{232,219,240},.05f);
            if(l>241)c=mix(c,V{249,243,251},.55f);
            if(c.x>c.z&&l<206)c=mix(c,base,.38f);
            if(l<151&&border<2)continue;
            if(l<167)c=mix(c,base,.38f);
            if(id==7&&l<191)c=mix(c,base,.28f);
            if(id==7&&k>0)w*=.03;
            if(k!=0&&z>.025f)w*=.15f;
            if(k==0&&(id==7||z>.01f))w*=5.0;
            if(k==1&&z<-.02f)w*=3.5f;
            if(k==5||k==4)w*=.32f;
            c=mix(c,base,.09f);
        }else if(hand){
            if(l<162||c.z>c.x||c.y>245)continue;
            c=mix(c,base,.28f);
        }else if(leg){
            if(y>-.114f||l>112||l<41||d<.2f)continue;
            c=mix(V{62,54,69}+V{1,.94f,1}*(.5f*clamp(l-62,-25.f,28.f)),c,.10f);
        }else if(star||clasp){
            if(l>235||c.z>c.x+14||l<65)continue;
            if(k==0)w*=15;
            if(k>1)w*=.5f;
        }else if(bow){
            if(c.z-c.y<14||l>138||l<32)continue;
            c=mix(c,plum,.10f);
            if(k==0)w*=6;
        }else{
            // Cool white hair and peach skin never belong on cloth. Preserve warm trim.
            if(l>232||(l>105&&c.z>c.x+5&&id!=4)||(l>154&&c.x-c.z<10))continue;
            if(id==4&&l>115&&c.z>c.x+4&&abs(p.x)>.015f)continue;
            if(crown&&(l>93||c.z-c.y>26))continue;
            if(crown&&l<40)c=mix(c,cloth,.52f);
            if(a<0&&id==4)continue;
            if(ch==12&&c.z-c.y>23)continue;
            if(tail){
                if(k==0||k==5||a<.02f)continue;
                if(k==1)w*=18*ramp(.03f,.67f,a);
                if(k!=1&&l>=94)continue;
            }
            if(frontPanel){
                if(k==1||a<.01f)continue;
                if(k==0)w*=24*ramp(.03f,.67f,a);
                if(k!=0&&l>=102)continue;
            }
            if(!crown&&c.z-c.y>28&&l>72&&id!=4)continue;
            if(ch==5&&k==1)w*=12;
            if(k==0&&a>0&&!tail)w*=1+23*ramp(.08,.65,a);
            if(k==1&&a>.06f&&!frontPanel)w*=1+8*ramp(.08,.61,a);
            if((boot||crown)&&k==0&&a>0)w*=4;
            if(k>=2&&l>105&&!crown&&!(boot&&k==4))continue;
            if(l<100&&c.z-c.y<30)c=clothColor(c);
            if(strap)c=ink;
        }
        acc=acc+c*w;sum+=w;
    }
    if(leg){
        V stock=sum?acc*(1/sum):V{62,54,69};
        float top=-.115f+.0025f*sat((abs(ax-.036f)-.012f)*75);
        stock=mix(V{64,55,71},stock,.5f*ramp(.25f,.80f,abs(n.z)));
        if(y>=-.114f)stock=V{62,54,69};
        return mix(mix(stock,ink,.8f*ramp(top-.002,top,y)),y>-.114f?base:skin,ramp(top-.00036f,top+.00036f,y));
    }
    V col=sum?acc*(1/sum):base;
    if(!isHair&&!hand&&!star&&!bow)col=mix(base,col,ramp(0,.31f,sum));
    if(isHair&&z<-.04f&&sum<.15f){
        float pattern=sinf(p.x*154+y*17+z*27);
        V tint=mix(V{182,165,203},V{228,218,237},.4f+.25f*n.z+.18f*pattern);
        col=mix(tint,col,ramp(0,.15,sum));
    }
    if(isHair&&id==7&&z>.039f){
        V fringe=mix(V{186,166,201},V{234,224,240},ramp(294,379,fy));
        if(col.luma()<145||col.x>col.z+1)col=fringe;
        col=mix(col,fringe,.12f);
    }
    if(crown)col=mix(col,base,.29f);
    if(bow) {
        col=mix(col,plum,.22f);
        if(z>.059f&&s.vis[0]){
            V a=s.rgb[0];
            float ok=ramp(15,25,a.z-a.y)*ramp(24,45,a.luma())*ramp(141,115,a.luma());
            col=mix(plum,a,.93f*ok);
            if(ch==115||ch==104)col=mix(col,plum,.25f);
        }
    }
    if((frontPanel||tail)&&abs(n.x)>.66f){
        float shape=ramp(.66f,.98f,abs(n.x))*ramp(110,82,col.luma());
        if(n.z<.14f&&n.z>-.14f)shape=max(shape,.83f*ramp(110,82,col.luma()));
        col=mix(col,V{62,53,70},.63f*shape);
    }
    if(boot&&abs(n.z)<.25)col=mix(col,base,.15f);
    if(id==1&&ax>.26f&&abs(n.x)>.76f)col=mix(col,V{71,47,80},ramp(.76f,.98f,abs(n.x))*.90f);
    if(isHair&&sum<.055f)col=mix(base,col,sat(sum/.055f));
    if(star&&sum<.3f)col=mix(gold,col,sum/.3f);
    return col;
}
int main(int argc,char **argv){
    if(!ifstream("bake/band.bin",ios::binary).read((char*)bandY,sizeof(bandY)))throw runtime_error("need band.bin");
    int ss=argc>1?atoi(argv[1]):2;
    mesh();rim.prep();design.open("../art/veyra-reference.png");
    for(int k:{0,8,4,12,16,32})cams.emplace_back(k);
    bangs.prep(cams[0]);
    auto distanceToEdge=[](vector<int>& mask){
        for(int k=0;k<S*S;k++)if(mask[k])mask[k]=min(mask[k-1],mask[k-S])+1;
        for(int k=S*S-1;k>=0;k--)if(mask[k])mask[k]=min(mask[k],min(mask[k+1],mask[k+S])+1);
    };
    hairEdge.resize(S*S);faceEdge.resize(S*S);
    for(int j=0;j<S*S;j++)if(cams[0].ids[j]>=0){
        int v=faces[cams[0].ids[j]].id();hairEdge[j]=(v==7);
        faceEdge[j]=(v==1);
    }
    distanceToEdge(hairEdge);distanceToEdge(faceEdge);
    for(auto& cam:cams){
        vector<int> field(S*S,0);
        for(int k=0;k<S*S;k++)if(cam.ids[k]>=0)field[k]=min(field[k-1],field[k-S])+1;
        for(int k=S*S-1;k>=0;k--)if(cam.ids[k]>=0)field[k]=min(field[k],min(field[k+1],field[k+S])+1);
        silhouette.push_back(std::move(field));
    }
    Image tex(S,S);
    vector<V> sums(S*S);
    vector<int> n(S*S),region(S*S,-1);
    vector<V> normals;for(auto&f:faces)normals.push_back(f.norm());
    atlas(S*ss,[&](int i,int x,int y,V bc){
        int k=x/ss+(y/ss)*S;
        sums[k]=sums[k]+bakeColor(i,faces[i].pos(bc),normals[i]);
        n[k]++;region[k]=chart[i];
    });
    // Edge dilation into all empty UV space. Avoid bleeding black into mip levels.
    vector<int> order;order.reserve(S*S);
    for(int k=0;k<S*S;k++)if(n[k]){
        tex.d[k]=sums[k]*(1.f/n[k]);
        order.push_back(k);
    }
    // Counter bilinear softening on small facial and jewel islands, without sharpening seams.
    Image unsharp=tex;
    for(int k=S+1;k<S*S-S-1;k++)if(n[k]&&in(region[k],{27,28,146,148})){
        V c=tex.d[k],blur{};
        for(int j:{k-1,k+1,k-S,k+S})blur=blur+(region[j]==region[k]?V(tex.d[j]):c);
        unsharp.d[k]=c+(c-blur*.25f)*.7f;
    }
    tex=std::move(unsharp);
    cout<<"2K covered texels at "<<ss<<"x"<<ss<<" subsamples "<<order.size()<<"\n";
    for(int i=0;i<order.size();i++){
        int k=order[i];
        auto add=[&](int j){if(!n[j]){tex.d[j]=tex.d[k];n[j]=-1;order.push_back(j);}};
        if(k%S)add(k-1);
        if(k%S<S-1)add(k+1);
        if(k>=S)add(k-S);
        if(k<S*(S-1))add(k+S);
    }
    tex.save("output/Veyra-BaseColor-2K.png");
}
