/* ============================================================
   English Folder — Global site settings loader
   Reads settings/site from Firestore (public read, admin write —
   see FIRESTORE_RULES.txt) and applies it to whichever page loads
   this script: brand colors, brand name, logo, nav labels, payment
   card details — and, on the homepage only, every section of text
   (hero, raqamlar, imkoniyatlar, kirish kartochkalari, blog, footer).
   Include AFTER firebase-config.js on every page that should react
   to admin-configured branding.
   ============================================================ */
(function(){
  // string-lights.js (navbar ostidagi gulchambar) shu skript bilan bir papkada turadi
  const SL_SRC = new URL('navbar-snake-lights.js?v=5', (document.currentScript && document.currentScript.src) || location.href).href;
  // Bosh sahifa orqa foni "Knit" (WebGL2 to'qilgan mato) shu skript bilan bir papkada turadi
  const KNIT_SRC = new URL('knit-bg.js?v=1', (document.currentScript && document.currentScript.src) || location.href).href;



  function shade(hex, percent){
    if(!hex) return hex;
    hex = hex.replace('#', '');
    if(hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    if(hex.length !== 6) return '#' + hex;
    const num = parseInt(hex, 16);
    const amt = Math.round(2.55 * percent);
    let r = (num >> 16) + amt;
    let g = ((num >> 8) & 0x00FF) + amt;
    let b = (num & 0x0000FF) + amt;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1).toUpperCase();
  }

  // Set textContent on every element matching a [data-site-x] selector, only if value is non-empty.
  function setText(selector, value){
    if(value === undefined || value === null || value === '') return;
    document.querySelectorAll(selector).forEach(el => { el.textContent = value; });
  }

  function renderHeroImage(url){
    if(!url) return;
    const safeUrl = url.replace(/"/g, '&quot;');
    document.querySelectorAll('[data-site-hero-visual]').forEach(el => {
      el.innerHTML = `<img src="${safeUrl}" alt="" fetchpriority="high" decoding="async" style="width:100%;height:100%;object-fit:cover;">`;
    });
  }

  // Top-of-page running banner (homepage + admin/student/parent panels) —
  // only shown when the admin has both written text AND left the toggle
  // on. marqueeEnabled defaults to "on" when the field hasn't been saved
  // yet (older settings docs), so existing text keeps showing as before.
  function applyMarquee(text, enabled){
    const wrap = document.querySelector('[data-site-marquee]');
    if(!wrap) return;
    const clean = (text || '').trim();
    if(clean && enabled !== false){
      document.querySelectorAll('[data-site-marquee-text]').forEach(el => { el.textContent = clean; });
      wrap.style.display = '';
    } else {
      wrap.style.display = 'none';
    }
  }

  // Rotating certificate gallery — shown instead of a single hero image
  // when the admin has added one or more certificate URLs. Cross-fades
  // through the list automatically; no controls needed.
  function renderCertificateCarousel(urls){
    if(!Array.isArray(urls) || urls.length === 0) return;
    const safeUrls = urls.map(u => String(u).replace(/"/g, '&quot;'));
    document.querySelectorAll('[data-site-hero-visual]').forEach(el => {
      el.innerHTML =
        `<div class="cert-carousel">` +
        safeUrls.map((u, i) => `<img src="${u}" alt="" class="cert-carousel-slide${i === 0 ? ' is-active' : ''}">`).join('') +
        (safeUrls.length > 1
          ? `<div class="cert-carousel-dots">${safeUrls.map((_, i) => `<span class="cert-carousel-dot${i === 0 ? ' is-active' : ''}"></span>`).join('')}</div>`
          : '') +
        `</div>`;

      if(safeUrls.length > 1){
        const slides = el.querySelectorAll('.cert-carousel-slide');
        const dots = el.querySelectorAll('.cert-carousel-dot');
        let idx = 0;
        setInterval(() => {
          slides[idx].classList.remove('is-active');
          dots[idx].classList.remove('is-active');
          idx = (idx + 1) % slides.length;
          slides[idx].classList.add('is-active');
          dots[idx].classList.add('is-active');
        }, 3500);
      }
    });
  }

  // Footer aloqa havolasi: matn (span) va havola manzili (eng yaqin <a>) birga yangilanadi.
  function applyFooterContact(selector, value, textBuilder, hrefBuilder){
    if(!value) return;
    document.querySelectorAll(selector).forEach(el => {
      el.textContent = textBuilder ? textBuilder(value) : value;
      const link = el.closest('a');
      const href = hrefBuilder ? hrefBuilder(value) : '';
      if(link && href) link.setAttribute('href', href);
    });
  }

  // ---- Maintenance mode overlay — shown to all non-admin visitors when
  // maintenanceMode is true in the settings/site Firestore document.
  // The overlay covers the entire page and blocks interaction; the page
  // content is never removed so no data is lost. Admin pages are exempt.
  const IS_ADMIN_PAGE = (function(){
    const p = window.location.pathname;
    return p.indexOf('/admin/') !== -1;
  })();

// GradientASCII foni (React Bits komponentidan oddiy JavaScript'ga o‘girilgan).
// container ichiga canvas chizadi, to‘xtatish funksiyasini qaytaradi. WebGL2 bo‘lmasa null.
const mountGradientASCII = (function(){
const MAX_COLORS = 8;
const MAX_CLICKS = 4;
const MAX_TRAIL = 24;
const CLICK_LIFE = 1.2;
const TRAIL_LIFE = 0.7;
const TRAIL_STEP = 0.015;
const INTRO_SECONDS = 2.4;
const ATLAS_CELL_W = 60;
const ATLAS_CELL_H = 100;
const ATLAS_COLUMNS = 16;
const FONT_SCALE = 0.78;
const DEFAULT_COLORS = ['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8'];
const DEFAULT_CHARACTERS = ' =+xX0S8#@';
const DEFAULT_FONT = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const SHAPES = { horizon: 0, pinch: 1, rise: 2, eclipse: 3 };
const CLICK_EFFECTS = { none: 0, wave: 1, burst: 2 };

const VERTEX = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const COMMON = `
float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`;

const FIELD = `#version 300 es
precision highp float;
precision highp int;
uniform float uAspect;
uniform float uTime;
uniform int uShape;
uniform vec3 uRamp[8];
uniform int uCount;
uniform float uScale;
uniform float uSoftness;
uniform float uFlow;
uniform vec2 uSeed;
uniform vec4 uTrail[24];
uniform float uRadius;
uniform vec4 uClicks[4];
uniform int uClickEffect;
uniform float uIntro;
uniform float uFrame;
in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAux;
${COMMON}
vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(i), f);
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 0.5 + 0.5 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 labToRgb(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );
}

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 horizon(vec2 p, float time, out float order) {
  float span = 0.5 * max(uAspect, 1.0);
  float x = p.x / span;
  float arch = -0.17 - 0.2 * x * x + 0.02 * sin(time * 0.6);
  float soft = mix(0.05, 0.22, uSoftness);
  float edge = p.y - arch;
  float rim = 0.38 * smoothstep(-soft, 0.42, edge);
  vec2 sun = vec2(0.08 * sin(time * 0.31) * span, 0.58);
  float spread = length((p - sun) / vec2(0.95 * span, 0.75));
  float sky = mix(0.55, 1.0, smoothstep(0.2, 0.95, spread));
  order = clamp(edge * 1.3, 0.0, 1.0);
  return vec3(rim, sky, smoothstep(0.18, 0.62, edge));
}

vec3 pinch(vec2 p, float time, out float order) {
  float span = 0.5 * max(uAspect, 0.75);
  float x = p.x / span;
  float sway = 0.02 * sin(x * 1.7 + time * 0.55);
  float breathe = 1.0 + 0.06 * sin(time * 0.8);
  float width = (0.13 + 0.22 * x * x) * breathe * mix(0.85, 1.2, uSoftness);
  float y = abs(p.y - sway) / width;
  float t = exp(-pow(y, 2.2)) * (0.42 + 0.58 * exp(-x * x * 1.8));
  order = clamp(abs(p.y - sway) * 2.4 + abs(x) * 0.3, 0.0, 1.0);
  return vec3(t, t, 0.0);
}

vec3 rise(vec2 p, float time, out float order) {
  float wide = max(uAspect, 0.9);
  vec2 center = vec2(0.05 * sin(time * 0.45) * wide, -0.7);
  vec2 radius = vec2(0.82 * wide, 0.64 * (1.0 + 0.04 * sin(time * 0.8)));
  float d = length((p - center) / radius);
  float soft = mix(0.6, 1.15, uSoftness);
  float t = clamp(pow(clamp(1.0 - d, 0.0, 1.0), soft) * 1.35, 0.0, 1.0);
  order = clamp((d - 0.2) * 1.3, 0.0, 1.0);
  return vec3(t, t, 0.0);
}

vec3 eclipse(vec2 p, float time, out float order) {
  float fit = min(1.0, uAspect * 1.25);
  float r = 0.23 * fit * (1.0 + 0.015 * sin(time * 0.9));
  float angle = atan(p.y, p.x);
  float rays = noise(vec2(cos(angle), sin(angle)) * 2.2 + time * 0.08) * 0.8 + 0.6;
  float d = length(p) - r;
  float reach = mix(0.07, 0.15, uSoftness) * rays * fit;
  float t = smoothstep(-0.006, 0.006 + 0.02 * uSoftness, d) * exp(-max(d, 0.0) / reach);
  order = clamp(d * 2.0, 0.0, 1.0);
  return vec3(t, t, 0.0);
}

vec4 tone(float t) {
  float x = smoothstep(0.3, 1.0, t) * float(uCount - 1);
  int index = int(floor(x));
  return vec4(mix(uRamp[index], uRamp[min(index + 1, uCount - 1)], fract(x)), smoothstep(0.0, 0.38, t));
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float time = uTime;
  vec2 q = p / uScale;
  vec2 warp = vec2(
    noise(q * 1.6 + uSeed + vec2(0.0, time * 0.3)),
    noise(q * 1.6 + uSeed.yx + vec2(4.3, -time * 0.24))
  ) - 0.5;
  q += warp * uFlow * (uShape == 3 ? 0.04 : 0.18);
  float order = 0.0;
  vec3 shape;
  if (uShape == 0) shape = horizon(q, time, order);
  else if (uShape == 1) shape = pinch(q, time, order);
  else if (uShape == 2) shape = rise(q, time, order);
  else shape = eclipse(q, time, order);

  float reveal = clamp((uIntro * 1.45 - order) / 0.45, 0.0, 1.0);
  reveal = reveal * reveal * (3.0 - 2.0 * reveal);

  float scramble = 0.0;
  for (int i = 0; i < 24; i++) {
    vec4 point = uTrail[i];
    if (point.z <= 0.0) continue;
    vec2 d = p - point.xy;
    scramble = max(scramble, point.z * exp(-dot(d, d) / (uRadius * uRadius)));
  }
  for (int i = 0; i < 4; i++) {
    vec4 c = uClicks[i];
    if (c.w <= 0.0) continue;
    float d = length(p - c.xy);
    if (uClickEffect == 1) {
      scramble = max(scramble, exp(-pow((d - c.z * 0.75) / 0.06, 2.0)) * c.w);
    } else if (uClickEffect == 2) {
      float size = 0.08 + 0.22 * (1.0 - exp(-c.z * 5.0));
      scramble = max(scramble, (1.0 - smoothstep(size * 0.6, size, d)) * c.w);
    }
  }
  vec2 t = clamp(shape.xy * mix(0.7, 1.0, reveal), 0.0, 1.0);
  vec4 mixed = mix(tone(t.x), tone(t.y), shape.z);
  vec3 color = encode(labToRgb(mixed.rgb));
  float alpha = mixed.a * reveal;
  float dither = (hash12(gl_FragCoord.xy + uFrame * 13.7) - 0.5) / 255.0;
  outColor = clamp(vec4(color * alpha + dither, alpha + dither), 0.0, 1.0);
  outAux = vec4(reveal, scramble, 0.0, 1.0);
}`;

const GLYPHS = `
uniform sampler2D uField;
uniform sampler2D uAux;
uniform sampler2D uAtlas;
uniform vec2 uResolution;
uniform vec2 uCell;
uniform vec2 uOffset;
uniform vec2 uAtlasGrid;
uniform float uCount;
uniform float uDensity;
uniform float uOpacity;
uniform float uFlicker;
uniform float uDepth;
uniform float uGlyphTime;
uniform float uSeedValue;
uniform float uLight;
${COMMON}
float sampleGlyph(float index, vec2 local, vec2 coord, float soft) {
  float column = mod(index, uAtlasGrid.x);
  float row = floor(index / uAtlasGrid.x);
  vec2 atlasUv = vec2((column + local.x) / uAtlasGrid.x, (row + 1.0 - local.y) / uAtlasGrid.y);
  vec2 continuous = coord / uAtlasGrid;
  float scale = exp2(soft);
  return textureGrad(uAtlas, atlasUv, dFdx(continuous) * scale, dFdy(continuous) * scale).a;
}

vec4 glyphAt(vec2 px) {
  vec2 coord = (px - uOffset) / uCell;
  vec2 cell = floor(coord);
  vec2 local = coord - cell;
  vec2 uv = clamp(((cell + 0.5) * uCell + uOffset) / uResolution, vec2(0.0), vec2(1.0));
  vec4 field = texture(uField, uv);
  vec4 aux = texture(uAux, uv);
  vec3 visible = uLight > 0.5 ? field.rgb + (1.0 - field.a) : field.rgb;
  float luma = dot(visible, vec3(0.2126, 0.7152, 0.0722));
  float value = uLight > 0.5 ? clamp((1.0 - luma) * 1.5, 0.0, 1.0) : luma;
  float pick = hash12(cell + uSeedValue * 7.31);
  float level = hash12(cell * 1.73 + 4.1 + uSeedValue);
  float tick = floor(uGlyphTime * 9.0 + level * 9.0);
  float wobble = (hash12(cell * 2.31 + tick * 17.7) - 0.5) * uFlicker * 0.4 + (level - 0.5) * 0.1;
  float tone = clamp(pow(value, 0.75) + wobble, 0.0, 1.0);
  float index = floor(tone * (uCount - 1.0) + 0.5);
  float decode = max(aux.g, 1.0 - aux.r);
  if (decode > 0.02) {
    float frame = floor(uGlyphTime * 20.0);
    if (hash12(cell * 3.7 + frame * 5.3) < decode * 1.25) index = 1.0 + floor(hash12(cell + frame * 1.37) * (uCount - 1.0));
  }
  float present = step(pick, uDensity * mix(1.0, 0.3 + tone * 1.1, 0.55));
  float cutoff = smoothstep(0.03, 0.1, value);
  float focus = step(hash12(cell * 0.71 + 9.2 + uSeedValue), uDepth);
  float coverage = sampleGlyph(index, local, coord, focus * 1.2);
  float alpha = uOpacity * present * cutoff * coverage * mix(1.0, 0.35 + 0.65 * level, 0.55) * (1.0 - focus * 0.5);
  if (uLight < 0.5) {
    vec3 light = field.rgb * 0.55 + vec3(0.03) * field.a;
    return vec4(light * alpha, 0.6 * field.a * alpha);
  }
  vec3 ink = visible * 0.8;
  return vec4(ink * alpha, alpha);
}
`;

const HALO = `#version 300 es
precision highp float;
uniform float uDownscale;
in vec2 vUv;
out vec4 outColor;
${GLYPHS}
void main() {
  outColor = glyphAt(gl_FragCoord.xy * uDownscale);
}`;

const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 sum = texture(uSource, vUv) * 0.2270270270;
  sum += texture(uSource, vUv + uStep * 1.3846153846) * 0.3162162162;
  sum += texture(uSource, vUv - uStep * 1.3846153846) * 0.3162162162;
  sum += texture(uSource, vUv + uStep * 3.2307692308) * 0.0702702703;
  sum += texture(uSource, vUv - uStep * 3.2307692308) * 0.0702702703;
  outColor = sum;
}`;

const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uHalo;
uniform float uGlow;
uniform float uGradient;
uniform float uGrain;
uniform float uFrame;
in vec2 vUv;
out vec4 outColor;
${GLYPHS}
void main() {
  vec4 base = texture(uField, vUv) * uGradient;
  vec4 glyph = glyphAt(gl_FragCoord.xy);
  vec4 halo = texture(uHalo, vUv) * uGlow;
  vec4 color;
  if (uLight < 0.5) {
    color = base + glyph + halo;
  } else {
    color = glyph + base * (1.0 - glyph.a);
    color += halo * 0.6 * (1.0 - color.a);
  }
  float grain = (hash12(gl_FragCoord.xy + uFrame * vec2(17.0, 59.0)) + hash12(gl_FragCoord.xy * 1.31 + uFrame * 7.0) - 1.0) * uGrain;
  float body = clamp(color.a, 0.0, 1.0);
  color.rgb += grain * (0.25 + body) * 0.5;
  color.a = clamp(color.a, 0.0, 1.0);
  color.rgb = clamp(color.rgb, 0.0, color.a);
  outColor = color;
}`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const toLinear = value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

const toLab = ([r, g, b]) => {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
};

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const link = (gl, fragmentSource) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  return { program, uniforms: {} };
};

const resolve = (gl, item) => {
  if (!gl.getProgramParameter(item.program, gl.LINK_STATUS)) return false;
  const count = gl.getProgramParameter(item.program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(item.program, i);
    if (!info) continue;
    const name = info.name.replace(/\[0\]$/, '');
    item.uniforms[name] = gl.getUniformLocation(item.program, name);
  }
  return true;
};

const createTarget = (gl, count) => {
  const textures = Array.from({ length: count }, () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });
  return { textures, framebuffer: gl.createFramebuffer(), width: 0, height: 0 };
};

const sizeTarget = (gl, target, width, height) => {
  if (target.width === width && target.height === height) return;
  target.width = width;
  target.height = height;
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
  target.textures.forEach((texture, i) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
};

const buildAtlas = (gl, characters, fontFamily) => {
  const list = [...new Set([...characters].filter(char => char !== '\n' && char !== '\r'))];
  if (!list.length) list.push(' ');
  const font = `300 ${Math.round(ATLAS_CELL_H * FONT_SCALE)}px ${fontFamily}`;
  const columns = Math.min(ATLAS_COLUMNS, list.length);
  const rows = Math.ceil(list.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_CELL_W * columns;
  canvas.height = ATLAS_CELL_H * rows;
  const context = canvas.getContext('2d');
  if (context) {
    context.font = font;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    list.forEach((char, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      context.fillText(char, column * ATLAS_CELL_W + ATLAS_CELL_W / 2, row * ATLAS_CELL_H + ATLAS_CELL_H / 2 + 3);
    });
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { texture, count: list.length, grid: [columns, rows] };
};

return function(container, options = {}){
  const { colors, shape = 'horizon', characters, cellSize = 18, density = 0.8, glyphOpacity = 0.85, glow = 0.2,
    depthOfField = 0, flicker = 0.2, softness = 0.5, scale = 1, flow = 0.5, speed = 1, gradientOpacity = 0.9,
    grain = 0.08, variation = 0, mouseInteraction = true, scrambleRadius = 0.1, clickEffect = 'wave',
    intro = true, lightMode = false, fontFamily, dpr } = options;
  const palette = (Array.isArray(colors) && colors.length ? colors : DEFAULT_COLORS).slice(0, MAX_COLORS);
  const settings = {
    colors: palette.length > 1 ? palette : [palette[0], palette[0]],
    shape: SHAPES[shape] ?? 0,
    characters: characters || DEFAULT_CHARACTERS,
    cellSize: clamp(cellSize, 6, 64),
    density: clamp(density, 0, 1),
    glyphOpacity: clamp(glyphOpacity, 0, 1),
    glow: clamp(glow, 0, 2),
    depthOfField: clamp(depthOfField, 0, 1),
    flicker: clamp(flicker, 0, 1),
    softness: clamp(softness, 0, 1),
    scale: clamp(scale, 0.4, 2.5),
    flow: clamp(flow, 0, 2),
    speed: Math.max(0, speed),
    gradientOpacity: clamp(gradientOpacity, 0, 1),
    grain: clamp(grain, 0, 0.4),
    variation: Math.max(0, variation),
    mouseInteraction,
    scrambleRadius: clamp(scrambleRadius, 0.02, 0.4),
    clickEffect: CLICK_EFFECTS[clickEffect] ?? 1,
    intro,
    lightMode,
    fontFamily: fontFamily || DEFAULT_FONT,
    dpr
  };
  const settingsRef = { current: settings };
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if(!gl) return null;
  container.appendChild(canvas);
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const field = link(gl, FIELD);
    const halo = link(gl, HALO);
    const blur = link(gl, BLUR);
    const composite = link(gl, COMPOSITE);
    if (!field || !halo || !blur || !composite) return undefined;
    const programs = [field, halo, blur, composite];
    if (!parallel && !programs.every(item => resolve(gl, item))) {
      programs.forEach(item => gl.deleteProgram(item.program));
      return undefined;
    }
    const vao = gl.createVertexArray();
    const fieldTarget = createTarget(gl, 2);
    const haloA = createTarget(gl, 1);
    const haloB = createTarget(gl, 1);

    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const colorCache = new Map();
    const parse = value => {
      const key = String(value);
      const cached = colorCache.get(key);
      if (cached) return cached;
      let rgb = [0, 0, 0];
      if (probe) {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = '#000000';
        probe.fillStyle = key;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        rgb = [r / 255, g / 255, b / 255];
      }
      colorCache.set(key, rgb);
      return rgb;
    };

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const view = { width: 1, height: 1, ratio: 1 };
    const ramp = new Float32Array(MAX_COLORS * 3);
    const clickData = new Float32Array(MAX_CLICKS * 4);
    const clicks = [];
    const trailData = new Float32Array(MAX_TRAIL * 4);
    const trail = [];
    const pointer = { x: 0, y: 0, inside: false };
    let atlas = null;
    let atlasKey = '';
    let paletteKey = '';
    let time = 0;
    let glyphTime = 0;
    let introClock = settingsRef.current.intro && !reduce ? 0 : 1;
    let frameSeed = 0;
    let grainClock = 0;
    let raf = 0;
    let last = 0;
    let visible = true;
    let disposed = false;
    let ready = !parallel;

    const linked = () =>
      !parallel || programs.every(item => gl.getProgramParameter(item.program, parallel.COMPLETION_STATUS_KHR));

    const release = () => {
      if (gl.isContextLost()) return;
      if (!ready && !linked()) {
        requestAnimationFrame(release);
        return;
      }
      programs.forEach(item => gl.deleteProgram(item.program));
    };

    const syncAtlas = () => {
      const s = settingsRef.current;
      const key = `${s.fontFamily}|${s.characters}`;
      if (key === atlasKey && atlas) return;
      atlasKey = key;
      if (atlas) gl.deleteTexture(atlas.texture);
      atlas = buildAtlas(gl, s.characters, s.fontFamily);
      document.fonts?.load?.(`300 64px ${s.fontFamily}`, s.characters).then(
        () => {
          if (disposed || atlasKey !== key) return;
          if (atlas) gl.deleteTexture(atlas.texture);
          atlas = buildAtlas(gl, s.characters, s.fontFamily);
          draw();
        },
        () => {}
      );
    };

    const syncPalette = () => {
      const s = settingsRef.current;
      const key = s.colors.join(',');
      if (key === paletteKey) return;
      paletteKey = key;
      s.colors.forEach((color, i) => ramp.set(toLab(parse(color)), i * 3));
    };

    const bindGlyphs = (program, width, height) => {
      if (!atlas) return;
      const s = settingsRef.current;
      const u = program.uniforms;
      const cellH = s.cellSize * view.ratio;
      const cellW = cellH * (ATLAS_CELL_W / ATLAS_CELL_H);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTarget.textures[0]);
      gl.uniform1i(u.uField, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fieldTarget.textures[1]);
      gl.uniform1i(u.uAux, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, atlas.texture);
      gl.uniform1i(u.uAtlas, 2);
      gl.uniform2f(u.uResolution, width, height);
      gl.uniform2f(u.uCell, cellW, cellH);
      gl.uniform2f(
        u.uOffset,
        (width - Math.ceil(width / cellW) * cellW) / 2,
        (height - Math.ceil(height / cellH) * cellH) / 2
      );
      gl.uniform2f(u.uAtlasGrid, atlas.grid[0], atlas.grid[1]);
      gl.uniform1f(u.uCount, atlas.count);
      gl.uniform1f(u.uDensity, s.density);
      gl.uniform1f(u.uOpacity, s.glyphOpacity);
      gl.uniform1f(u.uFlicker, reduce ? 0 : s.flicker);
      gl.uniform1f(u.uDepth, s.depthOfField);
      gl.uniform1f(u.uGlyphTime, glyphTime);
      gl.uniform1f(u.uSeedValue, s.variation);
      gl.uniform1f(u.uLight, s.lightMode ? 1 : 0);
    };

    const draw = () => {
      if (!ready) return;
      const s = settingsRef.current;
      const aspect = view.width / view.height;
      syncAtlas();
      syncPalette();
      gl.bindVertexArray(vao);
      gl.disable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fieldTarget.framebuffer);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, fieldTarget.width, fieldTarget.height);
      gl.useProgram(field.program);
      const fu = field.uniforms;
      gl.uniform1f(fu.uAspect, aspect);
      gl.uniform1f(fu.uTime, time);
      gl.uniform1i(fu.uShape, s.shape);
      gl.uniform3fv(fu.uRamp, ramp);
      gl.uniform1i(fu.uCount, s.colors.length);
      gl.uniform1f(fu.uScale, s.scale);
      gl.uniform1f(fu.uSoftness, s.softness);
      gl.uniform1f(fu.uFlow, s.flow);
      gl.uniform2f(fu.uSeed, s.variation * 3.17, s.variation * 1.91);
      gl.uniform4fv(fu.uTrail, trailData);
      gl.uniform1f(fu.uRadius, s.scrambleRadius);
      gl.uniform4fv(fu.uClicks, clickData);
      gl.uniform1i(fu.uClickEffect, s.clickEffect);
      gl.uniform1f(fu.uIntro, introClock);
      gl.uniform1f(fu.uFrame, frameSeed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const glowing = s.glow > 0.001;
      if (glowing) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, haloA.framebuffer);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
        gl.viewport(0, 0, haloA.width, haloA.height);
        gl.useProgram(halo.program);
        bindGlyphs(halo, canvas.width, canvas.height);
        gl.uniform1f(halo.uniforms.uDownscale, canvas.width / haloA.width);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.useProgram(blur.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(blur.uniforms.uSource, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, haloB.framebuffer);
        gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
        gl.uniform2f(blur.uniforms.uStep, 1 / haloA.width, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, haloA.framebuffer);
        gl.bindTexture(gl.TEXTURE_2D, haloB.textures[0]);
        gl.uniform2f(blur.uniforms.uStep, 0, 1 / haloA.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(composite.program);
      bindGlyphs(composite, canvas.width, canvas.height);
      const cu = composite.uniforms;
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
      gl.uniform1i(cu.uHalo, 3);
      gl.uniform1f(cu.uGlow, glowing ? s.glow : 0);
      gl.uniform1f(cu.uGradient, s.gradientOpacity);
      gl.uniform1f(cu.uGrain, s.grain);
      gl.uniform1f(cu.uFrame, frameSeed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const s = settingsRef.current;
      view.width = Math.max(1, container.clientWidth);
      view.height = Math.max(1, container.clientHeight);
      view.ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(view.width * view.ratio));
      canvas.height = Math.max(1, Math.round(view.height * view.ratio));
      sizeTarget(
        gl,
        fieldTarget,
        Math.max(1, Math.round(canvas.width / 2)),
        Math.max(1, Math.round(canvas.height / 2))
      );
      const haloWidth = Math.max(1, Math.round(canvas.width / 4));
      const haloHeight = Math.max(1, Math.round(canvas.height / 4));
      sizeTarget(gl, haloA, haloWidth, haloHeight);
      sizeTarget(gl, haloB, haloWidth, haloHeight);
      draw();
      wake();
    };

    const updateInput = dt => {
      trail.forEach(point => {
        point.age += dt;
      });
      while (trail.length && trail[trail.length - 1].age > TRAIL_LIFE) trail.pop();
      for (let i = 0; i < MAX_TRAIL; i++) {
        const point = trail[i];
        if (!point) {
          trailData[i * 4 + 2] = 0;
          continue;
        }
        const k = 1 - point.age / TRAIL_LIFE;
        trailData.set([point.x, point.y, k * k, 0], i * 4);
      }
      clicks.forEach(click => {
        click.age += dt;
      });
      while (clicks.length && clicks[clicks.length - 1].age > CLICK_LIFE) clicks.pop();
      for (let i = 0; i < MAX_CLICKS; i++) {
        const click = clicks[i];
        if (!click) {
          clickData[i * 4 + 3] = 0;
          continue;
        }
        const k = click.age / CLICK_LIFE;
        const envelope = Math.min(1, click.age / 0.08) * (1 - k) * (1 - k);
        clickData.set([click.x, click.y, click.age, envelope], i * 4);
      }
    };

    const frame = now => {
      raf = 0;
      if (disposed || !visible || document.hidden) return;
      if (!ready) {
        if (!gl.isContextLost() && !linked()) {
          raf = requestAnimationFrame(frame);
          return;
        }
        if (!programs.every(item => resolve(gl, item))) {
          dispose();
          return;
        }
        ready = true;
      }
      const s = settingsRef.current;
      const dt = last ? clamp((now - last) / 1000, 0.001, 0.05) : 1 / 60;
      last = now;
      if (!reduce) {
        time += dt * s.speed * 0.5;
        glyphTime += dt * Math.max(s.speed, 0.15);
      }
      if (introClock < 1) introClock = Math.min(1, introClock + dt / INTRO_SECONDS);
      grainClock += dt;
      if (!reduce && grainClock > 1 / 24) {
        grainClock = 0;
        frameSeed = (frameSeed + 1) % 97;
      }
      updateInput(dt);
      draw();
      const busy = !reduce || introClock < 1 || clicks.length > 0 || trail.length > 0;
      if (busy) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    function wake() {
      if (!raf && !disposed && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }

    const locate = event => {
      const rect = container.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(1, rect.width);
      const y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
      const aspect = rect.width / Math.max(1, rect.height);
      pointer.inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      pointer.x = (x - 0.5) * aspect;
      pointer.y = y - 0.5;
    };

    const onPointerMove = event => {
      locate(event);
      const s = settingsRef.current;
      if (!pointer.inside || !s.mouseInteraction || reduce) return;
      const head = trail[0];
      const gap = head ? Math.hypot(pointer.x - head.x, pointer.y - head.y) : Infinity;
      if (gap < TRAIL_STEP) return;
      if (head && head.age < 0.1) {
        const steps = Math.min(6, Math.floor(gap / (TRAIL_STEP * 2)));
        for (let i = 1; i <= steps; i++) {
          const k = i / (steps + 1);
          trail.unshift({ x: head.x + (pointer.x - head.x) * k, y: head.y + (pointer.y - head.y) * k, age: 0 });
        }
      }
      trail.unshift({ x: pointer.x, y: pointer.y, age: 0 });
      trail.length = Math.min(trail.length, MAX_TRAIL);
      wake();
    };

    const onPointerDown = event => {
      locate(event);
      const s = settingsRef.current;
      if (!pointer.inside || !s.clickEffect || reduce) return;
      clicks.unshift({ x: pointer.x, y: pointer.y, age: 0 });
      if (clicks.length > MAX_CLICKS) clicks.pop();
      wake();
    };

    const onVisibility = () => {
      last = 0;
      wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(container);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    resize();

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibility);
      [fieldTarget, haloA, haloB].forEach(target => {
        target.textures.forEach(texture => gl.deleteTexture(texture));
        gl.deleteFramebuffer(target.framebuffer);
      });
      if (atlas) gl.deleteTexture(atlas.texture);
      gl.deleteVertexArray(vao);
      if (canvas.isConnected) {
        release();
      } else {
        programs.forEach(item => gl.deleteProgram(item.program));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };

    return dispose;
};
})();

  let maintenanceOverlayEl = null;
  let maintenanceBgStop = null;

  function showMaintenanceOverlay(msg){
    if(IS_ADMIN_PAGE) return;
    if(maintenanceOverlayEl) return; // already shown
    const text = (msg && msg.trim()) ? msg.trim()
      : "Sayt takomillashtirilmoqda. Tez orada ishga tushadi!";

    const el = document.createElement('div');
    el.id = 'maintenanceModeOverlay';
    el.innerHTML = `
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;700;800&display=swap">
<style>
/* sahifaning o'z shriftlari (masalan sarlavhalardagi serif) bu yerga ta'sir qilmasin */
#maintenanceModeOverlay, #maintenanceModeOverlay * { font-family:'Inter','Segoe UI',Arial,sans-serif !important; }
#maintenanceModeOverlay {
  position:fixed; inset:0; z-index:99999;
  background: #05060f;
  font-family: 'Inter', 'Segoe UI', sans-serif;
  overflow:hidden;
}
#mnt-bg { position:absolute; inset:0; overflow:hidden; }
/* WebGL ishlamaydigan eski qurilma uchun oddiy gradient */
#mnt-bg.mnt-bg-static { background:linear-gradient(180deg,#a5d8ff 0%,#38bdf8 25%,#1e3fd8 55%,#05060f 80%); }
#mnt-content {
  position:relative; z-index:1; height:100%; overflow-y:auto;
  display:flex; flex-direction:column;
}
#mnt-body {
  flex:1; display:flex; flex-direction:column;
  align-items:center; justify-content:flex-end;
  padding:1.25rem 1rem 3vh;
  text-align:center;
}
.mnt-panel {
  width:100%; max-width:640px;
  display:flex; flex-direction:column; align-items:center;
}
/* heading */
.mnt-h1 {
  margin:0 0 .25rem; font-size:clamp(1.3rem,5.3vw,2rem);
  font-weight:800; color:#ffffff; line-height:1.2;
  text-shadow:0 2px 10px rgba(0,0,0,.85);
}
.mnt-h2 {
  margin:0 0 .7rem; font-size:clamp(1.3rem,5.3vw,2rem);
  font-weight:800; color:#8ecbff; line-height:1.2;
  text-shadow:0 2px 10px rgba(0,0,0,.85);
}
.mnt-sub {
  margin:0; color:#cfe0ff; font-size:clamp(.92rem,3.4vw,1.05rem);
  text-shadow:0 1px 8px rgba(0,0,0,.9);
}
/* social */
.mnt-bottom { flex-shrink:0; width:100%; }
.mnt-social {
  text-align:center; padding:8px 0 24px; font-size:1rem; color:#cfe0ff;
  text-shadow:0 1px 6px rgba(0,0,0,.8);
}
.mnt-social-icons { display:flex; gap:12px; justify-content:center; margin-top:8px; }
.mnt-social-icon {
  width:40px; height:40px; border-radius:50%;
  display:flex; align-items:center; justify-content:center;
  text-decoration:none; transition:transform .2s, box-shadow .2s;
  overflow:hidden;
}
.mnt-social-icon:hover { transform:scale(1.1); box-shadow:0 4px 16px rgba(41,182,246,.4); }
</style>
<div id="mnt-bg"></div>
<div id="mnt-content">
<div id="mnt-body">
  <div class="mnt-panel">
  <!-- text -->
  <h2 class="mnt-h1">Sayt takomillashtirilmoqda.</h2>
  <h2 class="mnt-h2">Tez orada ishga tushadi!</h2>
  <p class="mnt-sub">Sabr-toqatli bo'lganingiz uchun rahmat!</p>
  </div>
</div>

<div class="mnt-bottom">
  <div class="mnt-social">
    Bizni Telegramda kuzating:
    <div class="mnt-social-icons">
      <a class="mnt-social-icon mnt-tg-icon" href="https://t.me/djami_teacher" target="_blank" rel="noopener" aria-label="Telegram">
        <svg viewBox="40 66 140 126" width="34" height="31" aria-hidden="true"><path fill="#37aee2" d="M54.3,118.8c35-15.2,58.3-25.3,70-30.2c33.3-13.9,40.3-16.3,44.8-16.4c1,0,3.2,0.2,4.7,1.4c1.2,1,1.5,2.3,1.7,3.3s0.4,3.1,0.2,4.7c-1.8,19-9.6,65.1-13.6,86.3c-1.7,9-5,12-8.2,12.3c-7,0.6-12.3-4.6-19-9c-10.6-6.9-16.5-11.2-26.8-18c-11.9-7.8-4.2-12.1,2.6-19.1c1.8-1.8,32.5-29.8,33.1-32.3c0.1-0.3,0.1-1.5-0.6-2.1c-0.7-0.6-1.7-0.4-2.5-0.2c-1.1,0.2-17.9,11.4-50.6,33.5c-4.8,3.3-9.1,4.9-13,4.8c-4.3-0.1-12.5-2.4-18.7-4.4c-7.5-2.4-13.5-3.7-13-7.9C45.7,123.3,48.7,121.1,54.3,118.8z"/></svg>
      </a>
    </div>
  </div>
</div>
</div>
`;

    document.body.appendChild(el);
    maintenanceOverlayEl = el;
    document.body.style.overflow = 'hidden';
    // Harakatlanuvchi fon
    const bg = el.querySelector('#mnt-bg');
    try{
      maintenanceBgStop = mountGradientASCII(bg, {
        colors: ['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8'],
        shape: 'horizon', characters: ' =+xX0S8#@', cellSize: 18, density: 0.8, dpr: 1.5,
        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif"
      });
    }catch(e){ console.warn('Fon chizilmadi:', e); }
    if(!maintenanceBgStop) bg.classList.add('mnt-bg-static');
  }

  function hideMaintenanceOverlay(){
    if(!maintenanceOverlayEl) return;
    if(maintenanceBgStop){ maintenanceBgStop(); maintenanceBgStop = null; }
    maintenanceOverlayEl.remove();
    maintenanceOverlayEl = null;
    document.body.style.overflow = '';
  }

  function escapeHtmlMaint(s){
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ---- Chatlarni yashirish/ko'rsatish (settings/site.chatsHidden) ----
  // Faqat ko'rinishni o'zgartiradi: Firestore'dagi yozishmalarga tegmaydi,
  // "Ko'rsatish" tanlansa hammasi avvalgidek qaytadi.
  function applyChatsHidden(hidden){
    hidden = hidden === true;
    window.__chatsHidden = hidden;
    document.documentElement.classList.toggle('chats-hidden', hidden);
    if(!document.getElementById('chatsHiddenStyle')){
      const st = document.createElement('style');
      st.id = 'chatsHiddenStyle';
      st.textContent =
        'html.chats-hidden #view-chat, html.chats-hidden #chatBadge, html.chats-hidden #sbnMenuBadge{display:none !important;}';
      document.head.appendChild(st);
    }
    // Talaba kabineti yon menyusi: havola va uning <li> qatori (mobil "Menyu" ro'yxati shu havola holatiga ergashadi)
    ['navChat'].forEach(id => {
      const a = document.getElementById(id);
      if(!a) return;
      a.style.display = hidden ? 'none' : '';
      const li = a.closest('li');
      if(li) li.style.display = hidden ? 'none' : '';
    });
    // Chat ochiq turgan bo'lsa, bosh sahifaga o'tkazamiz
    if(hidden){
      const v = document.getElementById('view-chat');
      if(v && !v.hidden && typeof window.switchView === 'function') window.switchView('home');
    }
  }

  // ---- Qor effekti: settings/site.snowEnabled / snowAmount / snowSpeed ----
  // Admin panel > Sayt sozlamalari dagi "Qor effekti" kartasi orqali boshqariladi.
  // Canvas shu skript yuklangan har bir sahifada o'zi yaratiladi.
  const SNOW_CFG_KEY = 'efSnowCfg';
  const snowFx = (function(){
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let cv = null, ctx = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0, bound = false;
    let items = [], cfg = { enabled: true, amount: 50, speed: 100 };
    const MAX_DESKTOP = 110, MAX_MOBILE = 56;     // miqdor 100% bo'lganda zarralar soni

    function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
    function num(v, def, min, max){
      const n = (v === undefined || v === null || v === '') ? NaN : Number(v);
      return isFinite(n) ? clamp(n, min, max) : def;
    }
    function target(){ return Math.round((W < 700 ? MAX_MOBILE : MAX_DESKTOP) * cfg.amount / 100); }
    function make(initial){
      return {
        x: Math.random() * W, y: initial ? Math.random() * H : -20,
        r: 1.2 + Math.random() * 3.4,
        vy: 0.5 + Math.random() * 1.1,
        sw: 0.4 + Math.random() * 0.9,
        ph: Math.random() * 6.2832, sp: 0.005 + Math.random() * 0.012,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02,
        o: 0.55 + Math.random() * 0.4
      };
    }
    function fit(){
      const n = target();
      while(items.length < n) items.push(make(true));
      if(items.length > n) items.length = n;
    }
    function flake(x, y, r, o, rot){
      ctx.globalAlpha = o;
      if(r < 2.3){
        // uzoqdagi mayda parcha: yumshoq xira nuqta
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.5, 'rgba(235,245,255,.7)');
        g.addColorStop(1, 'rgba(235,245,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, 6.2832); ctx.fill();
        return;
      }
      // yaqindagi katta parcha: olti qirrali qor kristali
      const L = r * 2.4;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(0.9, r * 0.32);
      ctx.shadowColor = 'rgba(90,140,210,.85)'; ctx.shadowBlur = 3;   // och fonda ham ko'rinsin
      for(let k = 0; k < 6; k++){
        ctx.save(); ctx.rotate(k * Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -L);
        ctx.moveTo(0, -L * 0.55); ctx.lineTo(L * 0.28, -L * 0.82);
        ctx.moveTo(0, -L * 0.55); ctx.lineTo(-L * 0.28, -L * 0.82);
        ctx.stroke(); ctx.restore();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function frame(t){
      raf = requestAnimationFrame(frame);
      if(t - last < 28) return; last = t;            // ~35 kadr/s, yengil bo'lishi uchun
      ctx.clearRect(0, 0, W, H);
      const f = cfg.speed / 100;                     // tezlik koeffitsiyenti
      for(let i = 0; i < items.length; i++){
        const p = items[i];
        p.ph += p.sp * 6 * f; p.y += p.vy * f; p.x += Math.sin(p.ph) * p.sw * f; p.rot += p.vr * f;
        if(p.y > H + 30 || p.x < -30 || p.x > W + 30){ items[i] = make(false); continue; }
        flake(p.x, p.y, p.r, p.o, p.rot);
      }
      ctx.globalAlpha = 1;
    }
    function start(){ if(!raf && cv) raf = requestAnimationFrame(frame); }
    function stop(){ if(raf){ cancelAnimationFrame(raf); raf = 0; } }
    function resize(){
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fit();
    }
    function ensure(){
      if(cv) return true;
      if(!document.body) return false;
      // eski, sahifaga qo'lda joylangan qor canvasi bo'lsa, ikki qavat bo'lib qolmasin
      const old = document.getElementById('snowFx');
      if(old){ try{ if(window.snowOff) window.snowOff(); }catch(e){} old.remove(); }
      cv = document.createElement('canvas');
      cv.id = 'siteSnowFx'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9990;';
      document.body.appendChild(cv);
      ctx = cv.getContext('2d');
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if(!bound){
        bound = true;
        window.addEventListener('resize', () => { if(cv) resize(); });
        document.addEventListener('visibilitychange', () => {
          if(document.hidden) stop(); else if(cfg.enabled && cv) start();
        });
      }
      resize();
      return true;
    }
    // data: settings/site hujjati (yoki {snowEnabled, snowAmount, snowSpeed}).
    // preview=true bo'lsa keshga yozilmaydi (admin slayderni surib ko'rayotganda).
    function applyData(data, preview){
      let src = data || {};
      const has = src.snowEnabled !== undefined || src.snowAmount !== undefined || src.snowSpeed !== undefined;
      if(has){
        if(!preview){
          try{ localStorage.setItem(SNOW_CFG_KEY, JSON.stringify({
            snowEnabled: src.snowEnabled, snowAmount: src.snowAmount, snowSpeed: src.snowSpeed })); }catch(e){}
        }
      } else {
        // sozlamalar keshida qor maydonlari bo'lmasa (masalan boshqa forma yozib ketgan), oxirgi ma'lum qiymatni olamiz
        try{ const c = JSON.parse(localStorage.getItem(SNOW_CFG_KEY) || 'null'); if(c) src = c; }catch(e){}
      }
      cfg = {
        enabled: src.snowEnabled !== false,            // standart: yoqilgan
        amount: num(src.snowAmount, 50, 5, 100),
        speed: num(src.snowSpeed, 100, 20, 250)
      };
      // sarlavhadagi qor uyumi (CSS) uchun belgi: qor yoqilgan va admin panel bo'lmasa
      const adminView = IS_ADMIN_PAGE || !!document.getElementById('snowFxCard');
      document.documentElement.classList.toggle('snow-on', cfg.enabled && !adminView);
      if(reduce) return;                               // "harakatni kamaytirish" yoqilgan qurilmada qor yo'q
      // admin panelda qor ko'rsatilmaydi (sozlama kartasi bor sahifa ham admin hisoblanadi)
      if(IS_ADMIN_PAGE || document.getElementById('snowFxCard')){
        stop(); if(cv){ ctx.clearRect(0, 0, W, H); cv.style.display = 'none'; }
        // sahifaga qo'lda joylangan eski qor canvasi bo'lsa, uni ham o'chiramiz
        try{ if(window.snowOff) window.snowOff(); }catch(e){}
        ['snowFx', 'siteSnowFx'].forEach(id => {
          const el = document.getElementById(id);
          if(el){ el.style.display = 'none'; if(id === 'snowFx') el.remove(); }
        });
        return;
      }
      if(!cfg.enabled){
        stop();
        if(cv){ ctx.clearRect(0, 0, W, H); cv.style.display = 'none'; }
        return;
      }
      if(!ensure()) return;
      cv.style.display = '';
      fit();
      if(!document.hidden) start();
    }
    return { apply: applyData };
  })();
  // ---- Navbar ostidagi gulchambar (String Lights, three.js) ----
  // Qor effekti yoqilgan bo'lsa ko'rinadi (bayram ko'rinishi). Alohida o'chirish uchun
  // settings/site hujjatiga garlandEnabled: false yozing (true — qor o'chiq bo'lsa ham ko'rsatadi).
  // Faqat tepada umumiy navbar ([data-site-nav-home]) bor sahifalarda ishlaydi; admin panelda yo'q.
  const garlandFx = (function(){
    let loading = false, lastData = null, watching = false;
    function hasTarget(){
      return !!(window.STRING_LIGHTS_TARGET || document.querySelector('[data-string-lights-target], [data-site-nav-home]'));
    }
    // Gulchambar faqat tungi rejimda (html[data-theme="dark"]) ko'rinadi
    function isNight(){
      return document.documentElement.getAttribute('data-theme') === 'dark';
    }
    function load(cb){
      if(window.SiteStringLights){ cb(); return; }
      if(loading) return;
      loading = true;
      const sc = document.createElement('script');
      sc.src = SL_SRC; sc.async = true;
      sc.onload = function(){ loading = false; cb(); };
      sc.onerror = function(){ loading = false; };
      document.head.appendChild(sc);
    }
    // Kunduzgi/tungi rejim almashganda darrov yoqish yoki o'chirish
    function watchTheme(){
      if(watching) return;
      watching = true;
      new MutationObserver(function(){ if(lastData) apply(lastData); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    function apply(data){
      if(data) lastData = data;
      watchTheme();
      const adminView = IS_ADMIN_PAGE || !!document.getElementById('snowFxCard');
      const src = data || {};
      const on = !adminView && hasTarget() && isNight() && (src.garlandEnabled === true || (src.garlandEnabled !== false && src.snowEnabled !== false));
      if(on){
        const go = function(){ load(function(){ if(isNight()) window.SiteStringLights.start(); }); };
        if('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
      } else if(window.SiteStringLights){
        window.SiteStringLights.stop();
      }
    }
    return { apply: apply };
  })();
  // ---- Bosh sahifa orqa foni: "Knit" (to'qilgan mato, WebGL2) ----
  // settings/site: homeBgMode = 'glass' (standart: eski shisha fon, hech narsa o'zgarmaydi) yoki 'knit'.
  // Faqat bosh sahifada (body.home-body) ishlaydi, admin sahifalarda yo'q. knit-bg.js faqat 'knit' tanlanganda yuklanadi.
  // Knit tayyor bo'lguncha (yoki WebGL2 bo'lmasa) eski fon ko'rinib turadi; tayyor bo'lgach yumshoq almashadi.
  const homeBgFx = (function(){
    let host = null, ctl = null, loading = false, last = null, watching = false, imgMode = false;
    // WebGL2 bo'lmagan (yoki Knit ishlamagan) qurilmada tayyor rasm ko'rsatiladi (knit-light.jpg / knit-dark.jpg shu skript bilan bir papkada)
    const IMG_LIGHT = new URL('knit-light.jpg', KNIT_SRC).href;
    const IMG_DARK = new URL('knit-dark.jpg', KNIT_SRC).href;
    const PATTERNS = ['snow', 'stripes', 'diamonds', 'plain'];
    const hex = v => /^#[0-9a-f]{6}$/i.test(v || '');
    function isHome(){ return !IS_ADMIN_PAGE && !!document.body && document.body.classList.contains('home-body'); }
    function isDark(){ return document.documentElement.getAttribute('data-theme') === 'dark'; }
    function opts(d){
      const dk = isDark();
      const c = dk ? d.homeKnitColorDark : d.homeKnitColor;
      const a = dk ? d.homeKnitAccentDark : d.homeKnitAccent;
      const small = window.innerWidth < 700;
      return {
        color: hex(c) ? c : (dk ? '#2a2733' : '#b4c7f8'),
        accentColor: hex(a) ? a : (dk ? '#6f6a80' : '#ffffff'),
        pattern: PATTERNS.indexOf(d.homeKnitPattern) >= 0 ? d.homeKnitPattern : 'snow',
        fps: small ? 24 : 30,
        maxPixels: small ? 0.9e6 : 1.4e6
      };
    }
    function style(){
      if(document.getElementById('homeKnitStyle')) return;
      const st = document.createElement('style');
      st.id = 'homeKnitStyle';
      st.textContent =
        '#homeKnitBg{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity .9s ease;}' +
        '#homeKnitBg.is-on{opacity:1;}' +
        'html.home-bg-knit .home-body::before,html.home-bg-knit .home-body::after{display:none !important;}';
      document.head.appendChild(st);
    }
    function hasWebGL2(){
      try{ return !!document.createElement('canvas').getContext('webgl2'); }catch(e){ return false; }
    }
    function setImage(){
      if(host) host.style.backgroundImage = 'url("' + (isDark() ? IMG_DARK : IMG_LIGHT) + '")';
    }
    function imageFallback(){
      if(imgMode || !last || last.homeBgMode !== 'knit' || !isHome()) return;
      style();
      if(!host){
        host = document.createElement('div');
        host.id = 'homeKnitBg';
        host.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(host, document.body.firstChild);
      }
      host.style.cssText = 'background-size:cover;background-position:center;background-repeat:no-repeat;';
      imgMode = true;
      setImage();
      const pre = new Image();
      pre.onload = function(){
        requestAnimationFrame(function(){
          if(!host) return;
          host.classList.add('is-on');
          setTimeout(function(){ if(host) document.documentElement.classList.add('home-bg-knit'); }, 1000);
        });
      };
      pre.src = isDark() ? IMG_DARK : IMG_LIGHT;   // rasm yuklanmasa eski fon qoladi
    }
    function load(cb){
      if(window.KnitBg){ cb(); return; }
      const sc = document.createElement('script');
      sc.src = KNIT_SRC; sc.async = true;
      sc.onload = cb;
      sc.onerror = function(){ loading = false; imageFallback(); };
      document.head.appendChild(sc);
    }
    function unmount(){
      if(ctl){ try{ ctl.destroy(); }catch(e){} ctl = null; }
      if(host){ host.remove(); host = null; }
      document.documentElement.classList.remove('home-bg-knit');
      imgMode = false;
    }
    function mount(){
      if(ctl || loading || imgMode) return;
      if(!hasWebGL2()){ imageFallback(); return; }
      loading = true;
      const go = function(){
        load(function(){
          loading = false;
          if(ctl || !window.KnitBg || !last || last.homeBgMode !== 'knit') return;   // rejim yuklanish paytida o'zgargan bo'lishi mumkin
          style();
          host = document.createElement('div');
          host.id = 'homeKnitBg';
          host.setAttribute('aria-hidden', 'true');
          document.body.insertBefore(host, document.body.firstChild);
          ctl = window.KnitBg.mount(host, Object.assign(opts(last), {
            intro: true,
            onReady: function(){
              requestAnimationFrame(function(){
                if(!host) return;
                host.classList.add('is-on');
                setTimeout(function(){ if(host) document.documentElement.classList.add('home-bg-knit'); }, 1000);   // eski fon sharchalari endi kerak emas
              });
            },
            onFail: function(){ unmount(); imageFallback(); }                                  // WebGL konteksti yo'qolsa eski fonga qaytadi
          }));
          if(!ctl){ host.remove(); host = null; imageFallback(); }            // WebGL2 yo'q: eski fon o'z joyida qoladi
        });
      };
      if('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
    }
    // Kunduzgi/tungi rejim almashganda mos ranglarni darrov qo'llash
    function watchTheme(){
      if(watching) return;
      watching = true;
      new MutationObserver(function(){ if(last) apply(last); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    function apply(data){
      if(data) last = data;
      if(!isHome()) return;
      watchTheme();
      if(!last || last.homeBgMode !== 'knit'){ unmount(); return; }
      if(ctl){ ctl.update(opts(last)); return; }
      if(imgMode){ setImage(); return; }
      mount();
    }
    return { apply: apply };
  })();
  // Admin paneldagi karta saqlagandan/surgandan keyin darrov ko'rsatish uchun
  window.applySnowSettings = function(data, opts){ snowFx.apply(data, !!(opts && opts.preview)); };

  function applySettings(data){
    if(!data) return;
    // Boshqa skriptlar (masalan talaba kabineti "O'qituvchi haqida") shu ma'lumotdan foydalanadi
    window.__siteSettings = data;
    try{ window.dispatchEvent(new CustomEvent('siteSettingsApplied', { detail: data })); }catch(e){}
    applyChatsHidden(data.chatsHidden === true);
    snowFx.apply(data, false);
    garlandFx.apply(data);
    homeBgFx.apply(data);
    const root = document.documentElement.style;

    // ---- Colors ----
    if(data.colorPrimary){
      root.setProperty('--amber', data.colorPrimary);
      root.setProperty('--amber-deep', shade(data.colorPrimary, -16));
    }
    if(data.colorAccent){
      root.setProperty('--teal', data.colorAccent);
      root.setProperty('--teal-deep', shade(data.colorAccent, -16));
    }
    if(data.colorBackground){
      root.setProperty('--paper', data.colorBackground);
    }
    if(data.colorDark){
      root.setProperty('--dark-bg', data.colorDark);
    }
    if(data.footerBgColor){
      root.setProperty('--footer-bg', data.footerBgColor);
    }
    if(data.footerTextColor){
      root.setProperty('--footer-text', data.footerTextColor);
    }
    if(data.buttonColor){
      root.setProperty('--btn-color', data.buttonColor);
      root.setProperty('--btn-color-deep', shade(data.buttonColor, -16));
    }

    // ---- Brand ----
    if(data.brandName){
      document.querySelectorAll('[data-site-brand-name]').forEach(el => {
        el.textContent = data.brandName;
      });
      document.title = document.title.replace(/Djami Lessons/g, data.brandName);
    }

    if(data.logoUrl){
      document.querySelectorAll('[data-site-logo]').forEach(el => {
        el.classList.add('brand-mark-custom');
        el.innerHTML = `<img src="${data.logoUrl.replace(/"/g, '&quot;')}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px;display:block;">`;
      });
    }

    setText('[data-site-teacher-name]', data.teacherName);

    // ---- Top nav (present on every page) ----
    setText('[data-site-nav-home]', data.navHomeLabel);
    setText('[data-site-blog-link-text]', data.blogLinkText);


    // ---- Footer (present on every page) ----
    setText('[data-site-footer-copyright]', data.footerCopyright);
    setText('[data-site-footer-tagline]', data.footerTagline);
    const tgHandle = v => v.replace(/^@|^https?:\/\/t\.me\//i, '');
    applyFooterContact('[data-site-footer-phone]', data.footerPhone, null, v => 'tel:+' + v.replace(/\D/g, ''));
    applyFooterContact('[data-site-footer-telegram]', data.footerTelegram, v => 't.me/' + tgHandle(v), v => 'https://t.me/' + tgHandle(v));

    // ---- Homepage-only fields (elements simply won't exist on other pages) ----

    applyMarquee(data.marqueeText, data.marqueeEnabled);

    // Hero
    setText('[data-site-hero-title]', data.heroTitle);
    setText('[data-site-hero-lead]', data.heroLead);
    setText('[data-site-register-btn]', data.registerBtnText);
    setText('[data-site-login-btn]', data.loginBtnText);
    setText('[data-site-login-hint]', data.heroLoginHint);
    setText('[data-site-hero-tg-text]', data.heroTgText);
    if(Array.isArray(data.certificateImages) && data.certificateImages.length > 0){
      renderCertificateCarousel(data.certificateImages);
    } else {
      renderHeroImage(data.heroImageUrl);
    }

    // Raqamlar qatori (4 ta)
    for(let i = 1; i <= 4; i++){
      setText('[data-site-stat-' + i + '-value]', data['stat' + i + 'Value']);
      setText('[data-site-stat-' + i + '-label]', data['stat' + i + 'Label']);
    }

    // Platforma imkoniyatlari
    setText('[data-site-tools-heading]', data.toolsHeading);
    setText('[data-site-tools-btn]', data.toolsBtnText);
    for(let i = 1; i <= 2; i++){
      setText('[data-site-tool-' + i + '-title]', data['tool' + i + 'Title']);
      setText('[data-site-tool-' + i + '-text]', data['tool' + i + 'Text']);
    }

    // Kabinetga kirish kartochkalari
    setText('[data-site-access-heading]', data.accessHeading);
    setText('[data-site-access-student-title]', data.accessStudentTitle);
    setText('[data-site-access-student-text]', data.accessStudentText);
    setText('[data-site-access-parent-title]', data.accessParentTitle);
    setText('[data-site-access-parent-text]', data.accessParentText);

    // Blog
    setText('[data-site-blog-heading]', data.blogHeading);

    // ── Talabalar fikri — dinamik slaydlar ──────────────────────────
    // data.testimonials — massiv: [{name, role, text, photo, initials}, ...]
    // Yoki eski format: testimonial1Name, testimonial1Role, ... ham qo'llab-quvvatlanadi
    (function buildTestimonials() {
      var track = document.getElementById('tslTrack');
      var dotsWrap = document.getElementById('tslDots');
      if (!track) return;

      // Massivni yig'amiz — yangi format (data.testimonials[]) yoki eski (testimonial1Name...)
      var list = [];
      if (Array.isArray(data.testimonials) && data.testimonials.length) {
        list = data.testimonials;
      } else {
        // Eski format bilan orqaga moslik
        for (var i = 1; i <= 20; i++) {
          var name = data['testimonial' + i + 'Name'];
          var role = data['testimonial' + i + 'Role'];
          var text = data['testimonial' + i + 'Text'];
          var photo = data['testimonial' + i + 'Photo'] || '';
          if (!name && !text) break;
          list.push({ name: name || '', role: role || '', text: text || '', photo: photo, initials: '' });
        }
      }
      if (!list.length) return;

      // Initialni avtomatik hosil qilish
      function getInitials(name) {
        if (!name) return '?';
        var parts = name.trim().split(/\s+/);
        if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
        return name[0].toUpperCase();
      }

      // HTML qurish
      track.innerHTML = '';
      if (dotsWrap) dotsWrap.innerHTML = '';

      list.forEach(function(t, i) {
        var initials = t.initials || getInitials(t.name);
        var role = t.role || '';
        var parts = role.split('\u2756').map(function(s){ return s.trim(); });
        var cert = parts[0] || '';
        var time = parts[1] || '';
        var photoHtml = t.photo
          ? ('<img class="tsl-photo" src="' + t.photo.replace(/"/g,'&quot;') + '" alt="' + (t.name||'').replace(/"/g,'&quot;') + '" loading="lazy" onerror="this.style.display=&quot;none&quot;;if(this.nextElementSibling)this.nextElementSibling.style.display=&quot;flex&quot;">')
          : '';
        var slide = document.createElement('div');
        slide.className = 'tsl-slide' + (i === 0 ? ' is-active' : '');
        slide.setAttribute('data-slide', String(i));
        slide.innerHTML =
          '<div class="tsl-card">' +
            '<div class="tsl-left">' +
              '<div class="tsl-logo-row"><span class="tsl-logo-dot"></span><span class="tsl-brand">Djami Lessons</span></div>' +
              '<p class="tsl-quote">' + (t.text || '') + '</p>' +
              '<div class="tsl-person">' +
                '<div class="tsl-avatar">' + initials + '</div>' +
                '<div class="tsl-person-info">' +
                  '<strong class="tsl-name">' + (t.name || '') + '</strong>' +
                  '<span class="tsl-role" style="display:none">' + role + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="tsl-badges">' +
                (cert ? '<span class="tsl-badge tsl-badge-cert"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>' + cert + '</span>' : '') +
                (time ? '<span class="tsl-badge tsl-badge-time">' + time + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="tsl-right">' +
              '<div class="tsl-photo-wrap">' +
                photoHtml +
                '<div class="tsl-photo-fallback" style="' + (t.photo ? 'display:none' : '') + '">' + initials + '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        track.appendChild(slide);

        // Dot
        if (dotsWrap) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'tsl-dot' + (i === 0 ? ' is-active' : '');
          dot.setAttribute('aria-label', (i+1) + '-fikr');
          dotsWrap.appendChild(dot);
        }
      });

      // Carousel ni qayta ishga tushirish
      if (window._tslInit) window._tslInit();
    })();
  }

  const SETTINGS_CACHE_KEY = 'efSiteSettingsCache';

  // ---- Welcome loading overlay (#siteLoadingOverlay, if present on the
  // page) — shown as a skeleton screen (no artificial minimum time) and hidden as soon as branding is ready. If a
  // cached copy of the settings exists that happens almost instantly; on
  // a visitor's very first-ever visit (no cache yet) it stays up until
  // the real Firestore fetch below finishes, with a safety-net timeout so
  // it never gets stuck if the network is slow or offline. ----
  const OVERLAY_SHOWN_AT = Date.now();
  const MIN_OVERLAY_MS = 0;
  let overlayHidden = false;
  function hideLoadingOverlay(){
    if(overlayHidden) return;
    overlayHidden = true;
    const overlay = document.getElementById('siteLoadingOverlay');
    if(!overlay) return;
    const wait = Math.max(0, MIN_OVERLAY_MS - (Date.now() - OVERLAY_SHOWN_AT));
    setTimeout(() => {
      overlay.classList.add('is-hidden');
      setTimeout(() => overlay.remove(), 400);
    }, wait);
  }

  // Applies whatever settings we saved from the last successful Firestore
  // fetch, instantly, with no network wait — this is what removes the
  // few seconds of "default" colors/text flashing before the real branding
  // shows up. Called once, right when the page is ready. Returns true if
  // a cached copy was found and applied.
  function applyCachedSettings(){
    try{
      const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
      if(cached){ applySettings(JSON.parse(cached)); return true; }
    } catch(e){ /* corrupt cache or storage unavailable — just skip it */ }
    return false;
  }

  function init(){
    // Wait for firebase-config.js to have set up the global `db`.
    if(typeof db === 'undefined'){ setTimeout(init, 50); return; }
    db.collection('settings').doc('site').get()
      .then(doc => {
        if(doc.exists){
          const data = doc.data();
          // ---- Maintenance mode check ----
          if(data.maintenanceMode && !IS_ADMIN_PAGE){
            showMaintenanceOverlay(data.maintenanceMessage);
            // Still hide the loading overlay; the maintenance overlay takes over
            hideLoadingOverlay();
            // Keep listening for maintenance mode to be turned off in real-time
            db.collection('settings').doc('site').onSnapshot(snap => {
              if(!snap.exists) return;
              const d = snap.data();
              if(d.maintenanceMode){
                showMaintenanceOverlay(d.maintenanceMessage);
              } else {
                hideMaintenanceOverlay();
                applySettings(d);
              }
            });
            return; // Do not apply normal settings while maintenance is on
          }
          hideMaintenanceOverlay(); // in case it was on before and now turned off
          applySettings(data);
          try{ localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(data)); } catch(e){ /* storage full/unavailable — not critical */ }
        }
        hideLoadingOverlay();
      })
      .catch(() => { hideLoadingOverlay(); /* settings doc not created yet, or offline — keep defaults */ });
  }

  // "Powered by Djami" credit badge — shown on every page that loads this script.
  function renderPoweredByBadge(){
    if(document.querySelector('.powered-by')) return; // ikki marta qo'shilib ketmasin
    const badge = document.createElement('div');
    badge.className = 'powered-by';
    badge.innerHTML = '<span>powered by <b>Djami</b></span>';
    document.body.appendChild(badge);
  }

  function boot(){
    const hadCache = applyCachedSettings();
    init();
    if(hadCache) hideLoadingOverlay();
    setTimeout(hideLoadingOverlay, 2000); // safety net — never leave the overlay stuck up
    renderPoweredByBadge();
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
