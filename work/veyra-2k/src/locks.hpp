#pragma once
#include "surface.hpp"
#include <tuple>
#include <set>
using V=Vec;
namespace locks {
constexpr int views=48;
struct Look { Pix color; byte1 quality=0; };
struct Point {
    V p,n;
    int pixel=-1,part=0,island=0;
    float edge=100;
    Look observed[views]{};
};
struct Color { int pixel; Pix color; byte1 alpha; };
static_assert(sizeof(Color)==8);
inline bool longHair(int id){
    switch(id){
        case 3:case 5:case 6:case 8:case 9:case 14:case 22:case 23:return true;
        default:return false;
    }
}
inline bool strand(int island){return island==69||island==70||island==155||island==159;}
inline V toPixels(V p){return {p.x*pxScale,1024-p.y*pxScale,p.z*pxScale};}
}
