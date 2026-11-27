// Pinceau plat (spalter) modélisé en géométries Three.js : poils chargés de bleu, virole métal, manche bois.
import * as THREE from 'three';

export function createBrush(size, paintColor = '#0B3EA8') {
  // repère local : longueur le long de +Y (pointe en 0), largeur le long de X, épaisseur le long de Z
  const g = new THREE.Group();
  const W = size;            // largeur des poils
  const T = size * 0.13;     // épaisseur
  const L = size * 0.62;     // longueur des poils

  // poils : boîte effilée vers la pointe, couleur en dégradé (bleu chargé → poil naturel)
  const bristleGeo = new THREE.BoxGeometry(W, L, T, 24, 12, 2);
  bristleGeo.translate(0, L / 2, 0);
  const pos = bristleGeo.attributes.position;
  const colors = [];
  const blue = new THREE.Color(paintColor);
  const hair = new THREE.Color('#D8C4A0');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / L;
    const z = pos.getZ(i);
    const x = pos.getX(i);
    const taper = 0.35 + 0.65 * Math.min(1, y * 1.6);
    pos.setZ(i, z * taper);
    // pointe légèrement irrégulière, comme de vrais poils
    if (y < 0.02) pos.setY(i, pos.getY(i) + Math.sin(x * 40.0 / size) * size * 0.012);
    c.copy(blue).lerp(hair, THREE.MathUtils.smoothstep(y, 0.38, 0.62));
    colors.push(c.r, c.g, c.b);
  }
  bristleGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  bristleGeo.computeVertexNormals();
  const bristles = new THREE.Mesh(bristleGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }));
  g.add(bristles);

  // virole
  const ferruleGeo = new THREE.BoxGeometry(W * 1.04, size * 0.3, T * 1.35, 1, 1, 1);
  ferruleGeo.translate(0, L + size * 0.15, 0);
  const ferrule = new THREE.Mesh(ferruleGeo, new THREE.MeshStandardMaterial({ color: '#B8BCC4', roughness: 0.28, metalness: 0.9 }));
  g.add(ferrule);
  // sertissage
  for (const k of [0.06, 0.24]) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(W * 1.06, size * 0.018, T * 1.45), ferrule.material);
    ring.position.y = L + size * k;
    g.add(ring);
  }

  // manche : large à la virole puis long et fin, bois laqué
  const handleShape = new THREE.Shape();
  const hw = W * 0.5;
  const nw = W * 0.09;
  const HL = size * 1.9;
  handleShape.moveTo(-hw, 0);
  handleShape.lineTo(hw, 0);
  handleShape.bezierCurveTo(hw, size * 0.18, nw * 1.4, size * 0.28, nw, size * 0.5);
  handleShape.lineTo(nw * 0.8, HL - nw);
  handleShape.quadraticCurveTo(0, HL + nw * 0.6, -nw * 0.8, HL - nw);
  handleShape.lineTo(-nw, size * 0.5);
  handleShape.bezierCurveTo(-nw * 1.4, size * 0.28, -hw, size * 0.18, -hw, 0);
  const handleGeo = new THREE.ExtrudeGeometry(handleShape, { depth: T * 0.7, bevelEnabled: true, bevelThickness: T * 0.22, bevelSize: T * 0.2, bevelSegments: 4, curveSegments: 20 });
  handleGeo.translate(0, L + size * 0.29, -T * 0.35);
  const handle = new THREE.Mesh(handleGeo, new THREE.MeshStandardMaterial({ color: '#8E4F22', roughness: 0.32, metalness: 0.05 }));
  g.add(handle);

  g.traverse((o) => { if (o.isMesh) o.renderOrder = 3; });
  return g;
}

// Oriente le pinceau : le manche suit la direction `dir`, la largeur reste verticale (axe Y du monde).
export function orientBrush(brush, dir) {
  const yAxis = dir.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const xAxis = up.sub(yAxis.clone().multiplyScalar(up.dot(yAxis))).normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  brush.quaternion.setFromRotationMatrix(m);
}
