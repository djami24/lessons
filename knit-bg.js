/* Knit — to'qilgan mato (WebGL2) orqa foni. React'siz (vanilla JS) varianti.
   Asl: Knit.jsx (React Bits). Sayt bosh sahifasining orqa foni sifatida ishlatiladi.
   Ishlatish: var ctl = KnitBg.mount(element, { color, accentColor, pattern, ... });
              ctl.update({ color: '#...' });  ctl.destroy();
   WebGL2 yo'q / shader xato bo'lsa mount() null qaytaradi (chaqiruvchi eski fonda qoladi). */
(function (global) {
'use strict';

const VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const COMMON = `
const float PI = 3.14159265;
uniform vec2 uRes;
uniform float uTanHalf;
uniform float uTilt;
uniform float uDist;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

vec3 camUp() { return vec3(0.0, cos(uTilt), sin(uTilt)); }
vec3 camFwd() { return vec3(0.0, sin(uTilt), -cos(uTilt)); }
vec3 camPos() { return -camFwd() * uDist; }

vec3 rayAt(vec2 frag) {
  vec2 n = frag / uRes * 2.0 - 1.0;
  return normalize(vec3(1.0, 0.0, 0.0) * n.x * uTanHalf * uRes.x / uRes.y + camUp() * n.y * uTanHalf + camFwd());
}

vec3 planeAt(vec2 frag, out float depth) {
  vec3 d = rayAt(frag);
  vec3 c = camPos();
  float t = -c.z / min(d.z, -1e-4);
  depth = t * dot(d, camFwd());
  return c + d * t;
}

vec2 uvOf(vec2 xy) {
  vec3 v = vec3(xy, 0.0) - camPos();
  float z = dot(v, camFwd());
  vec2 n = vec2(v.x / (z * uTanHalf * uRes.x / uRes.y), dot(v, camUp()) / (z * uTanHalf));
  return n * 0.5 + 0.5;
}
`;

const GBUFFER = `#version 300 es
precision highp float;
layout(location = 0) out vec4 outA;
layout(location = 1) out vec4 outB;
uniform float uStitch;
uniform float uTime;
uniform float uIntro;
uniform vec2 uOffset;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform int uPattern;
uniform vec3 uCursor;
uniform float uFolds;
uniform float uFuzz;
${COMMON}

const float CELL = 0.74;
const int STAR[15] = int[15](0, 128, 128, 2184, 1712, 1712, 320, 16062, 320, 1712, 1712, 2184, 128, 128, 0);

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(4.1, 1.7);
    a *= 0.5;
  }
  return v;
}

float star(vec2 c) {
  ivec2 q = ivec2(c);
  if (q.x < 0 || q.y < 0 || q.x > 14 || q.y > 14) return 0.0;
  return float((STAR[q.y] >> q.x) & 1);
}

float motif(vec2 cell) {
  if (uPattern == 0) {
    float band = floor(cell.y / 22.0);
    vec2 local = vec2(mod(cell.x + mod(band, 2.0) * 10.0, 20.0), mod(cell.y, 22.0));
    float s = star(local - vec2(2.0, 3.0));
    float dots = (local.y == 20.0 && mod(cell.x, 4.0) == 1.0) ? 1.0 : 0.0;
    return max(s, dots);
  }
  if (uPattern == 1) {
    float band = mod(cell.y, 16.0);
    return (band < 3.0 || band == 5.0 || (band == 4.0 && mod(cell.x, 2.0) == 0.0)) ? 1.0 : 0.0;
  }
  if (uPattern == 2) {
    vec2 q = abs(mod(cell, vec2(14.0)) - 7.0);
    float d = q.x + q.y;
    return (abs(d - 5.0) < 0.6 || d < 1.6) ? 1.0 : 0.0;
  }
  return 0.0;
}

float zprof(float t) {
  return 0.22 * sin(PI * t) - 1.0 * smoothstep(0.62, 1.0, t) - 0.4 * smoothstep(0.16, 0.0, t);
}

struct Hit {
  float h;
  vec2 g;
  float s;
  float u;
  float r;
  vec2 dir;
  vec2 perp;
  vec2 cell;
};

struct Halo {
  float h;
  float ex;
  vec2 out2;
  vec2 cell;
};

void leg(vec2 l, vec2 cell, float side, float grow, float thin, inout Hit best, inout Halo halo) {
  float rnd = hash(cell * 1.31 + side * 7.3);
  vec2 B = vec2(0.5 + side * 0.09, 0.04);
  vec2 T = vec2(0.5 + side * (0.42 + (rnd - 0.5) * 0.04), CELL + 0.32);
  vec2 axis = T - B;
  float len = length(axis);
  vec2 dir = axis / len;
  vec2 perp = side * vec2(dir.y, -dir.x);
  float t = dot(l - B, dir) / len;
  float tc = clamp(t, 0.0, 1.0);
  vec2 c = B + axis * tc + perp * 0.045 * sin(PI * tc);
  float R = 0.235 * mix(0.45, 1.0, grow) * thin;
  float slub = 0.93 + 0.14 * noise(vec2(cell.x * 3.1 + side * 5.0, cell.y * 2.3 + tc * 3.0));
  float r = R * (0.8 + 0.2 * sin(PI * tc)) * slub;
  vec2 d = l - c;
  float dist2 = dot(d, d);
  float zt = R * zprof(tc) - (1.0 - grow) * 0.3;
  if (dist2 >= r * r) {
    float ex = sqrt(dist2) - r;
    float hh = zt + r * 0.15 - ex * 0.6;
    if (ex < 0.11 && hh > halo.h) {
      halo.h = hh;
      halo.ex = ex;
      halo.out2 = d / max(sqrt(dist2), 1e-4);
      halo.cell = cell;
    }
    return;
  }
  float core = sqrt(r * r - dist2);
  float h = core + zt;
  if (h <= best.h) return;
  float dz = R * (zprof(min(tc + 0.01, 1.0)) - zprof(max(tc - 0.01, 0.0))) / 0.02;
  vec2 g = -d / max(core, 0.05 * R + 0.004);
  if (t > 0.0 && t < 1.0) g += dir * dz / len;
  best.h = h;
  best.g = g;
  best.s = tc * len;
  best.u = dot(d, perp) / r;
  best.r = r;
  best.dir = dir;
  best.perp = perp;
  best.cell = cell;
}

float macroHeight(vec2 p) {
  vec2 mp = p / (uStitch * 30.0);
  float t = uTime * 0.035;
  return (fbm(mp + vec2(t, -t * 0.7)) - 0.5) * 2.0 + (noise(mp * 0.4 - vec2(t * 0.5, t * 0.2)) - 0.5) * 1.6;
}

vec3 yarnColor(vec2 cell) {
  vec3 y = mix(uBase, uAccent, motif(cell));
  return y * (0.92 + 0.16 * hash(cell * 1.7 + 0.31));
}

void main() {
  float depth;
  vec3 P = planeAt(gl_FragCoord.xy, depth);
  float cd;
  vec2 centerP = planeAt(uRes * vec2(0.5, 0.45), cd).xy;
  float cursorDepth;
  vec2 cursorP = planeAt(uCursor.xy, cursorDepth).xy;
  vec2 toC = P.xy - cursorP;
  float radius = uStitch * 6.0;
  float fall = exp(-dot(toC, toC) / (radius * radius)) * uCursor.z;
  float stretch = 1.0 + 0.4 * fall;
  vec2 p = cursorP + toC / stretch + uOffset;

  float e = uStitch * 3.0;
  float m0 = macroHeight(p);
  vec2 slope = vec2(macroHeight(p + vec2(e, 0.0)) - m0, macroHeight(p + vec2(0.0, e)) - m0) / 3.0 * uFolds * 0.5;
  p -= slope * uStitch * 1.5;
  slope += toC / (radius * radius) * 2.0 * fall * uStitch * 0.9;

  vec2 q = p / uStitch;
  vec2 cell0 = vec2(floor(q.x), floor(q.y / CELL));
  float wave = length(P.xy - centerP) / (uStitch * 34.0);
  Hit best;
  best.h = -1e3;
  best.g = vec2(0.0);
  best.cell = cell0;
  best.dir = vec2(0.0, 1.0);
  best.perp = vec2(1.0, 0.0);
  best.s = 0.0;
  best.u = 0.0;
  best.r = 0.2;
  Halo halo;
  halo.h = -1e3;
  halo.ex = 1.0;
  halo.out2 = vec2(0.0);
  halo.cell = cell0;
  for (int j = 1; j >= -1; j--) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = cell0 + vec2(float(i), float(j));
      vec2 l = vec2(q.x - cell.x, q.y - cell.y * CELL);
      float delay = wave * 0.55 + hash(cell * 0.73) * 0.16;
      float grow = clamp((uIntro * 1.45 - delay) / 0.55, 0.0, 1.0);
      grow = 1.0 - pow(1.0 - grow, 3.0);
      leg(l, cell, -1.0, grow, 1.0 / stretch, best, halo);
      leg(l, cell, 1.0, grow, 1.0 / stretch, best, halo);
    }
  }

  float floorH = -0.34;
  vec3 albedo;
  vec2 grad;
  float height;
  float cavity = 1.0;
  vec2 fiberDir = vec2(0.0, 1.0);
  vec2 owner = best.h > floorH ? best.cell : cell0;
  vec3 yarn = yarnColor(owner);
  vec2 fw = fwidth(q);
  float detail = 1.0 - smoothstep(0.03, 0.09, max(fw.x, fw.y));

  if (best.h > floorH) {
    float uu = clamp(best.u, -0.97, 0.97);
    float plies = 3.0;
    float pitch = 0.62;
    float phi = (best.s / pitch + asin(uu) / (2.0 * PI)) * plies;
    float v = fract(phi) * 2.0 - 1.0;
    float bulge = sqrt(max(1.0 - v * v, 0.0));
    vec2 dphi = plies * (best.dir / pitch + best.perp / (2.0 * PI * best.r * sqrt(1.0 - uu * uu)));
    float dl = length(dphi);
    vec2 across = dphi / max(dl, 1e-4);
    float plyAmp = 0.02 * detail;
    float plySlope = -v / sqrt(max(1.0 - v * v, 0.1)) * 2.0 * plyAmp * min(dl, 12.0);
    height = best.h + plyAmp * (bulge - 0.7);
    grad = best.g + across * plySlope;
    cavity = mix(1.0, mix(0.72, 1.0, smoothstep(0.0, 0.7, bulge)), detail);
    vec2 strand = vec2(-across.y, across.x);
    if (dot(strand, best.dir) < 0.0) strand = -strand;
    fiberDir = normalize(mix(strand, best.dir, 0.4));
    vec2 fn = vec2(-fiberDir.y, fiberDir.x);
    float a = dot(q, fiberDir);
    float b = dot(q, fn) * uStitch;
    float fib = noise(vec2(a * 4.0, b * 0.45)) * 0.6 + noise(vec2(a * 9.0, b * 0.9) + 13.0) * 0.4;
    float fleck = smoothstep(0.78, 0.94, noise(vec2(a * 2.2, b * 0.3) + 41.0 + owner * 3.0));
    albedo = yarn * mix(1.0, 0.84 + 0.32 * fib, detail);
    albedo = mix(albedo, albedo * 1.3 + 0.02, fleck * 0.4 * detail);
    grad += fn * (fib - 0.5) * 0.3 * detail;
  } else {
    height = floorH + 0.02 * noise(q * 6.0);
    grad = vec2(noise(q * 5.0) - 0.5, noise(q * 5.0 + 7.0) - 0.5) * 0.3;
    albedo = yarn * 0.5 * (0.85 + 0.3 * noise(q * 9.0));
    cavity = 0.7;
  }

  if (halo.h > height) {
    vec2 tang = vec2(-halo.out2.y, halo.out2.x);
    float streak = noise(vec2(dot(q, tang) * uStitch * 0.5, halo.ex * 30.0));
    float cover = pow(1.0 - halo.ex / 0.11, 1.6) * smoothstep(0.35, 0.75, streak) * uFuzz;
    vec3 fuzzCol = yarnColor(halo.cell) * 1.08;
    albedo = mix(albedo, fuzzCol, cover * 0.85);
    height = mix(height, halo.h, cover * 0.55);
    grad = mix(grad, -halo.out2 * 0.9, cover * 0.6);
    cavity = mix(cavity, 1.0, cover * 0.5);
  }

  grad += slope;
  vec3 N = normalize(vec3(-grad, 1.0));
  float angle = fract(atan(fiberDir.y, fiberDir.x) / PI + 1.0);
  outA = vec4(sqrt(clamp(albedo, 0.0, 1.0)), clamp(height * 0.9 + 0.5, 0.0, 1.0));
  outB = vec4(N.xy * 0.5 + 0.5, angle, cavity);
}
`;

const LIGHTING = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uStitch;
uniform vec3 uLight;
uniform float uSheen;
uniform float uFuzz;
uniform float uTime;
uniform vec2 uOffset;
uniform vec2 uFocus;
uniform float uBlur;
uniform float uDay;
${COMMON}

float heightAt(vec2 xy) {
  return (texture(uA, uvOf(xy)).a - 0.5) / 0.9;
}

float hairs(vec2 p, float cellSize, float wpp) {
  vec2 c = floor(p / cellSize);
  float cover = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = c + vec2(float(i), float(j));
      if (hash(id * 1.37 + 3.1) > 0.4) continue;
      vec2 o = (id + vec2(hash(id + 1.7), hash(id + 9.2))) * cellSize;
      float ang = hash(id + 4.4) * PI * 2.0;
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 nrm = vec2(-dir.y, dir.x);
      float len = cellSize * (0.55 + hash(id + 2.2) * 0.9);
      vec2 d = p - o;
      float t = dot(d, dir) / len;
      if (t < -0.5 || t > 0.5) continue;
      float bend = (hash(id + 6.6) - 0.5) * 0.7 * len;
      float off = dot(d, nrm) - bend * (1.0 - 4.0 * t * t) - sin(t * 9.0 + hash(id) * 6.0) * 0.5;
      float line = 1.0 - smoothstep(0.3, 1.0, abs(off) / wpp);
      cover = max(cover, line * smoothstep(0.5, 0.3, abs(t)) * (0.5 + 0.5 * hash(id + 8.1)));
    }
  }
  return cover;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  vec4 A = texture(uA, uv);
  vec4 B = texture(uB, uv);
  vec3 albedo = A.rgb * A.rgb;
  float h0 = (A.a - 0.5) / 0.9;
  vec2 nxy = B.xy * 2.0 - 1.0;
  vec3 N = vec3(nxy, sqrt(max(0.0, 1.0 - dot(nxy, nxy))));
  float ang = B.z * PI;
  vec3 ft = vec3(cos(ang), sin(ang), 0.0);
  float cavity = B.w;

  float depth;
  vec3 P = planeAt(frag, depth);
  vec3 V = normalize(camPos() - P);
  vec3 L = normalize(uLight);
  vec2 l2 = normalize(L.xy);
  float tanE = L.z / max(length(L.xy), 1e-3);

  float shadow = 1.0;
  float s = uStitch * 0.035;
  for (int i = 0; i < 14; i++) {
    float hs = heightAt(P.xy + l2 * s);
    float rayH = h0 + s * tanE / uStitch;
    float diff = (rayH - hs) * uStitch;
    shadow = min(shadow, clamp(0.5 + diff / (0.32 * s + 0.08 * uStitch), 0.0, 1.0));
    s += uStitch * (0.03 + 0.011 * float(i));
  }
  shadow = shadow * shadow * (3.0 - 2.0 * shadow);

  float rot = hash(frag) * PI * 2.0;
  float occ = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = rot + float(i) * 2.39996;
    float rad = (0.05 + 0.4 * float(i) / 11.0) * uStitch;
    float hs = heightAt(P.xy + vec2(cos(a), sin(a)) * rad);
    occ += clamp((hs - h0) * uStitch / (rad * 0.6 + 0.02 * uStitch), 0.0, 1.0) * mix(1.0, 0.55, float(i) / 11.0);
  }
  float ao = clamp(1.0 - occ / 12.0 * 1.05, 0.0, 1.0);

  float ndl = dot(N, L);
  float wrap = clamp((ndl + 0.5) / 1.5, 0.0, 1.0);
  float diffuse = pow(wrap, 1.3);
  vec3 sss = pow(albedo, vec3(1.4)) * clamp(0.6 - ndl, 0.0, 1.0) * 0.22;
  vec3 T = normalize(ft - N * dot(N, ft) + vec3(0.0, 0.0, 1e-4));
  vec3 H = normalize(L + V);
  float th = dot(T, H);
  float aniso = pow(sqrt(max(0.0, 1.0 - th * th)), 12.0);
  float lit = smoothstep(-0.2, 0.4, ndl);
  vec3 spec = (albedo * 0.6 + 0.06) * aniso * 0.4 * uSheen * lit;
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  vec3 sheenRim = mix(albedo, vec3(1.0), 0.4) * rim * 0.7 * uSheen * clamp(ndl + 0.6, 0.0, 1.0);

  vec3 sky = mix(vec3(0.1, 0.1, 0.115), vec3(0.2, 0.2, 0.215), N.z * 0.5 + 0.5) * mix(1.0, 1.6, uDay);
  vec3 col = albedo * sky * ao * cavity;
  col += albedo * diffuse * shadow * 1.2 * mix(0.65, 1.0, ao) * cavity;
  col += sss * mix(0.5, 1.0, ao);
  col += (spec + sheenRim) * shadow * ao;

  float wpp = max(length(fwidth(P.xy)), 1e-3);
  float hair = hairs(P.xy + uOffset + vec2(sin(uTime * 0.4) * 0.3, 0.0), uStitch * 0.5, wpp) * uFuzz;
  vec3 hairCol = mix(albedo, vec3(1.0), 0.1) * (0.5 + 0.9 * clamp(L.z * 0.7 + 0.4, 0.0, 1.0)) * mix(0.6, 1.0, shadow);
  col = mix(col, hairCol * 1.1, hair * 0.4);

  float fd;
  planeAt(uFocus, fd);
  float coc = clamp(uBlur * 3.4 * (1.0 - fd / depth), -1.0, 1.0);
  outColor = vec4(col, coc);
}
`;

const DOF = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uColor;
uniform vec2 uRes;
uniform float uMaxCoc;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec2 frag = gl_FragCoord.xy;
  vec4 c0 = texture(uColor, frag / uRes);
  float r = abs(c0.a) * uMaxCoc;
  if (r < 0.6) {
    outColor = c0;
    return;
  }
  vec3 acc = c0.rgb;
  float wsum = 1.0;
  float rot = hash(frag) * 6.2831;
  for (int i = 0; i < 40; i++) {
    float f = (float(i) + 0.5) / 40.0;
    float rr = sqrt(f) * r;
    float a = rot + float(i) * 2.39996;
    vec4 smp = texture(uColor, (frag + vec2(cos(a), sin(a)) * rr) / uRes);
    float sr = abs(smp.a) * uMaxCoc;
    float w = mix(0.25, 1.0, smoothstep(rr - 1.5, rr + 1.5, sr));
    float lum = dot(smp.rgb, vec3(0.3, 0.59, 0.11));
    w *= 1.0 + lum * lum * 1.5;
    acc += smp.rgb * w;
    wsum += w;
  }
  outColor = vec4(acc / wsum, c0.a);
}
`;

const DOWN = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uFirst;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel * 2.0;
  vec3 a = texture(uSrc, uv + uTexel * vec2(-1.0, -1.0)).rgb;
  vec3 b = texture(uSrc, uv + uTexel * vec2(1.0, -1.0)).rgb;
  vec3 c = texture(uSrc, uv + uTexel * vec2(-1.0, 1.0)).rgb;
  vec3 d = texture(uSrc, uv + uTexel * vec2(1.0, 1.0)).rgb;
  vec3 e = texture(uSrc, uv).rgb;
  vec3 col = (a + b + c + d) * 0.125 + e * 0.5;
  if (uFirst > 0.5) {
    float br = max(col.r, max(col.g, col.b));
    float soft = clamp(br - 0.35, 0.0, 0.6);
    soft = soft * soft / 2.4;
    col *= max(soft, br - 0.65) / max(br, 1e-4);
  }
  outColor = vec4(col, 1.0);
}
`;

const UP = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform vec2 uRes;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = texture(uSrc, uv).rgb * 4.0;
  col += (texture(uSrc, uv + uTexel * vec2(-1.0, 0.0)).rgb + texture(uSrc, uv + uTexel * vec2(1.0, 0.0)).rgb + texture(uSrc, uv + uTexel * vec2(0.0, -1.0)).rgb + texture(uSrc, uv + uTexel * vec2(0.0, 1.0)).rgb) * 2.0;
  col += texture(uSrc, uv + uTexel * vec2(-1.0, -1.0)).rgb + texture(uSrc, uv + uTexel * vec2(1.0, -1.0)).rgb + texture(uSrc, uv + uTexel * vec2(-1.0, 1.0)).rgb + texture(uSrc, uv + uTexel * vec2(1.0, 1.0)).rgb;
  outColor = vec4(col / 16.0, 1.0);
}
`;

const COMPOSITE = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uColor;
uniform sampler2D uBloomTex;
uniform vec2 uRes;
uniform float uBloom;
uniform float uGrain;
uniform float uExposure;
uniform float uTime;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = texture(uColor, uv).rgb + texture(uBloomTex, uv).rgb * uBloom;
  col = aces(col * uExposure);
  col = pow(col, vec3(1.0 / 2.2));
  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  float g = hash(gl_FragCoord.xy + fract(uTime * 7.13) * vec2(311.0, 157.0)) + hash(gl_FragCoord.xy * 1.7 + fract(uTime * 3.7) * 91.0) - 1.0;
  col += g * uGrain * mix(1.0, 0.45, lum);
  outColor = vec4(col, 1.0);
}
`;

const PATTERNS = { snow: 0, stripes: 1, diamonds: 2, plain: 3 };

const toLinear = hex => {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.replace(/./g, c => c + c) : value;
  const n = parseInt(full.slice(0, 6), 16);
  const lin = v => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
};

const luminance = hex => {
  const [r, g, b] = toLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

var DEFAULTS = {
  color: '#b4c7f8', accentColor: '#ffffff', pattern: 'snow',
  stitchSize: 22, tilt: 32, blur: 0.6, lightAngle: 125, sheen: 0.6, fuzz: 0.6, folds: 0.6,
  grain: 0.05, bloom: 0.35, speed: 0.5, cursorFocus: true, cursorPress: 0.35, intro: true,
  still: false,       // true — animatsiyasiz, faqat bitta kadr (juda yengil)
  fps: 30,            // kadrlar tezligi chegarasi (fon uchun 30 yetarli, GPU'ni tejaydi)
  maxScale: 1.25,     // piksel zichligi chegarasi
  maxPixels: 1.4e6,   // canvas maksimal piksel soni (katta ekranda sifat avtomatik pasayadi)
  onReady: null,      // birinchi kadr chizilgach chaqiriladi
  onFail: null        // WebGL konteksti yo'qolsa chaqiriladi
};

function mount(host, options) {
  var live = Object.assign({}, DEFAULTS, options || {});
  var canvas = document.createElement('canvas');
  canvas.className = 'knit-canvas';
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;';
  var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' });
  if (!gl) return null;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var floatTargets = !!gl.getExtension('EXT_color_buffer_float');

  var ok = true;
  function compile(type, source) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { ok = false; try { console.warn('Knit shader:', gl.getShaderInfoLog(sh)); } catch (e) {} }
    return sh;
  }
  function link(fragment) {
    var program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(program, 0, 'position');
    gl.linkProgram(program);
    return program;
  }
  var programs = {
    gbuffer: link(GBUFFER), lighting: link(LIGHTING), dof: link(DOF),
    down: link(DOWN), up: link(UP), composite: link(COMPOSITE)
  };
  var names = Object.keys(programs);
  for (var pi = 0; pi < names.length; pi++) {
    if (!gl.getProgramParameter(programs[names[pi]], gl.LINK_STATUS)) ok = false;
  }
  if (!ok) return null;
  host.appendChild(canvas);

  var locations = new Map();
  function loc(program, name) {
    var map = locations.get(program);
    if (!map) { map = new Map(); locations.set(program, map); }
    if (!map.has(name)) map.set(name, gl.getUniformLocation(program, name));
    return map.get(name);
  }
  function set1(p, n, v) { gl.uniform1f(loc(p, n), v); }
  function set2(p, n, a, b) { gl.uniform2f(loc(p, n), a, b); }
  function set3(p, n, v) { gl.uniform3fv(loc(p, n), v); }
  function seti(p, n, v) { gl.uniform1i(loc(p, n), v); }

  var vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function makeTexture(filter) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function allocate(t, w, h, hdr) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (hdr && floatTargets) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  function target(filter) { return { texture: makeTexture(filter), fbo: gl.createFramebuffer(), w: 1, h: 1 }; }
  function bindTarget(t, w, h, hdr) {
    t.w = w; t.h = h;
    allocate(t.texture, w, h, hdr);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
  }

  var texA = makeTexture(gl.LINEAR), texB = makeTexture(gl.NEAREST);
  var gFbo = gl.createFramebuffer();
  var litTarget = target(gl.LINEAR), dofTarget = target(gl.LINEAR);
  var mips = [0, 1, 2, 3, 4].map(function () { return target(gl.LINEAR); });

  var width = 0, height = 0, scale = 1, raf = 0, last = 0, time = 0, travel = 0;
  var introT = live.intro && !reduce ? 0 : 1;
  var visible = true, dead = false, firstDone = false;
  var cursor = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0, inside: false };
  var focus = { y: 0.45, ty: 0.45 };

  function resize() {
    var rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    var dpr = window.devicePixelRatio || 1;
    scale = Math.min(Math.max(dpr, 1), live.maxScale, Math.sqrt(live.maxPixels / (width * height)));
    scale = Math.max(0.5, scale);
    var w = Math.max(1, Math.round(width * scale));
    var h = Math.max(1, Math.round(height * scale));
    canvas.width = w; canvas.height = h;
    allocate(texA, w, h, false);
    allocate(texB, w, h, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texA, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texB, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    bindTarget(litTarget, w, h, true);
    bindTarget(dofTarget, w, h, true);
    var mw = w, mh = h;
    mips.forEach(function (mip) {
      mw = Math.max(1, Math.floor(mw / 2)); mh = Math.max(1, Math.floor(mh / 2));
      bindTarget(mip, mw, mh, true);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function camera(program, tiltDeg) {
    var tanHalf = Math.tan((34 * Math.PI) / 360);
    set2(program, 'uRes', canvas.width, canvas.height);
    set1(program, 'uTanHalf', tanHalf);
    set1(program, 'uTilt', (Math.max(0, Math.min(60, tiltDeg)) * Math.PI) / 180);
    set1(program, 'uDist', height / 2 / tanHalf);
  }
  function fullscreen(fbo, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function texture(program, name, unit, tex) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    seti(program, name, unit);
  }

  function draw() {
    var s = live;
    var stitch = Math.max(8, s.stitchSize);
    var w = canvas.width, h = canvas.height;
    var day = luminance(s.color) > 0.35 ? 1 : 0;
    var ease = 1 - Math.pow(1 - introT, 3);
    var offset = [travel * 0.35, travel];
    gl.bindVertexArray(vao);

    var g = programs.gbuffer;
    gl.useProgram(g);
    camera(g, s.tilt);
    set1(g, 'uStitch', stitch);
    set1(g, 'uTime', time);
    set1(g, 'uIntro', introT);
    set2(g, 'uOffset', offset[0], offset[1]);
    set3(g, 'uBase', toLinear(s.color));
    set3(g, 'uAccent', toLinear(s.accentColor));
    seti(g, 'uPattern', PATTERNS[s.pattern] != null ? PATTERNS[s.pattern] : 0);
    gl.uniform3f(loc(g, 'uCursor'), cursor.x * scale, (height - cursor.y) * scale, cursor.s * Math.max(0, s.cursorPress));
    set1(g, 'uFolds', Math.max(0, s.folds));
    set1(g, 'uFuzz', Math.max(0, s.fuzz));
    fullscreen(gFbo, w, h);

    var l = programs.lighting;
    gl.useProgram(l);
    camera(l, s.tilt);
    texture(l, 'uA', 0, texA);
    texture(l, 'uB', 1, texB);
    set1(l, 'uStitch', stitch);
    var az = (s.lightAngle * Math.PI) / 180 + Math.sin(time * 0.09) * 0.25;
    var elevation = 0.6;
    gl.uniform3f(loc(l, 'uLight'), Math.cos(az) * Math.cos(elevation), Math.sin(az) * Math.cos(elevation), Math.sin(elevation));
    set1(l, 'uSheen', Math.max(0, s.sheen));
    set1(l, 'uFuzz', Math.max(0, s.fuzz));
    set1(l, 'uTime', time);
    set2(l, 'uOffset', offset[0], offset[1]);
    set2(l, 'uFocus', w * 0.5, h * focus.y);
    set1(l, 'uBlur', Math.max(0, s.blur) * (1 + (1 - ease) * 3));
    set1(l, 'uDay', day);
    fullscreen(litTarget.fbo, w, h);

    var d = programs.dof;
    gl.useProgram(d);
    texture(d, 'uColor', 0, litTarget.texture);
    set2(d, 'uRes', w, h);
    set1(d, 'uMaxCoc', 13 * scale);
    fullscreen(dofTarget.fbo, w, h);

    var down = programs.down;
    gl.useProgram(down);
    var src = dofTarget;
    mips.forEach(function (mip, i) {
      texture(down, 'uSrc', 0, src.texture);
      set2(down, 'uTexel', 1 / src.w, 1 / src.h);
      set1(down, 'uFirst', i === 0 ? 1 : 0);
      fullscreen(mip.fbo, mip.w, mip.h);
      src = mip;
    });
    var up = programs.up;
    gl.useProgram(up);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (var i = mips.length - 1; i > 0; i--) {
      texture(up, 'uSrc', 0, mips[i].texture);
      set2(up, 'uTexel', 1 / mips[i].w, 1 / mips[i].h);
      set2(up, 'uRes', mips[i - 1].w, mips[i - 1].h);
      fullscreen(mips[i - 1].fbo, mips[i - 1].w, mips[i - 1].h);
    }
    gl.disable(gl.BLEND);

    var c = programs.composite;
    gl.useProgram(c);
    texture(c, 'uColor', 0, dofTarget.texture);
    texture(c, 'uBloomTex', 1, mips[0].texture);
    set2(c, 'uRes', w, h);
    set1(c, 'uBloom', Math.max(0, s.bloom) * (day ? 0.5 : 1));
    set1(c, 'uGrain', Math.max(0, s.grain) * (reduce ? 0.6 : 1));
    set1(c, 'uExposure', 1.05 * (0.15 + 0.85 * Math.min(1, introT * 2.5)));
    set1(c, 'uTime', time);
    fullscreen(null, w, h);

    if (!firstDone) {
      firstDone = true;
      if (typeof live.onReady === 'function') { try { live.onReady(); } catch (e) {} }
    }
  }

  function loop(now) {
    raf = 0;
    if (dead || !visible || document.hidden) return;
    var minGap = 1000 / Math.max(5, live.fps);
    if (last && now - last < minGap - 2) { raf = requestAnimationFrame(loop); return; }
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 30;
    last = now;
    var s = live;
    time += dt;
    if (!reduce) travel += dt * s.speed * Math.max(8, s.stitchSize) * 0.35;
    if (introT < 1) introT = Math.min(1, introT + dt / 2.6);
    var follow = 1 - Math.exp(-dt * 8);
    cursor.x += (cursor.tx - cursor.x) * follow;
    cursor.y += (cursor.ty - cursor.y) * follow;
    cursor.s += (cursor.ts - cursor.s) * (1 - Math.exp(-dt * 4));
    focus.ty = s.cursorFocus && cursor.inside ? Math.min(0.92, Math.max(0.08, 1 - cursor.ty / height)) : 0.45;
    focus.y += (focus.ty - focus.y) * (1 - Math.exp(-dt * 2.6));
    draw();
    // "Harakatni kamaytirish" yoqilgan qurilmada animatsiya yo'q: bitta kadr chiziladi
    // live.still: bitta kadr chiziladi (admin/kabinetda qotmasligi uchun); yangilanganda qayta chiziladi
    if (!reduce && !live.still) raf = requestAnimationFrame(loop);
  }
  function start() {
    if (dead || raf || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function onMove(e) {
    var rect = host.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    var inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    if (inside && cursor.s < 0.02) { cursor.x = x; cursor.y = y; }
    cursor.tx = x; cursor.ty = y; cursor.ts = inside ? 1 : 0; cursor.inside = inside;
  }
  function onLeave() { cursor.ts = 0; cursor.inside = false; }
  function onVis() { if (document.hidden) stop(); else start(); }
  function onLost(e) { e.preventDefault(); dead = true; stop(); if (typeof live.onFail === 'function') { try { live.onFail(); } catch (x) {} } }

  var ro = new ResizeObserver(function () { resize(); draw(); });
  ro.observe(host);
  var io = new IntersectionObserver(function (entries) {
    visible = entries.some(function (en) { return en.isIntersecting; });
    if (visible) start(); else stop();
  });
  io.observe(host);
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('webglcontextlost', onLost);
  resize();
  start();
  if (reduce) { draw(); }

  return {
    canvas: canvas,
    update: function (o) {
      if (dead) return;
      Object.assign(live, o || {});
      if (reduce || !raf) { try { draw(); } catch (e) {} }
    },
    destroy: function () {
      dead = true; stop();
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      try {
        gl.deleteBuffer(buffer); gl.deleteVertexArray(vao);
        [texA, texB, litTarget.texture, dofTarget.texture].concat(mips.map(function (m) { return m.texture; })).forEach(function (t) { gl.deleteTexture(t); });
        [gFbo, litTarget.fbo, dofTarget.fbo].concat(mips.map(function (m) { return m.fbo; })).forEach(function (f) { gl.deleteFramebuffer(f); });
        Object.keys(programs).forEach(function (k) { gl.deleteProgram(programs[k]); });
        var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
      } catch (e) {}
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
  };
}

global.KnitBg = { mount: mount, defaults: DEFAULTS };
})(window);
