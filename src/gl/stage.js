// Scène WebGL unique : ouverture (toile + pinceau + tache + logo), plongée dans le bleu, atelier des œuvres.
import * as THREE from 'three';
import { StainPainter } from './paint.js';
import { createBrush, orientBrush } from './brush.js';
import { BASIC_VERT, SCREEN_VERT, TOILE_FRAG, PAINT_FRAG, SHADOW_FRAG, VEIL_FRAG, SPOT_FRAG, ART_FRAG } from './shaders.js';

const PAINT = '#0A3596';
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class Stage {
  constructor(canvas, { logo, isMobile, reduced }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.6 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor('#0A0F2C');
    this.isMobile = isMobile;
    this.reduced = reduced;
    this.mode = 'intro';
    this.dive = 0;
    this.art = { index: -1, p: 0 };
    this.arts = [];
    this.needsRender = true;

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    this.buildIntro(logo);
    this.buildAtelier();
    this.resize();
  }

  // ---------- 1 · Ouverture ----------
  buildIntro(logo) {
    const s = new THREE.Scene();
    s.background = new THREE.Color('#E9E0CF');
    this.intro = s;

    this.toile = new THREE.Group();
    this.toile.rotation.x = -0.1;
    s.add(this.toile);

    this.toileMat = new THREE.ShaderMaterial({
      vertexShader: BASIC_VERT, fragmentShader: TOILE_FRAG,
      uniforms: { uColor: { value: new THREE.Color('#EEE6D8') }, uSize: { value: new THREE.Vector2(30, 20) } },
    });
    const toileMesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), this.toileMat);
    this.toile.add(toileMesh);

    this.painter = new StainPainter({ color: PAINT, logo });
    this.paintTex = new THREE.CanvasTexture(this.painter.out);
    this.paintTex.colorSpace = THREE.SRGBColorSpace;
    this.paintTex.anisotropy = 4;
    this.paintMat = new THREE.ShaderMaterial({
      vertexShader: BASIC_VERT, fragmentShader: PAINT_FRAG, transparent: true, depthWrite: false,
      uniforms: { uTex: { value: this.paintTex }, uTexel: { value: new THREE.Vector2(1 / 2048, 1 / 1024) } },
    });
    this.PW = 8; this.PH = 4;
    this.paintMesh = new THREE.Mesh(new THREE.PlaneGeometry(this.PW, this.PH), this.paintMat);
    this.paintMesh.position.z = 0.004;
    this.toile.add(this.paintMesh);

    this.shadowMat = new THREE.ShaderMaterial({
      vertexShader: BASIC_VERT, fragmentShader: SHADOW_FRAG, transparent: true, depthWrite: false,
      uniforms: { uOpacity: { value: 0 } },
    });
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.shadowMat);
    this.shadow.position.z = 0.006;
    this.toile.add(this.shadow);

    this.brush = createBrush(this.PH * 0.56, PAINT);
    orientBrush(this.brush, new THREE.Vector3(0.62, 0.38, 0.69));
    this.toile.add(this.brush);

    s.add(new THREE.HemisphereLight('#fff7ea', '#3a3550', 1.4));
    const key = new THREE.DirectionalLight('#ffffff', 2.4);
    key.position.set(-3, 4, 5);
    s.add(key);

    this.veilMat = new THREE.ShaderMaterial({
      vertexShader: SCREEN_VERT, fragmentShader: VEIL_FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uColor: { value: new THREE.Color('#0B3EA8') }, uOpacity: { value: 0 } },
    });
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.veilMat);
    veil.frustumCulled = false; veil.renderOrder = 10;
    s.add(veil);

    this.introT = 0; // temps de l'animation d'ouverture (s)
    this.introDone = false;
  }

  // position (repère de la toile) d'un point du canvas de peinture
  canvasToLocal(px, py) {
    return new THREE.Vector3((px / this.painter.W - 0.5) * this.PW, (0.5 - py / this.painter.H) * this.PH, 0);
  }

  // Avance l'animation d'ouverture. Durée totale ≈ 4,2 s.
  updateIntro(dt) {
    if (this.introDone) return;
    this.introT += dt;
    const t = this.introT;
    const enter = smooth(0, 0.7, t);
    const stroke = easeInOut(clamp01((t - 0.65) / 2.3));
    const exit = smooth(2.95, 3.6, t);
    const drips = clamp01((t - 2.7) / 1.4);
    const knock = easeOut(clamp01((t - 3.05) / 1.0));

    this.painter.setStroke(stroke);
    this.painter.setDrips(drips);
    this.painter.setKnock(knock);
    if (this.painter.compose()) this.paintTex.needsUpdate = true;

    const h = this.painter.head(Math.max(stroke, 0.0001));
    const tip = this.canvasToLocal(h.x, h.y);
    const lift = (1 - enter) * 1.6 + exit * 1.4;
    this.brush.position.set(tip.x - (1 - enter) * 2.2 + exit * 2.6, tip.y + (1 - enter) * 1.2 + exit * 1.5, 0.01 + lift);
    this.brush.visible = exit < 1;
    this.shadow.position.set(this.brush.position.x + 0.35 + lift * 0.4, this.brush.position.y - 0.25 - lift * 0.3, 0.006);
    this.shadow.scale.set(this.PH * 0.3 + lift * 0.4, this.PH * 0.62 + lift * 0.4, 1);
    this.shadowMat.uniforms.uOpacity.value = (1 - exit) * enter * 0.35 / (1 + lift);

    if (t > 4.3) { this.introDone = true; this.onIntroDone?.(); }
    this.needsRender = true;
  }

  finishIntro() {
    this.painter.finishNow();
    this.paintTex.needsUpdate = true;
    this.brush.visible = false;
    this.shadowMat.uniforms.uOpacity.value = 0;
    if (!this.introDone) { this.introDone = true; this.onIntroDone?.(); }
    this.needsRender = true;
  }

  setDive(p) {
    if (Math.abs(p - this.dive) < 1e-4) return;
    this.dive = p; this.needsRender = true;
  }

  placeIntroCamera() {
    const aspect = this.w / this.h;
    // distance pour que la tache (8 × 4) occupe ~86 % de la largeur ou ~62 % de la hauteur
    const vFov = THREE.MathUtils.degToRad(35);
    const distH = (this.PH / 0.62) / (2 * Math.tan(vFov / 2));
    const distW = (this.PW / (aspect < 0.8 ? 1.04 : 0.9)) / (2 * Math.tan(vFov / 2) * aspect);
    const d0 = Math.max(distH, distW);
    // plongée : vers une zone bleue sous le logo, à gauche
    const hs = this.painter.head(0.14);
    // sous le logo, dans la partie basse de la tache : la plongée ne traverse pas les lettres
    const target = this.canvasToLocal(hs.x, hs.y + this.painter.H * 0.17);
    const k = easeInOut(clamp01(this.dive / 0.82));
    const tx = target.x * k; const ty = target.y * k + 0.12 * (1 - k);
    this.toile.rotation.x = -0.1 * (1 - k);
    this.camera.fov = 35 - 12 * k;
    this.camera.position.set(tx, ty, d0 * (1 - k) + 0.06 * k);
    this.camera.lookAt(tx, ty, 0);
    this.camera.updateProjectionMatrix();
    this.veilMat.uniforms.uOpacity.value = smooth(0.42, 0.78, this.dive);
  }

  // ---------- 3 · Atelier ----------
  buildAtelier() {
    const s = new THREE.Scene();
    this.atelier = s;
    this.spotMat = new THREE.ShaderMaterial({
      vertexShader: SCREEN_VERT, fragmentShader: SPOT_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color('#0A0F2C') }, uCenter: { value: new THREE.Vector2(0.5, 0.56) },
        uAspect: { value: new THREE.Vector2(1, 1) }, uPower: { value: 0 }, uShift: { value: 0 },
      },
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.spotMat);
    bg.frustumCulled = false; bg.renderOrder = -1;
    s.add(bg);

    this.artMat = new THREE.ShaderMaterial({
      vertexShader: BASIC_VERT, fragmentShader: ART_FRAG, transparent: true,
      uniforms: {
        uTex: { value: null }, uTexel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) }, uAspectN: { value: new THREE.Vector2(1, 1) },
        uP1: { value: 0 }, uP2: { value: 0 }, uP3: { value: 0 }, uAlpha: { value: 0 }, uSeed: { value: 1 },
        uToile: { value: new THREE.Color('#EEE6D8') }, uWash: { value: new THREE.Color('#2F55C4') },
        uMouse: { value: new THREE.Vector2(-1, -1) }, uLens: { value: 0 },
      },
    });
    this.artMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.artMat);
    s.add(this.artMesh);
    this.raycaster = new THREE.Raycaster();
    this.pointer = null; // coordonnées normalisées de la souris, ou null
    this.lens = 0; this.lensTarget = 0;
  }

  setPointer(x, y) {
    this.pointer = x === null ? null : new THREE.Vector2(x, y);
    if (this.mode === 'atelier') this.needsRender = true;
  }

  // la loupe « esquisse » suit la souris quand l'œuvre est entièrement peinte
  updateLens() {
    const { index, p } = this.art;
    const painted = index >= 0 && p > 0.62 && p < 0.9;
    let target = 0;
    if (painted && this.pointer && !this.reduced) {
      this.artMesh.updateMatrixWorld();
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = this.raycaster.intersectObject(this.artMesh)[0];
      if (hit?.uv) { this.artMat.uniforms.uMouse.value.lerp(hit.uv, this.lens < 0.02 ? 1 : 0.35); target = 1; }
    }
    this.lens += (target - this.lens) * 0.14;
    if (Math.abs(target - this.lens) < 0.002) this.lens = target;
    this.artMat.uniforms.uLens.value = this.lens;
    return Math.abs(target - this.lens) > 0;
  }

  setArtTextures(list) { this.arts = list; }

  setArt(index, p) {
    if (index === this.art.index && Math.abs(p - this.art.p) < 1e-4) return;
    this.art = { index, p }; this.needsRender = true;
  }

  updateAtelier() {
    const cam = this.camera;
    cam.fov = 35; cam.position.set(0, 0, 5); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    const { index, p } = this.art;
    const a = this.arts[index];
    const visH = 2 * 5 * Math.tan(THREE.MathUtils.degToRad(17.5));
    const visW = visH * (this.w / this.h);
    this.spotMat.uniforms.uAspect.value.set(this.w / this.h, 1);
    this.spotMat.uniforms.uShift.value = Math.max(0, index) + p;
    if (!a) { this.artMat.uniforms.uAlpha.value = 0; this.spotMat.uniforms.uPower.value = 0.25; return; }

    const appear = smooth(0.0, 0.08, p); const leave = smooth(0.9, 1.0, p);
    const d = clamp01((p - 0.06) / 0.66); // avancement de la peinture
    if (this.reduced) { this.artMat.uniforms.uP1.value = 1; this.artMat.uniforms.uP2.value = 1; this.artMat.uniforms.uP3.value = 1; }
    else {
      this.artMat.uniforms.uP1.value = clamp01(d / 0.34);
      this.artMat.uniforms.uP2.value = clamp01((d - 0.28) / 0.34);
      this.artMat.uniforms.uP3.value = clamp01((d - 0.55) / 0.36);
    }
    this.artMat.uniforms.uAlpha.value = appear * (1 - leave);
    this.artMat.uniforms.uTex.value = a.tex;
    this.artMat.uniforms.uTexel.value.set(1 / a.w, 1 / a.h);
    this.artMat.uniforms.uSeed.value = index * 3.7 + 1.3;
    const ar = a.w / a.h;
    this.artMat.uniforms.uAspectN.value.set(ar, 1);

    const maxW = visW * (this.isMobile ? 0.88 : 0.5);
    const maxH = visH * (this.isMobile ? 0.5 : 0.66);
    let pw = maxW; let ph = pw / ar;
    if (ph > maxH) { ph = maxH; pw = ph * ar; }
    const macro = this.reduced ? 0 : easeInOut(smooth(0.74, 0.9, p));
    const zoom = 1 + macro * 0.16;
    this.artMesh.scale.set(pw * zoom, ph * zoom, 1);
    const yBase = visH * (this.isMobile ? 0.1 : 0.06);
    const xBase = this.isMobile ? 0 : visW * 0.07;
    this.artMesh.position.set(xBase - macro * pw * 0.05, yBase + macro * ph * 0.04 + leave * 0.4, (1 - appear) * -0.8);
    this.artMesh.rotation.y = this.reduced ? 0 : (0.5 - p) * 0.14 * (1 - macro);
    this.spotMat.uniforms.uCenter.value.set(0.5 + xBase / visW, 0.5 + yBase / visH);
    this.spotMat.uniforms.uPower.value = 0.25 + 0.75 * appear * (1 - leave);
  }

  setMode(m) { if (m !== this.mode) { this.mode = m; this.needsRender = true; } }

  resize() {
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.needsRender = true;
  }

  tick(dt) {
    if (this.mode === 'intro') {
      // scène légère : on la redessine à chaque image tant qu'elle est visible (évite une image périmée)
      this.updateIntro(dt);
      this.placeIntroCamera();
      this.renderer.render(this.intro, this.camera);
    } else if (this.mode === 'atelier') {
      if (!this.needsRender) return;
      this.updateAtelier();
      const moving = this.updateLens();
      this.renderer.render(this.atelier, this.camera);
      this.needsRender = moving;
      return;
    }
    this.needsRender = false;
  }
}
