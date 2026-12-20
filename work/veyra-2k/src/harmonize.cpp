// Solve per-view RGB exposure/white-balance gains across all 48 Nano views
// using shared 3D surface correspondences (separately for hair and hat), and
// build a clean multi-view consensus UV bake for the hat.
#include "visible.hpp"
using namespace locks;

static inline bool isHat(int part) {
    return part == 2 || part == 15 || part == 19 || part == 21 || part == 24;
}

struct Tone {
    float hair[views][3];
    float hat[views][3];
};

struct Obs {
    int view;
    float w;
    float r, g, b;
};

static void solveGains(const vector<vector<Obs>>& samples, float out[views][3],
                       float regStrength, float clampLo, float clampHi, const char* tag) {
    for (int ch = 0; ch < 3; ch++) {
        // Weighted least squares in log-space:
        // minimize sum_{p} sum_{a<b} w_a*w_b * ((x_a + log c_a) - (x_b + log c_b))^2
        //        + anchor * x_0^2 + reg * sum_k x_k^2
        double A[views][views] = {};
        double B[views] = {};
        for (const auto& list : samples) {
            if (list.size() < 2) continue;
            // Compute robust median log-intensity at this 3D point to reject AI glitches
            double vals[views];
            int m = 0;
            for (const auto& o : list) {
                float c = (ch == 0 ? o.r : (ch == 1 ? o.g : o.b));
                if (c < 14.f || c > 248.f) continue;
                vals[m++] = log((double)c);
            }
            if (m < 2) continue;
            sort(vals, vals + m);
            double med = vals[m / 2];

            // Accumulate pairwise differences against inliers
            int idx[views];
            double lc[views], wt[views];
            int n = 0;
            for (const auto& o : list) {
                float c = (ch == 0 ? o.r : (ch == 1 ? o.g : o.b));
                if (c < 14.f || c > 248.f) continue;
                double l = log((double)c);
                if (fabs(l - med) > 0.35) continue; // reject strong outliers/smudges
                idx[n] = o.view;
                lc[n] = l;
                wt[n] = o.w;
                n++;
            }
            if (n < 2) continue;
            double sumW = 0, sumWL = 0;
            for (int i = 0; i < n; i++) {
                sumW += wt[i];
                sumWL += wt[i] * lc[i];
            }
            double invW = 1.0 / sumW;
            // Equivalent to pairwise sum weighted by w_i * w_j / sumW (O(n) instead of O(n^2) scale)
            for (int i = 0; i < n; i++) {
                int vi = idx[i];
                double wi = wt[i];
                A[vi][vi] += wi * (1.0 - wi * invW);
                B[vi] += wi * (sumWL * invW - lc[i]);
                for (int j = i + 1; j < n; j++) {
                    int vj = idx[j];
                    double wij = wi * wt[j] * invW;
                    A[vi][vj] -= wij;
                    A[vj][vi] -= wij;
                }
            }
        }
        // Compute scale of diagonal to set clean relative regularization
        double avgDiag = 0;
        for (int k = 0; k < views; k++) avgDiag += A[k][k];
        avgDiag = max(1.0, avgDiag / views);
        double reg = avgDiag * regStrength;
        double anchor = avgDiag * 2.5; // strongly anchor view 0 (front reference) to gain=1
        for (int k = 0; k < views; k++) A[k][k] += reg;
        A[0][0] += anchor;

        // Gaussian elimination with partial pivoting
        double x[views] = {};
        for (int i = 0; i < views; i++) {
            int piv = i;
            for (int r = i + 1; r < views; r++)
                if (fabs(A[r][i]) > fabs(A[piv][i])) piv = r;
            if (piv != i) {
                for (int c = i; c < views; c++) swap(A[i][c], A[piv][c]);
                swap(B[i], B[piv]);
            }
            double inv = 1.0 / A[i][i];
            for (int r = i + 1; r < views; r++) {
                double f = A[r][i] * inv;
                for (int c = i; c < views; c++) A[r][c] -= f * A[i][c];
                B[r] -= f * B[i];
            }
        }
        for (int i = views - 1; i >= 0; i--) {
            double s = B[i];
            for (int c = i + 1; c < views; c++) s -= A[i][c] * x[c];
            x[i] = s / A[i][i];
        }
        for (int k = 0; k < views; k++) {
            out[k][ch] = clamp((float)exp(x[k]), clampLo, clampHi);
        }
    }
    float mn = 10, mx = 0;
    for (int k = 0; k < views; k++)
        for (int ch = 0; ch < 3; ch++) {
            mn = min(mn, out[k][ch]);
            mx = max(mx, out[k][ch]);
        }
    cout << tag << " gains range: [" << mn << ", " << mx << "]\n";
}

static Pix weightedMedian(vector<pair<float, float>>& rs, vector<pair<float, float>>& gs,
                          vector<pair<float, float>>& bs) {
    auto med = [](vector<pair<float, float>>& v) {
        sort(v.begin(), v.end(), [](auto a, auto b) { return a.first < b.first; });
        float total = 0;
        for (auto& p : v) total += p.second;
        float acc = 0, half = total * 0.5f;
        for (auto& p : v) {
            acc += p.second;
            if (acc >= half) return p.first;
        }
        return v.back().first;
    };
    return Pix(Vec{med(rs), med(gs), med(bs)});
}

int main() {
    finalMesh();

    // Step 1: Map every UV texel on hair (grid stride 4 for speed) and hat (full 2K for UV bake!)
    // For correspondence solving we downsample UV by 4x4 (512x512) -> ~25k hair pts, ~12k hat pts.
    constexpr int G = S / 4; // 512
    vector<int> hairIdx(G * G, -1), hatCorrIdx(G * G, -1);
    vector<int> hatUvIdx(S * S, -1);
    vector<int> hatUvPixel, hatUvPart, hatUvChart;
    vector<Vec> hatUvPos, hatUvNorm;
    vector<int> hatUvCount;
    vector<vector<Obs>> hairCorr, hatCorr;

    for (int i = 0; i < (int)faces.size(); i++) {
        const auto& f = faces[i];
        int part = f.id();
        bool h = (group(i) == 1);
        bool ht = isHat(part);
        if (!h && !ht) continue;
        // Register coarse correspondence bins (512x512)
        auto uvG = [&](Vertex a) { return V{a.u * G, a.v * G, 0}; };
        raster(uvG(f.a), uvG(f.b), uvG(f.c), G, [&](int x, int y, V) {
            int k = x + y * G;
            if (h && hairIdx[k] < 0) {
                hairIdx[k] = hairCorr.size();
                hairCorr.emplace_back();
            }
            if (ht && hatCorrIdx[k] < 0) {
                hatCorrIdx[k] = hatCorr.size();
                hatCorr.emplace_back();
            }
        });
        // Register full 2K UV texels for hat consensus bake
        if (ht) {
            int ss = 2, sz = ss * S;
            auto uvF = [&](Vertex a) { return V{a.u * sz, a.v * sz, 0}; };
            raster(uvF(f.a), uvF(f.b), uvF(f.c), sz, [&](int x, int y, V bc) {
                int k = (x / ss) + (y / ss) * S;
                if (hatUvIdx[k] < 0) {
                    hatUvIdx[k] = hatUvPixel.size();
                    hatUvPixel.push_back(k);
                    hatUvPart.push_back(part);
                    hatUvChart.push_back(chart[i]);
                    hatUvPos.push_back({});
                    hatUvNorm.push_back({});
                    hatUvCount.push_back(0);
                }
                int j = hatUvIdx[k];
                hatUvPos[j] = hatUvPos[j] + f.pos(bc);
                hatUvNorm[j] = hatUvNorm[j] + f.a.n * bc.x + f.b.n * bc.y + f.c.n * bc.z;
                hatUvCount[j]++;
            });
        }
    }
    for (int j = 0; j < (int)hatUvPixel.size(); j++) {
        hatUvPos[j] = hatUvPos[j] * (1.f / hatUvCount[j]);
        hatUvNorm[j] = hatUvNorm[j].unit();
    }
    cout << "Correspondence bins: hair=" << hairCorr.size() << " hat=" << hatCorr.size()
         << " | Hat 2K UV texels=" << hatUvPixel.size() << "\n";

    // Step 2: Stream all 48 views once to gather correspondence observations
    struct Accum { float r = 0, g = 0, b = 0, w = 0; };
    for (int k = 0; k < views; k++) {
        Camera cam(k, false);
        cam.color.open("bake/hair48/view-" + num(k) + ".jpg");
        vector<Accum> hAcc(hairCorr.size()), htAcc(hatCorr.size());

        for (int y = 1; y < S - 1; y++) {
            for (int x = 1; x < S - 1; x++) {
                int j = x + y * S;
                int ti = cam.ids[j];
                if (ti < 0) continue;
                int part = faces[ti].id();
                bool h = (group(ti) == 1);
                bool ht = isHat(part);
                if (!h && !ht) continue;
                // Skip silhouette/depth-discontinuity pixels so border bleed never pollutes tone
                bool edge = false;
                for (int d : {-2, 2, -2 * S, 2 * S}) {
                    int ni = cam.ids[j + d];
                    if (ni < 0 || faces[ni].id() != part || fabs(cam.depths[j] - cam.depths[j + d]) > 8.f) {
                        edge = true;
                        break;
                    }
                }
                if (edge) continue;
                const auto& f = faces[ti];
                V fn = f.norm();
                float facing = fabs(cam.eye.dot(fn));
                if (facing < 0.25f) continue;

                // Barycentric UV at pixel (x+0.5, y+0.5)
                V a = cam.proj(f.a.p), b = cam.proj(f.b.p), c = cam.proj(f.c.p);
                V d1 = b - a, d2 = c - a;
                double det = (double)d1.x * d2.y - (double)d2.x * d1.y;
                if (fabs(det) < 1e-8) continue;
                double xx = x + 0.5 - a.x, yy = y + 0.5 - a.y;
                double u = (xx * d2.y - yy * d2.x) / det;
                double v = (yy * d1.x - xx * d1.y) / det;
                double w0 = 1.0 - u - v;
                if (w0 < -0.05 || u < -0.05 || v < -0.05) continue;
                float fu = sat((float)(f.a.u * w0 + f.b.u * u + f.c.u * v));
                float fv = sat((float)(f.a.v * w0 + f.b.v * u + f.c.v * v));
                int gx = min(G - 1, int(fu * G));
                int gy = min(G - 1, int(fv * G));
                V col = cam.color.d[j];
                float l = col.luma();
                float wt = facing * facing;
                if (h) {
                    // Only interior hair fill (exclude dark ink strokes and blown-out background)
                    if (l < 130.f || l > 246.f) continue;
                    int idx = hairIdx[gx + gy * G];
                    if (idx >= 0) {
                        hAcc[idx].r += col.x * wt;
                        hAcc[idx].g += col.y * wt;
                        hAcc[idx].b += col.z * wt;
                        hAcc[idx].w += wt;
                    }
                } else if (ht) {
                    if (l < 22.f || l > 240.f) continue;
                    int idx = hatCorrIdx[gx + gy * G];
                    if (idx >= 0) {
                        htAcc[idx].r += col.x * wt;
                        htAcc[idx].g += col.y * wt;
                        htAcc[idx].b += col.z * wt;
                        htAcc[idx].w += wt;
                    }
                }
            }
        }
        for (int i = 0; i < (int)hairCorr.size(); i++) {
            if (hAcc[i].w > 0.5f) {
                float inv = 1.f / hAcc[i].w;
                hairCorr[i].push_back({k, min(4.f, hAcc[i].w), hAcc[i].r * inv, hAcc[i].g * inv, hAcc[i].b * inv});
            }
        }
        for (int i = 0; i < (int)hatCorr.size(); i++) {
            if (htAcc[i].w > 0.5f) {
                float inv = 1.f / htAcc[i].w;
                hatCorr[i].push_back({k, min(4.f, htAcc[i].w), htAcc[i].r * inv, htAcc[i].g * inv, htAcc[i].b * inv});
            }
        }
    }

    Tone tone{};
    solveGains(hairCorr, tone.hair, 0.004f, 0.84f, 1.18f, "Hair");
    solveGains(hatCorr, tone.hat, 0.004f, 0.78f, 1.32f, "Hat");

    for (int k = 0; k < views; k++) {
        if (k % 4 == 0 || k == 6 || k == 10 || k == 39 || k == 41) {
            printf("  v%02d: hair=(%.3f,%.3f,%.3f)  hat=(%.3f,%.3f,%.3f)\n",
                   k, tone.hair[k][0], tone.hair[k][1], tone.hair[k][2],
                   tone.hat[k][0], tone.hat[k][1], tone.hat[k][2]);
        }
    }
    ofstream("bake/hair48/tone.bin", ios::binary).write((char*)&tone, sizeof(tone));

    // Step 3: Build clean multi-view consensus UV texture for the entire hat using harmonized 48 views!
    // Store per-texel observations across 48 views, then compute robust weighted median (rejects v06 smudge!).
    struct HatObs { byte1 r, g, b, w; };
    vector<vector<HatObs>> hatSamples(hatUvPixel.size());

    auto applyGain = [](V c, const float g[3]) -> V {
        // Soft highlight shoulder above 232 so bright piping/hair never hard-clips
        auto sc = [](float x, float gain) {
            float y = x * gain;
            if (y > 232.f) y = 232.f + 23.f * tanhf((y - 232.f) / 23.f);
            return clamp(y, 0.f, 255.f);
        };
        return {sc(c.x, g[0]), sc(c.y, g[1]), sc(c.z, g[2])};
    };

    for (int k = 0; k < views; k++) {
        Camera cam(k, false);
        cam.color.open("bake/hair48/view-" + num(k) + ".jpg");
        for (int j = 0; j < (int)hatUvPixel.size(); j++) {
            V p = hatUvPos[j];
            V n = hatUvNorm[j];
            float facing = fabs(cam.eye.dot(n));
            if (facing < 0.14f) continue;
            V q = cam.proj(p);
            int ix = int(q.x), iy = int(q.y);
            if (ix < 2 || ix >= S - 2 || iy < 2 || iy >= S - 2) continue;
            int idx = ix + iy * S;
            int ti = cam.ids[idx];
            if (ti < 0) continue;
            int tpart = faces[ti].id();
            if (!isHat(tpart)) continue;
            float tol = 2.2f / max(0.18f, facing);
            if (fabs(cam.depths[idx] - q.z) > tol) continue;

            // Check clearance from non-hat pixels (avoid background/hair bleed on brim edge)
            bool bleed = false;
            for (int d : {-2, 2, -2 * S, 2 * S}) {
                int ni = cam.ids[idx + d];
                if (ni < 0 || !isHat(faces[ni].id())) { bleed = true; break; }
            }
            V raw = cam.color.sample(q.x, q.y);
            // Reject obvious white background bleed on outer rim
            if (raw.luma() > 238.f && raw.z - raw.y < 10.f) continue;
            V adj = applyGain(raw, tone.hat[k]);
            float w = facing * facing * (bleed ? 0.25f : 1.0f);
            // Slightly prefer views where eye dot normal > 0 (front-facing side of brim)
            if (cam.eye.dot(n) > 0.f) w *= 1.4f;
            hatSamples[j].push_back({pack(adj.x), pack(adj.y), pack(adj.z), pack(clamp(w * 160.f, 1.f, 255.f))});
        }
    }

    // Compute robust weighted median for every observed hat texel
    vector<Color> hatOut;
    hatOut.reserve(hatUvPixel.size());
    vector<Pix> hatGrid(S * S);
    vector<byte1> hatValid(S * S, 0);
    int covered = 0;

    for (int j = 0; j < (int)hatUvPixel.size(); j++) {
        const auto& obs = hatSamples[j];
        if (obs.empty()) continue;
        vector<pair<float, float>> rs, gs, bs;
        rs.reserve(obs.size()); gs.reserve(obs.size()); bs.reserve(obs.size());
        for (const auto& o : obs) {
            float w = o.w;
            rs.push_back({o.r, w});
            gs.push_back({o.g, w});
            bs.push_back({o.b, w});
        }
        Pix med = weightedMedian(rs, gs, bs);
        // Refine with inlier-weighted average around median (keeps gradients silky smooth while rejecting smudges)
        V acc{};
        float sumW = 0;
        V mv = med;
        for (const auto& o : obs) {
            V c{(float)o.r, (float)o.g, (float)o.b};
            float dist = (c - mv).length();
            if (dist > 34.f) continue;
            float w = o.w * (1.f - 0.5f * ramp(14.f, 34.f, dist));
            acc = acc + c * w;
            sumW += w;
        }
        Pix finalCol = sumW > 0 ? Pix(acc * (1.f / sumW)) : med;
        int px = hatUvPixel[j];
        hatGrid[px] = finalCol;
        hatValid[px] = 1;
        covered++;
    }

    // Fill any tiny occluded crevices inside the same hat UV chart via BFS from valid hat texels
    queue<int> q;
    for (int j = 0; j < (int)hatUvPixel.size(); j++) {
        if (hatValid[hatUvPixel[j]]) q.push(hatUvPixel[j]);
    }
    while (!q.empty()) {
        int px = q.front();
        q.pop();
        int myChart = hatUvChart[hatUvIdx[px]];
        int x = px % S, y = px / S;
        const int dx[4] = {-1, 1, 0, 0}, dy[4] = {0, 0, -1, 1};
        for (int d = 0; d < 4; d++) {
            int nx = x + dx[d], ny = y + dy[d];
            if (nx < 0 || nx >= S || ny < 0 || ny >= S) continue;
            int np = nx + ny * S;
            int ni = hatUvIdx[np];
            if (ni < 0 || hatValid[np] || hatUvChart[ni] != myChart) continue;
            hatGrid[np] = hatGrid[px];
            hatValid[np] = 1;
            q.push(np);
        }
    }

    int filled = 0;
    for (int j = 0; j < (int)hatUvPixel.size(); j++) {
        int px = hatUvPixel[j];
        if (hatValid[px]) {
            hatOut.push_back({px, hatGrid[px], 255});
            filled++;
        }
    }
    cout << "Hat 48-view UV bake: directly covered " << covered << "/" << hatUvPixel.size()
         << ", after in-chart fill " << filled << "\n";
    ofstream("bake/hair48/hat.bin", ios::binary).write((char*)hatOut.data(), hatOut.size() * sizeof(Color));
}
