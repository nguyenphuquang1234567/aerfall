#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
c++ -std=c++17 -O3 -ffast-math -I/opt/homebrew/opt/libpng/include -I/opt/homebrew/opt/jpeg-turbo/include -L/opt/homebrew/opt/libpng/lib -L/opt/homebrew/opt/jpeg-turbo/lib -lpng -lturbojpeg "src/$1.cpp" -o "bake/$1"
"bake/$@"
