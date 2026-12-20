#pragma once
// Hidden parts of the jacket cannot use a flat projection from the rear:
// it contains a silhouette of the hair. Transfer the exposed material
// from oblique views, matching collar, waist, and strap boundaries in 3D.
namespace outfit {
inline bool strap(int ch){return in(ch,{78,82,83,84,88,96,99});}
inline bool band(int ch){return in(ch,{85,86,95,97});}
inline bool blouse(int ch){return in(ch,{5,14,54,61,77});}
inline bool skirt(int ch){return in(ch,{2,4,6,8,17,20,23,25,35,41,109,124,162,198});}
struct Jacket {
    Image left,right,back;
    struct Edge { V a,ab;float inv; };
    vector<Edge> rim;
    void load(){
        left.open("bake/hair48/view-11.jpg");
        right.open("bake/hair48/view-05.jpg");
        back.open("bake/hair48/view-08.jpg");
        map<array<float,6>,int> edges;
        for(int i=0;i<faces.size();i++)if(strap(chart[i])){
            auto &f=faces[i]; V a[3]={f.a.p,f.b.p,f.c.p};
            for(int j=0;j<3;j++){
                V u=a[j],v=a[(j+1)%3];
                if(tie(u.x,u.y,u.z)>tie(v.x,v.y,v.z))swap(u,v);
                edges[{u.x,u.y,u.z,v.x,v.y,v.z}]++;
            }
        }
        // Work across UV seams; internal diagonals are not piping.
        for(auto [e,n]:edges)if(n==1){
            V a=locks::toPixels({e[0],e[1],e[2]}),d=locks::toPixels({e[3],e[4],e[5]})-a;
            if(d.dot(d)>1e-6)rim.push_back({a,d,1/d.dot(d)});
        }
    }
    float border(V p)const{
        float d=20*20;
        for(auto& e:rim){
            V v=p-e.a;
            v=v-e.ab*sat(e.inv*e.ab.dot(v));
            d=min(d,v.dot(v));
        }
        return sqrtf(d);
    }
    V strapColor(V p,float distance)const{
        float u=clamp(1048.f+.48f*(p.z+60)+.12f*abs(p.x),1053.f,1147.f);
        float bend=.00124f*(u-1112)*(u-1112);
        float v=856.9f-bend+min(15.7f,distance*1.07f);
        return left.sample(u,v);
    }
    V crossing(V p,V c)const{
        // Both strap meshes dip through the skirt near the waist. Continue
        // their measured centerlines on the panel beneath those crossings.
        // Coordinates are in the 2K rear camera, before horizontal reversal.
        float x=p.x,y=p.y;
        if(y<775||y>882||abs(x)>140||p.z>62)return c;
        float angle=ramp(64,27,p.z);
        float turn=max(0.f,-x-25.f);
        float a=834.f+.416f*x+.00105f*x*x-.019f*turn*turn;
        float b=819.f-.588f*x-.00018f*x*x;
        float first=15.8f-abs(y-a);
        float second=15.8f-abs(y-b);
        float w1=angle*ramp(30,-2,x)*ramp(-1.2f,.6f,first);
        float w2=angle*ramp(-55,-26,x)*ramp(-1.2f,.6f,second);
        c=mix(c,strapColor(p,max(0.f,first)),w1);
        c=mix(c,strapColor(p,max(0.f,second)),w2);
        return c;
    }
    V project(int ch,V pos,V old)const{
        V p=locks::toPixels(pos);
        float x=p.x,y=p.y,z=p.z,ax=abs(x);
        if(band(ch)){
            // View 11 sees the whole width of the leather belt. The front
            // buckle belongs to separate charts and stays in the 2K bake.
            float u=clamp(1059.f+.68f*z+.05f*ax,1057.f,1147.f);
            V belt=left.sample(u,732.1f+1.052f*(y-732.8f));
            return mix(old,belt,ramp(132,112,z));
        }
        if(strap(ch)){
            // Remap the source cross-section to the distance from both
            // physical edges so the straps cross, not the folds beneath.
            V leather=strapColor(p,border(p));
            return mix(old,leather,ramp(156,110,z));
        }
        if(blouse(ch)&&ax<144&&y>553&&y<737){
            // Below the shoulders, use the uninterrupted fold from view 05
            // and its partner from 11. Their sleeve occlusions face away.
            float u=clamp(954.f-(z-12)*.72f,902.f,993.f);
            float v=clamp(y,606.f,732.2f);
            V a=right.sample(u,v);
            V b=left.sample(clamp(1096.f+(z-24)*.61f,1060.f,1137.f),v);
            float h=ramp(96,50,z)*ramp(579,650,y)*ramp(136,108,ax);
            return mix(old,mix(a,b,ramp(-68,-95,x)),h);
        }
        if(skirt(ch)&&y>769&&y<1220){
            // Rectify the upper pleats from 05, then continue into the
            // exposed back panel of 08 below the longest curl.
            float h=ramp(127,78,z)*ramp(1218,1064,y);
            if(h<=0)return old;
            float a=atan2f(ax,60-z);
            float u=965.f+25.f*sinf(4.2f*a+.72f);
            V pleat=right.sample(u,clamp(777.5f+(y-776)*.92f,777.5f,875.f));
            float row=1010.f+max(0.f,y-880)*.73f;
            float s=clamp((row-540)/(max(790.f,y)-540),.92f,1.32f);
            float span=(row-962)*.425f+142.f;
            float dx=min(ax*s*.88f,span);
            V fall=back.sample(1024.f-copysignf(dx,x),row);
            V c=mix(pleat,fall,ramp(833,902,y));
            return mix(old,crossing(p,c),h);
        }
        return old;
    }
};
}
