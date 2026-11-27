// Pinceau rond d'après l'illustration fournie : manche noir laqué à bout blanc, virole claire à deux bagues,
// touffe pointue chargée de bleu. Rendu « trait encré » : ombrage en aplats (toon) et contour noir.
import * as THREE from 'three';

const INK = '#111114';

function toonRamp() {
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

// Contour par « coque inversée » : la même forme, gonflée le long des normales, vue de dos, en noir.
function outlineMaterial(thickness) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uThick: { value: thickness }, uColor: { value: new THREE.Color(INK) } },
    vertexShader: /* glsl */ `
      uniform float uThick;
      void main(){ vec3 p = position + normalize(normal) * uThick; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main(){ gl_FragColor = vec4(uColor, 1.0); gl_FragColor = linearToOutputTexel(gl_FragColor); }`,
  });
}

// Profil de révolution [rayon, hauteur] → géométrie, avec une couleur par sommet selon la hauteur.
function lathe(profile, colorAt, segments = 40) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  const pos = geo.attributes.position;
  const y0 = profile[0][1]; const y1 = profile[profile.length - 1][1];
  const cols = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorAt(c, (pos.getY(i) - y0) / (y1 - y0));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createBrush(size, paintColor = '#0B3EA8') {
  const g = new THREE.Group();
  const ramp = toonRamp();
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  const outline = outlineMaterial(size * 0.018);
  const add = (geo) => {
    const m = new THREE.Mesh(geo, mat);
    const o = new THREE.Mesh(geo, outline);
    g.add(o, m);
    return m;
  };

  const Rt = size * 0.26; const Lt = size * 0.9; const Lf = size * 0.62; const Lh = size * 2.7;
  const paint = new THREE.Color(paintColor);
  const hair = new THREE.Color('#F6F2EA');
  const black = new THREE.Color('#141418');
  const white = new THREE.Color('#F4F2EE');
  const metal = new THREE.Color('#E9E7E2');

  // touffe : pointe effilée, ventre, puis resserrée dans la virole
  const tuftProfile = [[0, 0], [0.05, 0.03], [0.22, 0.14], [0.48, 0.34], [0.66, 0.55], [0.7, 0.72], [0.6, 0.88], [0.46, 1]]
    .map(([r, y]) => [r * Rt, y * Lt]);
  const tuftGeo = lathe(tuftProfile, (c, t) => c.copy(paint).lerp(hair, THREE.MathUtils.smoothstep(t, 0.42, 0.66)), 36);
  // pression et traîne : la touffe s'écrase sur la largeur et sa pointe se courbe vers l'arrière
  const tp = tuftGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const t = 1 - tp.getY(i) / Lt;
    tp.setX(i, tp.getX(i) * 1.55);
    tp.setZ(i, tp.getZ(i) * 0.72 - t * t * Lt * 0.32);
  }
  tuftGeo.computeVertexNormals();
  add(tuftGeo);

  // virole : légèrement évasée, deux bagues côté manche
  const f0 = Lt * 0.96;
  const ferruleProfile = [
    [0.44, 0], [0.47, 0.5], [0.52, 0.8], [0.6, 0.82], [0.62, 0.86], [0.55, 0.88], [0.6, 0.9], [0.62, 0.94], [0.55, 1],
  ].map(([r, y]) => [r * Rt, f0 + y * Lf]);
  add(lathe(ferruleProfile, (c) => c.copy(metal)));

  // manche : renflé puis effilé, bout blanc comme sur l'illustration
  const h0 = f0 + Lf * 0.98;
  const handleProfile = [
    [0.55, 0], [0.64, 0.08], [0.72, 0.22], [0.7, 0.38], [0.56, 0.6], [0.4, 0.8], [0.3, 0.9], [0.24, 0.97], [0.12, 0.995], [0, 1],
  ].map(([r, y]) => [r * Rt, h0 + y * Lh]);
  add(lathe(handleProfile, (c, t) => c.copy(t > 0.86 ? white : black), 40));

  g.traverse((o) => { if (o.isMesh) o.renderOrder = 3; });
  return g;
}

// Oriente le pinceau : le manche suit `dir`, la largeur de la touffe reste verticale (axe Y du monde).
export function orientBrush(brush, dir) {
  const yAxis = dir.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const xAxis = up.sub(yAxis.clone().multiplyScalar(up.dot(yAxis))).normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  brush.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
}
