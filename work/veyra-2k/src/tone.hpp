#pragma once
#include "surface.hpp"

struct ToneTable {
    float hair[48][3];
    float hat[48][3];
    bool loaded = false;

    void load(const string& path = "bake/hair48/tone.bin") {
        ifstream f(path, ios::binary);
        if (!f.read((char*)hair, sizeof(hair)) || !f.read((char*)hat, sizeof(hat)))
            throw runtime_error("Missing " + path + " (run harmonize first)");
        loaded = true;
    }

    static inline Vec applyGain(Vec c, const float g[3]) {
        auto sc = [](float x, float gain) {
            float y = x * gain;
            if (y > 232.f) y = 232.f + 23.f * tanhf((y - 232.f) / 23.f);
            return clamp(y, 0.f, 255.f);
        };
        return {sc(c.x, g[0]), sc(c.y, g[1]), sc(c.z, g[2])};
    }

    inline Vec hairColor(int k, Vec c) const { return applyGain(c, hair[k]); }
    inline Vec hatColor(int k, Vec c) const { return applyGain(c, hat[k]); }

    void applyHairToImage(int k, Image& img) const {
        for (auto& px : img.d) px = Pix(hairColor(k, Vec(px)));
    }
};
