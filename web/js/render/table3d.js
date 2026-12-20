// The 3D table renderer (three.js): a felt card table with a polished wooden
// rail under a warm lamp, thin rounded cards with real thickness, soft
// shadows, arcing moves, 3D flips and lifted drags. Same interface as
// table2d.js (see docs/INTERFACES.md, "Renderer").
//
// World space: one world unit = one table unit. Table x -> world X,
// table y -> world Z, world Y is up. The table surface is the plane Y = 0.

import * as THREE from '../../vendor/three.module.min.js';
import { faceCanvas, backCanvas, feltCanvas } from './cardart.js';
import { CARD_W, CARD_H, GLOW_COLORS, createAnimator, rrect, prefersReducedMotion, drawSlot, slotsKey } from './tablecommon.js';

const PAD = 0.3;          // felt margin around the vm extent
const RAIL = 0.42;        // rail width
const RAIL_H = 0.16;      // rail height above the felt
const T = 0.0045;         // card thickness
const STEP = 0.0052;      // height per card in a stack
const RADIUS = 0.075;     // card corner radius (units)
const TILT_LAND = 38 * Math.PI / 180; // camera angle from vertical
const TILT_PORTRAIT = 24 * Math.PI / 180;
const DRAG_LIFT = 0.55;

// one thin rounded card: groups 0 = face (top), 1 = back (bottom), 2 = edge
function cardGeometry() {
  const hw = CARD_W / 2, hh = CARD_H / 2, r = RADIUS;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  let pts = s.getPoints(5);
  // drop duplicates (consecutive and the closing point)
  pts = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 1e-6);
  if (pts[0].distanceTo(pts[pts.length - 1]) < 1e-6) pts.pop();
  const tris = THREE.ShapeUtils.triangulateShape(pts, []);
  const pos = [], nor = [], uv = [], idx = [];
  const n = pts.length;
  // shape (px, py) -> local (px, y, -py)
  const addCap = (y, ny, flipU) => {
    const base = pos.length / 3;
    for (const p of pts) {
      pos.push(p.x, y, -p.y);
      nor.push(0, ny, 0);
      const u = (p.x + hw) / CARD_W;
      uv.push(flipU ? 1 - u : u, (p.y + hh) / CARD_H);
    }
    const start = idx.length;
    for (const t of tris) {
      // winding: counter-clockwise seen from the side the normal points to
      const a = pts[t[0]], b = pts[t[1]], c = pts[t[2]];
      // in local XZ (z = -py) the cross product's y component:
      const cy = -((b.x - a.x) * (-(c.y - a.y)) - (-(b.y - a.y)) * (c.x - a.x));
      if ((cy > 0) === (ny > 0)) idx.push(base + t[0], base + t[1], base + t[2]);
      else idx.push(base + t[0], base + t[2], base + t[1]);
    }
    return [start, idx.length - start];
  };
  const g0 = addCap(T / 2, 1, false);
  const g1 = addCap(-T / 2, -1, true);
  const sideStart = idx.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const base = pos.length / 3;
    pos.push(a.x, T / 2, -a.y, b.x, T / 2, -b.y, a.x, -T / 2, -a.y, b.x, -T / 2, -b.y);
    let nx = -(b.y - a.y), nz = -(b.x - a.x); // perpendicular in local XZ
    const mx = (a.x + b.x) / 2, mz = -(a.y + b.y) / 2;
    if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    const l = Math.hypot(nx, nz) || 1;
    for (let k = 0; k < 4; k++) { nor.push(nx / l, 0, nz / l); uv.push(0, 0); }
    // pick the winding that faces outwards
    const e1x = b.x - a.x, e1z = -(b.y - a.y); // top a->b
    const e2y = -T; // top a -> bottom a (dx=0,dz=0)
    // cross(e1, e2) for e1=(e1x,0,e1z), e2=(0,e2y,0) = (-e1z*e2y, 0, e1x*e2y)
    const cx = -e1z * e2y, cz = e1x * e2y;
    if (cx * nx + cz * nz > 0) idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    else idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.addGroup(g0[0], g0[1], 0);
  geo.addGroup(g1[0], g1[1], 1);
  geo.addGroup(sideStart, idx.length - sideStart, 2);
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}

function roundedRectShape(x0, y0, x1, y1, r, path) {
  const s = path || new THREE.Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

function woodCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6e3d1e'); gr.addColorStop(0.5, '#5a3016'); gr.addColorStop(1, '#6a3a1c');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const y = rnd() * 256, a = 0.05 + rnd() * 0.12, w = 0.6 + rnd() * 2.2;
    g.strokeStyle = rnd() < 0.7 ? `rgba(30,12,4,${a})` : `rgba(160,100,60,${a})`;
    g.lineWidth = w;
    g.beginPath();
    const f = 0.004 + rnd() * 0.01, ph = rnd() * 6, amp = 2 + rnd() * 8;
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph) * amp * 0.3);
    g.stroke();
  }
  return c;
}

function glowCanvas() {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 208;
  const g = c.getContext('2d');
  g.shadowColor = '#fff';
  g.shadowBlur = 18;
  g.shadowOffsetX = 1000;
  g.fillStyle = '#fff';
  rrect(g, 30 - 1000, 30, 100, 148, 9);
  g.fill();
  g.shadowBlur = 8;
  g.fill();
  return c;
}

function sparkCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.2, 'rgba(255,255,255,0.7)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? 3 : 31, a = i * Math.PI / 4; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  g.closePath(); g.fill();
  return c;
}

export function createTable3D(canvas, opts = {}) {
  const o = { deck: 'classic', back: 'royal', felt: 'green', accent: '#d4a64a', reducedMotion: false, maxDpr: 2, quality: 'high', ...opts };
  const anim = createAnimator(() => o);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = o.quality !== 'low';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  let vm = { width: 10, height: 7, slots: [], cards: [] };
  let W = 1, H = 1, dpr = 1;
  let destroyed = false;
  let needRender = true;
  const disposables = new Set();
  const track = (x) => { disposables.add(x); return x; };

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(0xfffaf2, 0x3a2a1e, 0.75);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff2e2, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(o.quality === 'high' ? 4096 : 2048, o.quality === 'high' ? 4096 : 2048);
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.004;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xc6d8ff, 0.45);
  scene.add(fill, fill.target);
  const lamp = new THREE.SpotLight(0xffd59a, 40, 0, 0.75, 0.85, 1.4);
  scene.add(lamp, lamp.target);
  const rim = new THREE.DirectionalLight(new THREE.Color(o.accent), 0.35);
  scene.add(rim, rim.target);

  // ---------------------------------------------------------------- table
  const tableGroup = new THREE.Group();
  scene.add(tableGroup);
  const woodTex = track(new THREE.CanvasTexture(woodCanvas()));
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(0.22, 0.9);
  woodTex.anisotropy = maxAniso;
  const railMat = track(new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: 0.38, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.22 }));
  const bodyMat = track(new THREE.MeshStandardMaterial({ color: 0x2c160a, roughness: 0.7 }));
  const inlayMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color(o.accent), roughness: 0.3, metalness: 0.8 }));
  let feltTex = null;
  const feltMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0 }));
  const feltMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), feltMat);
  feltMesh.rotation.x = -Math.PI / 2;
  feltMesh.receiveShadow = true;
  tableGroup.add(feltMesh);
  // felt overlay: lamp pool, vignette and the slot wells, painted on a canvas
  const overlayCanvas = document.createElement('canvas');
  const overlayTex = track(new THREE.CanvasTexture(overlayCanvas));
  overlayTex.colorSpace = THREE.SRGBColorSpace;
  overlayTex.anisotropy = maxAniso;
  const overlayMat = track(new THREE.MeshBasicMaterial({ map: overlayTex, transparent: true, depthWrite: false, toneMapped: false }));
  const overlayMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), overlayMat);
  overlayMesh.rotation.x = -Math.PI / 2;
  overlayMesh.position.y = 0.0004;
  overlayMesh.renderOrder = 1;
  tableGroup.add(overlayMesh);
  let overlayKey = '';
  function buildOverlay() {
    const k = slotsKey(vm) + o.quality;
    if (k === overlayKey) return;
    overlayKey = k;
    const fw = vm.width + 2 * PAD, fh = vm.height + 2 * PAD;
    const ppu = Math.min(o.quality === 'low' ? 64 : 150, 4096 / Math.max(fw, fh));
    overlayCanvas.width = Math.round(fw * ppu); overlayCanvas.height = Math.round(fh * ppu);
    const g = overlayCanvas.getContext('2d');
    const Wc = overlayCanvas.width, Hc = overlayCanvas.height;
    g.clearRect(0, 0, Wc, Hc);
    const cx = Wc / 2, cy = Hc * 0.42, R = Math.max(Wc, Hc);
    let rg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.6);
    rg.addColorStop(0, 'rgba(255,240,210,0.10)');
    rg.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = rg; g.fillRect(0, 0, Wc, Hc);
    rg = g.createRadialGradient(cx, Hc / 2, R * 0.25, cx, Hc / 2, R * 0.72);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = rg; g.fillRect(0, 0, Wc, Hc);
    for (const sl of vm.slots || []) drawSlot(g, sl, ppu, PAD * ppu, PAD * ppu);
    overlayTex.needsUpdate = true;
    overlayMesh.scale.set(fw, fh, 1);
    overlayMesh.position.set(vm.width / 2, 0.0004, vm.height / 2);
  }
  let railMesh = null, bodyMesh = null, inlayMesh = null;
  let tableKey = '';

  function setFelt() {
    if (feltTex) feltTex.dispose();
    feltTex = new THREE.CanvasTexture(feltCanvas(o.felt, 1024, 1024));
    feltTex.colorSpace = THREE.SRGBColorSpace;
    feltTex.wrapS = feltTex.wrapT = THREE.RepeatWrapping;
    feltTex.anisotropy = maxAniso;
    feltMat.map = feltTex;
    feltMat.needsUpdate = true;
    updateFeltRepeat();
  }
  function updateFeltRepeat() {
    if (feltTex) feltTex.repeat.set((vm.width + 2 * PAD) / 3, (vm.height + 2 * PAD) / 3);
  }

  function buildTable() {
    buildOverlay();
    const k = `${vm.width}x${vm.height}`;
    if (k === tableKey) return;
    tableKey = k;
    const fw = vm.width + 2 * PAD, fh = vm.height + 2 * PAD;
    feltMesh.scale.set(fw, fh, 1);
    feltMesh.position.set(vm.width / 2, 0, vm.height / 2);
    updateFeltRepeat();
    for (const m of [railMesh, bodyMesh, inlayMesh]) if (m) { tableGroup.remove(m); m.geometry.dispose(); }
    const x0 = -PAD, y0 = -PAD, x1 = vm.width + PAD, y1 = vm.height + PAD;
    // rail: a ring around the felt, extruded upwards
    const outer = roundedRectShape(x0 - RAIL, y0 - RAIL, x1 + RAIL, y1 + RAIL, 0.28 + RAIL);
    outer.holes.push(roundedRectShape(x0, y0, x1, y1, 0.28, new THREE.Path()));
    const rg = new THREE.ExtrudeGeometry(outer, { depth: RAIL_H - 0.05, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 5, curveSegments: 10 });
    rg.rotateX(Math.PI / 2); // shape y -> world z, extrude -> down
    rg.translate(0, RAIL_H - 0.05, 0);
    railMesh = new THREE.Mesh(rg, railMat);
    railMesh.castShadow = true;
    railMesh.receiveShadow = true;
    // table body below the felt
    const body = roundedRectShape(x0 - RAIL - 0.04, y0 - RAIL - 0.04, x1 + RAIL + 0.04, y1 + RAIL + 0.04, 0.3 + RAIL);
    const bg = new THREE.ExtrudeGeometry(body, { depth: 0.5, bevelEnabled: false, curveSegments: 10 });
    bg.rotateX(Math.PI / 2);
    bg.translate(0, -0.06, 0);
    bodyMesh = new THREE.Mesh(bg, bodyMat);
    // brass inlay along the felt edge
    const inl = roundedRectShape(x0 - 0.035, y0 - 0.035, x1 + 0.035, y1 + 0.035, 0.31);
    inl.holes.push(roundedRectShape(x0 + 0.005, y0 + 0.005, x1 - 0.005, y1 - 0.005, 0.28, new THREE.Path()));
    const ig = new THREE.ShapeGeometry(inl, 10);
    ig.rotateX(Math.PI / 2);
    ig.translate(0, 0.002, 0);
    inlayMesh = new THREE.Mesh(ig, inlayMat);
    inlayMesh.material.side = THREE.DoubleSide;
    tableGroup.add(railMesh, bodyMesh, inlayMesh);

    // lights follow the table
    const cx = vm.width / 2, cz = vm.height / 2, S = Math.max(vm.width, vm.height) + 2;
    key.position.set(cx - S * 0.35, S * 1.1, cz - S * 0.15);
    key.target.position.set(cx, 0, cz);
    const sc = key.shadow.camera;
    const ext = Math.max(vm.width, vm.height) / 2 + RAIL + PAD + 1;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 0.1; sc.far = S * 3;
    sc.updateProjectionMatrix();
    fill.position.set(cx + S, S * 0.5, cz + S * 0.4); fill.target.position.set(cx, 0, cz);
    lamp.position.set(cx, S * 0.95, cz + S * 0.1); lamp.target.position.set(cx, 0, cz);
    lamp.distance = 0;
    lamp.intensity = 14 * (S / 10) * (S / 10);
    lamp.angle = Math.atan((S * 0.75) / (S * 0.95));
    rim.position.set(cx, S * 0.25, cz - S); rim.target.position.set(cx, 0, cz);
  }

  // ---------------------------------------------------------------- cards
  const cardGeo = track(cardGeometry());
  const edgeMat = track(new THREE.MeshStandardMaterial({ color: 0xeeeadf, roughness: 0.85 }));
  const glowGeo = track(new THREE.PlaneGeometry(CARD_W * 1.6, CARD_W * 1.6 * (208 / 160)));
  glowGeo.rotateX(-Math.PI / 2);
  const glowTex = track(new THREE.CanvasTexture(glowCanvas()));
  const texCache = new Map(); // key -> texture
  let texPx = 256;
  const meshes = new Map(); // id -> {pivot, mesh, faceMat, backMat, glow, faceKey}

  function tex(keyStr, make) {
    let t = texCache.get(keyStr);
    if (!t) {
      t = new THREE.CanvasTexture(make());
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      texCache.set(keyStr, t);
    }
    return t;
  }
  const faceTex = (c) => tex(`f|${o.deck}|${c.suit}${c.rank}|${texPx}`, () => faceCanvas(c, o.deck, texPx));
  const backTex = () => tex(`b|${o.back}|${texPx}`, () => backCanvas(o.back, texPx));

  function makeCard(c) {
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex(c), roughness: 0.42, metalness: 0, alphaTest: 0.5 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex(), roughness: 0.42, metalness: 0, alphaTest: 0.5 });
    const mesh = new THREE.Mesh(cardGeo, [faceMat, backMat, edgeMat]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.visible = false;
    glow.renderOrder = 2;
    const pivot = new THREE.Group();
    pivot.add(mesh, glow);
    scene.add(pivot);
    mesh.userData.cardId = c.id;
    const rec = { pivot, mesh, faceMat, backMat, glow, glowMat, faceKey: `${c.suit}${c.rank}`, dim: null };
    meshes.set(c.id, rec);
    return rec;
  }

  function syncCards() {
    for (const st of anim.cards.values()) if (!meshes.has(st.id)) makeCard(st.data);
    for (const [id, rec] of meshes) {
      if (anim.cards.has(id)) continue;
      scene.remove(rec.pivot);
      rec.faceMat.dispose(); rec.backMat.dispose(); rec.glowMat.dispose();
      meshes.delete(id);
    }
  }

  function retexture() {
    const old = [...texCache.values()];
    texCache.clear();
    for (const [id, rec] of meshes) {
      const st = anim.get(id);
      if (!st) continue;
      rec.faceMat.map = faceTex(st.data); rec.faceMat.needsUpdate = true;
      rec.backMat.map = backTex(); rec.backMat.needsUpdate = true;
    }
    for (const t of old) t.dispose();
    needRender = true;
  }

  // ---------------------------------------------------------------- sparkles
  const MAX_SPARK = 400;
  const sparkGeo = track(new THREE.BufferGeometry());
  const sparkPos = new Float32Array(MAX_SPARK * 3), sparkCol = new Float32Array(MAX_SPARK * 3);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkTex = track(new THREE.CanvasTexture(sparkCanvas()));
  const sparkMat = track(new THREE.PointsMaterial({ map: sparkTex, size: 0.22, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  sparks.renderOrder = 5;
  scene.add(sparks);

  // ---------------------------------------------------------------- camera
  const cam = { tx: 5, tz: 3.5, d: 20 };
  const camGoal = { ...cam };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const v3 = new THREE.Vector3(), v2 = new THREE.Vector2();

  let tilt = TILT_LAND;
  function placeCamera(c) {
    camera.position.set(c.tx, Math.cos(tilt) * c.d, c.tz + Math.sin(tilt) * c.d);
    camera.lookAt(c.tx, 0, c.tz);
    camera.updateMatrixWorld();
  }

  function fitCamera() {
    camera.aspect = W / H;
    const portrait = H > W * 1.2;
    camera.fov = portrait ? 34 : 30;
    tilt = portrait ? TILT_PORTRAIT : TILT_LAND;
    camera.updateProjectionMatrix();
    const x0 = -PAD - RAIL, z0 = -PAD - RAIL, x1 = vm.width + PAD + RAIL, z1 = vm.height + PAD + RAIL;
    const pts = [];
    for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, RAIL_H]) pts.push(new THREE.Vector3(x, y, z));
    const mx = portrait ? 0.015 : 0.035, my = portrait ? 0.02 : 0.035;
    const c = { tx: vm.width / 2, tz: vm.height / 2, d: 20 };
    const bbox = () => {
      let a = Infinity, b = -Infinity, e = Infinity, f = -Infinity;
      for (const p of pts) {
        v3.copy(p).project(camera);
        a = Math.min(a, v3.x); b = Math.max(b, v3.x); e = Math.min(e, v3.y); f = Math.max(f, v3.y);
      }
      return [a, b, e, f];
    };
    for (let it = 0; it < 4; it++) {
      let lo = 1, hi = 400;
      for (let k = 0; k < 32; k++) {
        c.d = (lo + hi) / 2;
        placeCamera(c);
        const [a, b, e, f] = bbox();
        const ok = Math.max(-a, b) <= 1 - mx && Math.max(-e, f) <= 1 - my;
        if (ok) hi = c.d; else lo = c.d;
      }
      c.d = hi;
      placeCamera(c);
      const [a, b, e, f] = bbox();
      // re-centre: move the look-at point so the bbox centre lands mid-screen
      const p0 = ndcToPlane(0, 0), p1 = ndcToPlane((a + b) / 2, (e + f) / 2);
      if (!p0 || !p1) break;
      c.tx += p1.x - p0.x; c.tz += p1.z - p0.z;
    }
    placeCamera(c);
    Object.assign(camGoal, c);
    // texture resolution from the on-screen card size
    v3.set(vm.width / 2 - 0.5, 0, vm.height / 2).project(camera);
    const ax = v3.x;
    v3.set(vm.width / 2 + 0.5, 0, vm.height / 2).project(camera);
    const cardPx = ((v3.x - ax) / 2) * W * 1.15 * 1.08;
    const buckets = o.quality === 'low' ? [96, 128, 192, 256] : [128, 192, 256, 320, 384, 512];
    let px = buckets[buckets.length - 1];
    for (const b of buckets) if (b >= cardPx) { px = b; break; }
    if (px !== texPx) { texPx = px; retexture(); }
  }

  function ndcToPlane(x, y) {
    v2.set(x, y);
    ray.setFromCamera(v2, camera);
    const p = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, p) ? p : null;
  }

  function resize() {
    const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    dpr = Math.min(window.devicePixelRatio || 1, o.maxDpr || 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(cw, ch, false);
    W = Math.round(cw * dpr); H = Math.round(ch * dpr);
    fitCamera();
    Object.assign(cam, camGoal);
    placeCamera(cam);
    needRender = true;
  }

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => { if (!destroyed) resize(); });
    ro.observe(canvas);
  }

  // ---------------------------------------------------------------- per-frame card transforms
  const camPos = new THREE.Vector3();
  function layoutCards() {
    camPos.copy(camera.position);
    const t = anim.time();
    const reduced = o.reducedMotion || prefersReducedMotion();
    for (const st of anim.cards.values()) {
      const rec = meshes.get(st.id);
      if (!rec) continue;
      const c = st.data;
      const idx = c.index != null ? c.index : (c.z || 0);
      const baseY = 0.001 + T / 2 + idx * STEP;
      const sinA = Math.abs(Math.sin(st.a));
      const flipLift = sinA * (CARD_W * 0.5 + 0.04) + (st.a !== 0 && st.a !== Math.PI ? 0.03 : 0);
      const arcH = st.arc * (0.35 + Math.min(1.2, (st.dist || 0) * 0.12));
      const dragH = st.drag * DRAG_LIFT;
      let y = baseY + Math.max(arcH, flipLift) + dragH;
      let x = st.x + CARD_W / 2, z = st.y + CARD_H / 2;
      // lifted cards slide along the view ray so they stay under the pointer
      if (dragH > 0) {
        const lift = y - baseY;
        const k = lift / Math.max(0.5, camPos.y);
        x += (camPos.x - x) * k; z += (camPos.z - z) * k;
      }
      rec.pivot.position.set(x, y, z);
      const sc = st.scale * (1 + 0.04 * st.drag);
      rec.pivot.scale.setScalar(sc);
      // the pivot carries the tilt (drag / flight), the mesh the flip, so the
      // glow plane (a pivot child) stays parallel to the card
      rec.pivot.rotation.set(st.drag * -0.06 + (st.moving && st.started ? Math.sin(st.arc * Math.PI) * 0.05 : 0), 0, 0);
      rec.mesh.rotation.set(0, 0, st.a);
      // face texture follows deck changes and duplicates
      const fk = `${c.suit}${c.rank}`;
      if (fk !== rec.faceKey) { rec.faceKey = fk; rec.faceMat.map = faceTex(c); rec.faceMat.needsUpdate = true; }
      // dim and pulse flash
      const dim = c.dim ? 0.5 : 1;
      const flash = st.pulseT > 0 ? Math.sin(Math.PI * (st.pulseT / 0.7)) * 0.5 : 0;
      if (rec.dim !== dim) { rec.dim = dim; rec.faceMat.color.setScalar(dim); rec.backMat.color.setScalar(dim); }
      rec.faceMat.emissive.setRGB(flash, flash * 0.85, flash * 0.5);
      // glow
      const gcol = c.glow && GLOW_COLORS[c.glow];
      if (gcol) {
        rec.glow.visible = true;
        rec.glowMat.color.setRGB(gcol[0] / 255, gcol[1] / 255, gcol[2] / 255);
        const edge = Math.cos(st.a) * Math.cos(st.a);
        rec.glowMat.opacity = (c.glow === 'hint' && !reduced ? 0.6 + 0.4 * Math.sin(t * 5.5) : 0.9) * edge * edge;
        rec.glow.position.y = -T * 0.5 - 0.0008;
      } else rec.glow.visible = false;
    }
    // sparkles
    const sp = anim.sparkles;
    const n = Math.min(MAX_SPARK, sp.length);
    for (let i = 0; i < n; i++) {
      const p = sp[i];
      const k = p.life / p.max;
      const a = Math.sin(Math.PI * Math.min(1, k * 1.3)) * (1 - k * 0.5);
      sparkPos[i * 3] = p.x; sparkPos[i * 3 + 1] = 0.25 + (1 - k) * 0.3; sparkPos[i * 3 + 2] = p.y;
      if (p.hue < 100) { sparkCol[i * 3] = a; sparkCol[i * 3 + 1] = a * 0.82; sparkCol[i * 3 + 2] = a * 0.45; }
      else { sparkCol[i * 3] = a * 0.6; sparkCol[i * 3 + 1] = a * 0.9; sparkCol[i * 3 + 2] = a; }
    }
    sparkGeo.setDrawRange(0, n);
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.color.needsUpdate = true;
    sparks.visible = n > 0;
  }

  // ---------------------------------------------------------------- frame
  let lastVersion = -1;
  function frame(dt = 1 / 60) {
    if (destroyed) return;
    const active = anim.update(dt);
    let camMoving = false;
    for (const k of ['tx', 'tz', 'd']) {
      const d = camGoal[k] - cam[k];
      if (Math.abs(d) > 0.002) { cam[k] += d * Math.min(1, dt * 8); camMoving = true; } else cam[k] = camGoal[k];
    }
    if (camMoving) placeCamera(cam);
    const glowAnim = !o.reducedMotion && anim.hasGlowAnim();
    const v = anim.version();
    if (active || camMoving || glowAnim || needRender || v !== lastVersion) {
      layoutCards();
      renderer.render(scene, camera);
      needRender = false;
      lastVersion = v;
    }
  }

  function setView(next, vo = {}) {
    const sizeChanged = next.width !== vm.width || next.height !== vm.height;
    vm = next;
    anim.setView(vm, vo);
    syncCards();
    buildTable();
    if (sizeChanged) {
      const keep = { ...cam };
      fitCamera();
      if (vo.animate === false || o.reducedMotion) Object.assign(cam, camGoal);
      else Object.assign(cam, keep);
      placeCamera(cam);
    }
    needRender = true;
  }

  function toTable(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    placeCamera(cam);
    v2.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, camera);
    // prefer the actual card surface under the pointer (exact for tall stacks);
    // the dragged cards themselves are ignored so drops see what is below
    const objs = [];
    for (const [id, rec] of meshes) if (!anim.isDragged(id)) objs.push(rec.mesh);
    const hit = ray.intersectObjects(objs, false)[0];
    if (hit) return { x: hit.point.x, y: hit.point.z };
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, p)) return null;
    return { x: p.x, y: p.z };
  }

  function fromTable(x, y) {
    const r = canvas.getBoundingClientRect();
    v3.set(x, 0, y).project(camera);
    return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height };
  }

  setFelt();
  buildTable();
  resize();

  return {
    kind: '3d',
    resize,
    frame,
    setOptions(p = {}) {
      const prev = { ...o };
      Object.assign(o, p);
      if (p.felt && p.felt !== prev.felt) setFelt();
      if ((p.deck && p.deck !== prev.deck) || (p.back && p.back !== prev.back)) retexture();
      if (p.accent) { rim.color.set(o.accent); inlayMat.color.set(o.accent); }
      if (p.quality && p.quality !== prev.quality) { renderer.shadowMap.enabled = o.quality !== 'low'; scene.traverse((m) => { if (m.material) [].concat(m.material).forEach((q) => { q.needsUpdate = true; }); }); fitCamera(); }
      if (p.maxDpr != null) resize();
      needRender = true;
    },
    setView,
    setDrag(ids, dx = 0, dy = 0) { anim.setDrag(ids, dx, dy); needRender = true; },
    toTable,
    fromTable,
    shake(ids) { anim.shake(ids); needRender = true; },
    pulse(ids) { anim.pulse(ids); needRender = true; },
    busy() { for (const st of anim.cards.values()) if (st.moving || st.flipping) return true; return false; },
    // client px of a point (u, v in 0..1) on a card's top surface (debug / UI)
    cardScreen(id, u = 0.5, v = 0.5) {
      const rec = meshes.get(id);
      if (!rec) return null;
      const p = rec.pivot.position, k = rec.pivot.scale.x;
      v3.set(p.x + (u - 0.5) * CARD_W * k, p.y + T / 2, p.z + (v - 0.5) * CARD_H * k).project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height };
    },
    cardRect(id) { const st = anim.get(id); return st ? { x: st.x, y: st.y, w: CARD_W, h: CARD_H } : null; },
    destroy() {
      destroyed = true;
      if (ro) ro.disconnect();
      for (const rec of meshes.values()) { rec.faceMat.dispose(); rec.backMat.dispose(); rec.glowMat.dispose(); }
      meshes.clear();
      for (const t of texCache.values()) t.dispose();
      texCache.clear();
      if (feltTex) feltTex.dispose();
      for (const m of [railMesh, bodyMesh, inlayMesh]) if (m) m.geometry.dispose();
      for (const d of disposables) d.dispose();
      key.shadow.map && key.shadow.map.dispose();
      renderer.renderLists.dispose();
      renderer.dispose();
    },
  };
}
