// Shaders GLSL : toile, tache de peinture en relief, fond « spot de galerie », œuvre qui se peint.

export const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
`;

export const BASIC_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export const SCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Toile de lin écrue, éclairée en lumière rasante depuis le haut à gauche.
export const TOILE_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec2 uSize;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vUv * uSize * 55.0;
  float weave = 0.5 + 0.25 * sin(p.x * 3.1416) + 0.25 * sin(p.y * 3.1416);
  float fib = fbm(vec2(vUv.x * uSize.x * 6.0, vUv.y * uSize.y * 90.0));
  float grain = hash(floor(p * 2.0));
  float light = 1.06 - 0.22 * distance(vUv, vec2(0.28, 0.82));
  vec3 c = uColor * (0.9 + 0.07 * weave + 0.05 * fib + 0.025 * grain) * light;
  gl_FragColor = vec4(c, 1.0);
  gl_FragColor = linearToOutputTexel(gl_FragColor);
}
`;

// Peinture fraîche : couleur de la texture, relief calculé depuis l'épaisseur (alpha), reflet humide.
export const PAINT_FRAG = /* glsl */ `
uniform sampler2D uTex; uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  vec4 t = texture2D(uTex, vUv);
  if (t.a < 0.01) discard;
  float ax = texture2D(uTex, vUv + vec2(uTexel.x * 2.0, 0.0)).a - texture2D(uTex, vUv - vec2(uTexel.x * 2.0, 0.0)).a;
  float ay = texture2D(uTex, vUv + vec2(0.0, uTexel.y * 2.0)).a - texture2D(uTex, vUv - vec2(0.0, uTexel.y * 2.0)).a;
  float lx = dot(t.rgb, vec3(0.333)) ;
  float bx = texture2D(uTex, vUv + vec2(uTexel.x * 3.0, 0.0)).r - t.r;
  vec3 n = normalize(vec3(-ax * 2.2 - bx * 1.4, -ay * 2.2, 1.0));
  vec3 L = normalize(vec3(-0.55, 0.65, 0.55));
  float diff = 0.7 + 0.28 * dot(n, L);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), 40.0) * 0.28;
  gl_FragColor = vec4(t.rgb * diff + spec, t.a);
  gl_FragColor = linearToOutputTexel(gl_FragColor);
}
`;

// Ombre douce projetée par le pinceau.
export const SHADOW_FRAG = /* glsl */ `
uniform float uOpacity; varying vec2 vUv;
void main(){ float d = length((vUv - 0.5) * vec2(1.0, 1.0)); float a = smoothstep(0.5, 0.0, d) * uOpacity; gl_FragColor = vec4(0.05, 0.04, 0.08, a);
  gl_FragColor = linearToOutputTexel(gl_FragColor); }
`;

// Voile de couleur plein écran (fin de la plongée dans le bleu).
export const VEIL_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
${NOISE}
void main(){ float n = fbm(vUv * 6.0); float a = smoothstep(0.0, 1.0, uOpacity * 1.25 - n * 0.35); gl_FragColor = vec4(uColor * (0.95 + 0.1 * n), a);
  gl_FragColor = linearToOutputTexel(gl_FragColor); }
`;

// Fond de l'atelier : aquarelle indigo (pigment qui s'étale et s'accumule en auréoles) + flaque de lumière.
export const SPOT_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec2 uCenter; uniform vec2 uAspect; uniform float uPower; uniform float uShift;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 uv = vUv * uAspect;
  vec2 q = vec2(fbm(uv * 1.5 + uShift * 0.35), fbm(uv * 1.5 + vec2(5.2, 1.3) - uShift * 0.25));
  float w = fbm(uv * 2.1 + q * 2.6 + uShift * 0.15);
  float ring = smoothstep(0.47, 0.5, w) - smoothstep(0.5, 0.57, w);
  vec3 deep = vec3(0.004, 0.006, 0.025);
  vec3 ultra = vec3(0.012, 0.03, 0.2);
  vec3 c = mix(deep, uColor, smoothstep(0.25, 0.65, w));
  c = mix(c, ultra, smoothstep(0.56, 0.86, w) * 0.75);
  c += ring * vec3(0.02, 0.03, 0.09);
  vec2 d = (vUv - uCenter) * uAspect;
  float spot = exp(-dot(d, d) * 2.6) * uPower;
  c += vec3(0.05, 0.06, 0.14) * spot;
  c += (hash(floor(vUv * 900.0)) - 0.5) * 0.012;
  gl_FragColor = vec4(c, 1.0);
  gl_FragColor = linearToOutputTexel(gl_FragColor);
}
`;

// L'œuvre qui se peint : esquisse (fusain) → lavis bleu → couleur, chaque étape posée par coups de pinceau.
export const ART_FRAG = /* glsl */ `
uniform sampler2D uTex; uniform vec2 uTexel; uniform vec2 uAspectN;
uniform float uP1; uniform float uP2; uniform float uP3; uniform float uAlpha; uniform float uSeed;
uniform vec3 uToile; uniform vec3 uWash; uniform vec2 uMouse; uniform float uLens;
varying vec2 vUv;
${NOISE}
float lumAt(vec2 o){ return dot(texture2D(uTex, vUv + o * uTexel).rgb, vec3(0.299, 0.587, 0.114)); }

float strokes(vec2 uv, float t, float bands, float seed){
  if (t <= 0.0) return 0.0;
  if (t >= 1.0) return 1.0;
  float y = uv.y * bands + (fbm(vec2(uv.x * 2.5 + seed, seed)) - 0.5) * 0.9;
  float i = floor(y); float fy = fract(y);
  float x = mix(uv.x, 1.0 - uv.x, mod(i, 2.0));
  float start = ((bands - 1.0 - i) / bands) * 0.55 + hash(vec2(i, seed)) * 0.06;
  float local = clamp((t - start) / 0.45, 0.0, 1.0);
  float hairs = noise(vec2(uv.x * 7.0, uv.y * bands * 26.0 + seed));
  float edge = x + (hairs - 0.5) * 0.14;
  float m = smoothstep(edge - 0.035, edge + 0.005, local * 1.12);
  float side = smoothstep(0.0, 0.14, fy) * smoothstep(1.0, 0.86, fy);
  m *= 1.0 - (1.0 - side) * step(hairs, 0.5) * 0.85;
  return m;
}

void main(){
  vec3 art = texture2D(uTex, vUv).rgb;
  float lum = dot(art, vec3(0.299, 0.587, 0.114));
  float gx = lumAt(vec2(1.0, 0.0)) - lumAt(vec2(-1.0, 0.0));
  float gy = lumAt(vec2(0.0, 1.0)) - lumAt(vec2(0.0, -1.0));
  float edge = clamp(length(vec2(gx, gy)) * 3.0, 0.0, 1.0);
  float ink = 1.0 - smoothstep(0.12, 0.3, lum);
  float charcoal = clamp(max(ink * 0.95, edge * 0.85), 0.0, 1.0);

  vec2 wv = vUv * uAspectN * 160.0;
  float weave = 0.5 + 0.25 * sin(wv.x * 3.1416) + 0.25 * sin(wv.y * 3.1416);
  vec3 toile = uToile * (0.92 + 0.06 * weave + 0.04 * fbm(vUv * 40.0));

  // 1. esquisse au fusain : les traits apparaissent comme dessinés, du haut-gauche vers le bas-droite
  float n1 = fbm(vUv * 3.2 + uSeed) * 0.45 + (vUv.x * 0.6 + (1.0 - vUv.y) * 0.4) * 0.55;
  float m1 = smoothstep(n1 - 0.04, n1 + 0.04, uP1 * 1.08);
  float grain = 0.72 + 0.28 * noise(vUv * vec2(520.0, 140.0) + uSeed);
  vec3 charcoalCol = vec3(0.085, 0.085, 0.1) * grain;
  vec3 c = mix(toile, charcoalCol, charcoal * m1 * 0.94);

  // 2. lavis bleu, dilué, avec les bords qui s'accumulent
  float m2 = strokes(vUv, uP2, 6.0, uSeed + 3.1);
  float wash = 0.62 + 0.28 * fbm(vUv * 9.0 + uSeed);
  vec3 washed = mix(uWash, charcoalCol, charcoal * 0.85);
  c = mix(c, washed, m2 * wash);

  // 3. la couleur réelle, posée en touches plus serrées
  float m3 = strokes(vUv, uP3, 10.0, uSeed + 7.7);
  c = mix(c, art, m3);

  // sous la souris, la peinture s'efface et laisse voir l'esquisse
  if (uLens > 0.001) {
    vec2 dm = (vUv - uMouse) * vec2(uAspectN.x, 1.0);
    float rr = length(dm) + (fbm(vUv * 16.0 + uSeed) - 0.5) * 0.06;
    float lens = smoothstep(0.2, 0.11, rr) * uLens;
    vec3 sketch = mix(toile, charcoalCol, charcoal * 0.94);
    c = mix(c, sketch, lens);
  }

  gl_FragColor = vec4(c, uAlpha);
  gl_FragColor = linearToOutputTexel(gl_FragColor);
}
`;
