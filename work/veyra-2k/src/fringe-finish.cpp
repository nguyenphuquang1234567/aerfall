#include "fringe-color.hpp"
int main(int argc,char** argv){
    if(argc!=3)throw runtime_error("Supply input and output atlas paths");
    finalMesh();
    Image tex;tex.open(argv[1]);
    if(tex.w!=S||tex.h!=S)throw runtime_error("Expected 2K colour");
    fringe_color::finish(tex);
    tex.save(argv[2]);
}
