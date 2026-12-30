import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createWhiteSidingTexture,
  createDarkWainscotTexture,
  createFlutedDarkTexture,
  createFlutedBumpTexture,
  createRoofMetalTexture,
  createConcreteYardTexture,
  createGraniteTexture,
  createGrassTexture,
  createFenceWallTexture,
  createWoodDeckTexture,
  createLabelSprite
} from './textures.js';

/* ============================================================================
 * 1. EXACT COORDINATES FROM AUTOCAD (Drawing1.dwg), CONVERTED mm → m
 * Origin shifted to center of khuôn viên: (X_cad = 8.914625, Y_cad = 7.22491)
 * Mapping: x = X_cad - 8.914625,  z = 7.22491 - Y_cad,  y = height (m)
 * ==========================================================================*/
const CAD = {
  yardWidth: 15.0424,
  yardDepth: 19.4764,
  yardHalfW: 7.5212,
  yardHalfD: 9.7382, // North wall at z = -9.7382
  gateX1: -6.7667,
  gateX2: -3.0600,
  gateCenterX: -4.9134,
  gateWidth: 3.7067,
  houseCenter: new THREE.Vector3(0.7866, 0, -0.7073),
  houseRotY: Math.atan2(-0.792427, -0.609967), // -127.586°
  houseW: 5.0,
  houseL: 10.0,
  houseMaxH: 5.1,
  floorH: 0.45,
  overhang: 0.48,
  roofThick: 0.22,
  roofBackTopY: 3.55,
  // Exact 4 corners in Three.js world space (verified from Drawing1.dwg)
  corners: {
    frontRightA: new THREE.Vector3(-4.7004, 0, -1.7761),
    frontLeftB:  new THREE.Vector3(-1.6506, 0, -5.7382),
    backLeftC:   new THREE.Vector3( 6.2737, 0,  0.3615),
    backRightD:  new THREE.Vector3( 3.2238, 0,  4.3236)
  }
};

function slopeTopY(z) {
  const zMin = -(CAD.houseL / 2 + CAD.overhang);
  const zMax =  (CAD.houseL / 2 + CAD.overhang);
  const t = (z - zMin) / (zMax - zMin);
  return CAD.roofBackTopY + (CAD.houseMaxH - CAD.roofBackTopY) * t;
}

/* ============================================================================
 * 2. SCENE, RENDERER, CAMERA & CONTROLS
 * ==========================================================================*/
const container = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8ddf5');
scene.fog = new THREE.Fog('#d8e7f6', 45, 130);

// Soft subtle IBL for glass & dark aluminum reflections
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.42;

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 260);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.492;
controls.minDistance = 2.5;
controls.maxDistance = 65;

/* ============================================================================
 * 3. LIGHTING & SKY DOME (DAYLIGHT + SUNSET TOGGLE)
 * ==========================================================================*/
const hemiLight = new THREE.HemisphereLight('#dceeff', '#6b705c', 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff8eb', 2.4);
sunLight.position.set(-14, 22, 16);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 75;
const sd = 20;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#b9d7f5', 0.55);
fillLight.position.set(16, 10, -14);
scene.add(fillLight);

// Sky gradient dome
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 16;
skyCanvas.height = 256;
const skyCtx = skyCanvas.getContext('2d');
function paintSky(mode) {
  const g = skyCtx.createLinearGradient(0, 0, 0, 256);
  if (mode === 'sunset') {
    g.addColorStop(0.0, '#1e2952');
    g.addColorStop(0.32, '#5c4b7d');
    g.addColorStop(0.54, '#d97a54');
    g.addColorStop(0.70, '#f4b57c');
    g.addColorStop(1.0, '#3e4249');
  } else {
    g.addColorStop(0.0, '#4f86c6');
    g.addColorStop(0.38, '#90bce8');
    g.addColorStop(0.62, '#d5e7f7');
    g.addColorStop(0.72, '#e8eef0');
    g.addColorStop(1.0, '#b9c9b0');
  }
  skyCtx.fillStyle = g;
  skyCtx.fillRect(0, 0, 16, 256);
}
paintSky('day');
const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace;
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(140, 32, 20),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
);
scene.add(skyDome);

/* ============================================================================
 * 4. SHARED MATERIALS
 * ==========================================================================*/
const matWhiteSiding = new THREE.MeshStandardMaterial({
  map: createWhiteSidingTexture(1, 0.95),
  roughness: 0.62,
  metalness: 0.04
});
const matWhiteSidingSide = new THREE.MeshStandardMaterial({
  map: createWhiteSidingTexture(2.6, 2.0),
  roughness: 0.62,
  metalness: 0.04
});
const matWhiteSidingGable = new THREE.MeshStandardMaterial({
  map: createWhiteSidingTexture(0.28, 0.42),
  roughness: 0.62,
  metalness: 0.04
});
const matDarkWainscot = new THREE.MeshStandardMaterial({
  map: createDarkWainscotTexture(2.6, 0.85),
  roughness: 0.65,
  metalness: 0.08
});
const matFlutedFront = new THREE.MeshStandardMaterial({
  map: createFlutedDarkTexture(1.3, 1.0),
  bumpMap: createFlutedBumpTexture(1.3, 1.0),
  bumpScale: 0.045,
  roughness: 0.52,
  metalness: 0.16
});
const matFlutedSide = new THREE.MeshStandardMaterial({
  map: createFlutedDarkTexture(3.2, 1.0),
  bumpMap: createFlutedBumpTexture(3.2, 1.0),
  bumpScale: 0.045,
  roughness: 0.52,
  metalness: 0.16
});
const matDarkSteel = new THREE.MeshStandardMaterial({
  color: '#262b30',
  roughness: 0.38,
  metalness: 0.62
});
const matRoofMetal = new THREE.MeshStandardMaterial({
  map: createRoofMetalTexture(4.0, 4.0),
  roughness: 0.44,
  metalness: 0.52
});
const matSoffit = new THREE.MeshStandardMaterial({
  color: '#e6e8e3',
  roughness: 0.72,
  metalness: 0.04
});
const matGranite = new THREE.MeshStandardMaterial({
  map: createGraniteTexture(2.4, 1.5),
  roughness: 0.42,
  metalness: 0.12
});
const matGraniteStep = new THREE.MeshStandardMaterial({
  map: createGraniteTexture(2.8, 0.8),
  roughness: 0.38,
  metalness: 0.12
});
const matGlass = new THREE.MeshPhysicalMaterial({
  color: '#9db8c9',
  metalness: 0.08,
  roughness: 0.06,
  transparent: true,
  opacity: 0.42,
  reflectivity: 0.9,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06
});
const matCurtain = new THREE.MeshStandardMaterial({
  color: '#e8e4db',
  roughness: 0.95,
  transparent: true,
  opacity: 0.88,
  side: THREE.DoubleSide
});
const matSconceGlow = new THREE.MeshStandardMaterial({
  color: '#fff4d6',
  emissive: '#ffb347',
  emissiveIntensity: 0.35,
  roughness: 0.3
});
const matInteriorGlow = new THREE.MeshStandardMaterial({
  color: '#f5efe2',
  emissive: '#ffcf86',
  emissiveIntensity: 0.12,
  roughness: 0.9
});
const matFenceWall = new THREE.MeshStandardMaterial({
  map: createFenceWallTexture(4, 1),
  roughness: 0.82
});
const matFenceCap = new THREE.MeshStandardMaterial({
  color: '#b7b1a6',
  roughness: 0.72
});
const matConcreteYard = new THREE.MeshStandardMaterial({
  map: createConcreteYardTexture(5.0, 6.5),
  roughness: 0.86,
  metalness: 0.02
});

// Root container exported to GLB
const exportGroup = new THREE.Group();
exportGroup.name = 'NhaCap4_FullSite';
scene.add(exportGroup);

const warmPointLights = [];

function enableShadows(obj, cast = true, receive = true) {
  obj.traverse(child => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function addBox(parent, w, h, d, mat, x, y, z, name = '') {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (name) m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* ============================================================================
 * 5. HELPER: SLOPED SIDE WALL SHAPE (EXACT TRAPEZOID, ZERO Z-FIGHTING)
 * ==========================================================================*/
function createTrapezoidWall(zStart, zEnd, yBottom, thickness, mat, uvScale = 0.25) {
  const yStartTop = slopeTopY(zStart) - CAD.roofThick + 0.03;
  const yEndTop   = slopeTopY(zEnd)   - CAD.roofThick + 0.03;
  const shape = new THREE.Shape();
  shape.moveTo(zStart, yBottom);
  shape.lineTo(zEnd, yBottom);
  shape.lineTo(zEnd, yEndTop);
  shape.lineTo(zStart, yStartTop);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  // Normalize UVs in world meters so horizontal lap siding stays crisp and level
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i); // actually local z before rotateY
    const py = pos.getY(i);
    uv.setXY(i, px * uvScale, py * uvScale);
  }
  uv.needsUpdate = true;

  // Rotate so shape's X maps to +Z, extrude depth along +X
  geo.rotateY(-Math.PI / 2);
  // After rotateY(-PI/2): (x,y,z) -> (-z, y, x). Shift so extruded thickness spans [0, thickness]
  geo.translate(thickness, 0, 0);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addWallSconce(parent, x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(g, 0.11, 0.26, 0.10, matDarkSteel, 0, 0, 0.05);
  const topLens = addBox(g, 0.085, 0.025, 0.075, matSconceGlow, 0, 0.125, 0.052);
  const botLens = addBox(g, 0.085, 0.025, 0.075, matSconceGlow, 0, -0.125, 0.052);
  topLens.castShadow = false;
  botLens.castShadow = false;

  const pt = new THREE.PointLight('#ffbe6b', 0.45, 5.2, 2);
  pt.position.set(0, 0, 0.22);
  g.add(pt);
  warmPointLights.push(pt);
  parent.add(g);
}

function addSlidingWindow(parent, width, height, panels, depth = 0.12, hasBacking = false) {
  const g = new THREE.Group();
  const ft = 0.065; // frame thickness
  // Outer frame
  addBox(g, width, ft, depth, matDarkSteel, 0, height / 2 - ft / 2, 0);
  addBox(g, width, ft, depth, matDarkSteel, 0, -height / 2 + ft / 2, 0);
  addBox(g, ft, height, depth, matDarkSteel, -width / 2 + ft / 2, 0, 0);
  addBox(g, ft, height, depth, matDarkSteel, width / 2 - ft / 2, 0, 0);
  // Sill
  addBox(g, width + 0.06, 0.045, depth + 0.06, matDarkSteel, 0, -height / 2 - 0.01, 0.015);

  const innerW = width - ft * 2;
  const innerH = height - ft * 2;
  if (hasBacking) {
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(innerW, innerH),
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.9 })
    );
    back.position.set(0, 0, -0.036);
    g.add(back);
  }
  const pw = innerW / panels;
  for (let i = 0; i < panels; i++) {
    const cx = -innerW / 2 + pw * (i + 0.5);
    const pz = (i % 2 === 0 ? 0.016 : -0.012);
    // Panel stiles
    addBox(g, 0.042, innerH, 0.036, matDarkSteel, cx - pw / 2 + 0.021, 0, pz);
    addBox(g, 0.042, innerH, 0.036, matDarkSteel, cx + pw / 2 - 0.021, 0, pz);
    addBox(g, pw, 0.042, 0.036, matDarkSteel, cx, innerH / 2 - 0.021, pz);
    addBox(g, pw, 0.042, 0.036, matDarkSteel, cx, -innerH / 2 + 0.021, pz);
    // Glass pane
    const glass = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.08, innerH - 0.08, 0.014), matGlass);
    glass.position.set(cx, 0, pz);
    glass.castShadow = false;
    g.add(glass);
  }
  // Light sheer curtains visible inside
  const curtainZ = hasBacking ? -0.028 : -0.08;
  const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(innerW * 0.28, innerH * 0.96), matCurtain);
  curtainL.position.set(-innerW * 0.34, 0, curtainZ);
  g.add(curtainL);
  const curtainR = new THREE.Mesh(new THREE.PlaneGeometry(innerW * 0.28, innerH * 0.96), matCurtain);
  curtainR.position.set(innerW * 0.34, 0, curtainZ);
  g.add(curtainR);

  parent.add(g);
  return g;
}

function addGlassDoor(parent, width, height, panels, hasHandles = true) {
  const g = new THREE.Group();
  const ft = 0.07;
  // Outer frame
  addBox(g, width, ft, 0.14, matDarkSteel, 0, height / 2 - ft / 2, 0);
  addBox(g, ft, height, 0.14, matDarkSteel, -width / 2 + ft / 2, 0, 0);
  addBox(g, ft, height, 0.14, matDarkSteel, width / 2 - ft / 2, 0, 0);
  addBox(g, width + 0.04, 0.035, 0.18, matDarkSteel, 0, -height / 2 + 0.017, 0);

  const innerW = width - ft * 2;
  const innerH = height - ft - 0.02;
  const pw = innerW / panels;
  for (let i = 0; i < panels; i++) {
    const cx = -innerW / 2 + pw * (i + 0.5);
    const pz = (i === 0 || i === panels - 1) ? -0.016 : 0.016;
    const cy = -ft / 2 + 0.01;
    addBox(g, 0.055, innerH, 0.042, matDarkSteel, cx - pw / 2 + 0.027, cy, pz);
    addBox(g, 0.055, innerH, 0.042, matDarkSteel, cx + pw / 2 - 0.027, cy, pz);
    addBox(g, pw, 0.06, 0.042, matDarkSteel, cx, cy + innerH / 2 - 0.03, pz);
    addBox(g, pw, 0.09, 0.042, matDarkSteel, cx, cy - innerH / 2 + 0.045, pz);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.1, innerH - 0.14, 0.016), matGlass);
    glass.position.set(cx, cy + 0.015, pz);
    glass.castShadow = false;
    g.add(glass);
  }
  if (hasHandles) {
    const hxOffset = panels === 4 ? 0.11 : 0.08;
    addBox(g, 0.024, 0.28, 0.032, matDarkSteel, -hxOffset, -0.15, 0.055);
    addBox(g, 0.024, 0.28, 0.032, matDarkSteel,  hxOffset, -0.15, 0.055);
  }
  parent.add(g);
  return g;
}

/* ============================================================================
 * 6. BUILD THE 5m × 10m × 5.1m MODERN SINGLE-STORY HOUSE (houseGroup)
 * Local frame:
 *   +Z = front facade (mặt tiền nhà, facing NW toward cổng lớn)
 *   +X = viewer's right when facing front (SW side wall, matching ref photo!)
 *   -X = NE side wall (facing North fence, 4.00m setback)
 *   -Z = rear facade (SE)
 * ==========================================================================*/
const houseGroup = new THREE.Group();
houseGroup.name = 'NhaChinh_5x10x5_1m';
houseGroup.position.copy(CAD.houseCenter);
houseGroup.rotation.y = CAD.houseRotY;
exportGroup.add(houseGroup);

const W = CAD.houseW;   // 5.0
const L = CAD.houseL;   // 10.0
const HW = W / 2;       // 2.5
const HL = L / 2;       // 5.0
const FH = CAD.floorH;  // 0.45

// 6.1 Plinth / Foundation slab
addBox(houseGroup, W + 0.04, FH, L + 0.04, matGranite, 0, FH / 2, 0, 'Plinth');

// 6.2 Interior floor & room hints (visible through glass & when roof is hidden!)
const interiorGroup = new THREE.Group();
interiorGroup.name = 'Interior';
houseGroup.add(interiorGroup);

const intFloorMat = new THREE.MeshStandardMaterial({ color: '#d7cfc2', roughness: 0.55 });
addBox(interiorGroup, W - 0.3, 0.04, L - 0.3, intFloorMat, 0, FH + 0.02, 0);

// Interior partition walls (clean layout: Living/Dining front, Kitchen/Bedrooms rear)
const intWallMat = new THREE.MeshStandardMaterial({ color: '#ebe7de', roughness: 0.88 });
addBox(interiorGroup, W - 0.32, 2.55, 0.14, intWallMat, 0, FH + 1.29, -0.35);
addBox(interiorGroup, 0.14, 2.55, 4.35, intWallMat, 0.35, FH + 1.29, -2.6);
// Minimalist furniture silhouettes
const sofaMat = new THREE.MeshStandardMaterial({ color: '#5b6570', roughness: 0.9 });
addBox(interiorGroup, 2.1, 0.42, 0.85, sofaMat, -0.85, FH + 0.25, 2.6);
addBox(interiorGroup, 2.1, 0.72, 0.18, sofaMat, -0.85, FH + 0.42, 2.24);
addBox(interiorGroup, 0.95, 0.36, 0.55, new THREE.MeshStandardMaterial({ color: '#8a6d4f', roughness: 0.65 }), -0.85, FH + 0.22, 3.65);
addBox(interiorGroup, 0.35, 0.52, 1.4, new THREE.MeshStandardMaterial({ color: '#454a50', roughness: 0.5 }), 1.88, FH + 0.28, 2.5);
// Bed in rear-left room
addBox(interiorGroup, 1.75, 0.44, 2.0, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.9 }), -1.15, FH + 0.26, -2.85);
addBox(interiorGroup, 1.65, 0.12, 0.45, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }), -1.15, FH + 0.52, -3.6);
// Kitchen counter in rear-right room
addBox(interiorGroup, 0.62, 0.85, 2.4, new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.45 }), 1.88, FH + 0.45, -2.0);
// Warm interior ceiling glow
const intLightMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.1), matInteriorGlow);
intLightMesh.position.set(0, 3.1, 2.7);
interiorGroup.add(intLightMesh);
const intPt = new THREE.PointLight('#ffd79a', 0.65, 9.5, 2);
intPt.position.set(0, 2.8, 3.2);
interiorGroup.add(intPt);
warmPointLights.push(intPt);

// 6.3 Exterior Walls
const wallThick = 0.18;

// -- Front wall (z = +5.0) --
const frontWallTop = slopeTopY(HL) - CAD.roofThick + 0.03;
// White siding gable above the dark fluted panels & door (y = 2.95 .. top)
const frontUpperH = frontWallTop - 2.95;
addBox(houseGroup, W, frontUpperH, wallThick, matWhiteSiding, 0, 2.95 + frontUpperH / 2, HL - wallThick / 2);
// Header directly above sliding door (y = 2.82 .. 2.96, x in [-1.52, +1.52])
addBox(houseGroup, 3.04, 0.16, wallThick, matDarkSteel, 0, 2.90, HL - wallThick / 2);
// Left & right structural walls flanking front door (with fluted dark cladding on outer face)
addBox(houseGroup, 0.98, 2.50, wallThick, matDarkWainscot, -2.01, FH + 1.25, HL - wallThick / 2);
addBox(houseGroup, 0.98, 2.50, wallThick, matDarkWainscot,  2.01, FH + 1.25, HL - wallThick / 2);
addBox(houseGroup, 0.98, 2.54, 0.045, matFlutedFront, -2.01, FH + 1.27, HL + 0.022);
addBox(houseGroup, 0.98, 2.54, 0.045, matFlutedFront,  2.01, FH + 1.27, HL + 0.022);
// Crisp dark corner pilasters & horizontal band
addBox(houseGroup, 0.09, frontWallTop - FH, 0.09, matDarkSteel, -HW + 0.02, FH + (frontWallTop - FH) / 2, HL + 0.02);
addBox(houseGroup, 0.09, frontWallTop - FH, 0.09, matDarkSteel,  HW - 0.02, FH + (frontWallTop - FH) / 2, HL + 0.02);
addBox(houseGroup, W + 0.04, 0.06, 0.08, matDarkSteel, 0, 2.97, HL + 0.03);
// Front 4-panel dark aluminum glass sliding door (3.0m x 2.38m)
const frontDoor = addGlassDoor(houseGroup, 3.04, 2.38, 4, true);
frontDoor.position.set(0, FH + 1.19, HL - 0.04);
// 2 wall sconces flanking front door
addWallSconce(houseGroup, -1.86, 2.02, HL + 0.045, 0);
addWallSconce(houseGroup,  1.86, 2.02, HL + 0.045, 0);

// -- Right side wall (x = +2.50, SW wall — matching reference photo!) --
const rightWallGroup = new THREE.Group();
rightWallGroup.position.set(HW - wallThick, 0, 0);
houseGroup.add(rightWallGroup);

// Trapezoidal main white siding shell (built in segments so window & door are real openings!)
const rSeg1 = createTrapezoidWall(3.35, HL, FH, wallThick, matWhiteSidingGable, 0.34);
rightWallGroup.add(rSeg1);
// Fluted strip 1 (window band: z in [0.55, 3.35]): dark backing + fluted face around 3-panel window
const rFlute1Top = createTrapezoidWall(0.55, 3.35, 2.68, wallThick, matFlutedSide, 0.42);
rightWallGroup.add(rFlute1Top);
addBox(rightWallGroup, wallThick, 0.73, 2.80, matDarkWainscot, wallThick / 2, FH + 0.365, 1.95);
addBox(rightWallGroup, wallThick, 1.50, 0.20, matFlutedSide, wallThick / 2, 1.93, 3.25);
addBox(rightWallGroup, wallThick, 1.50, 0.20, matFlutedSide, wallThick / 2, 1.93, 0.65);
// Proud fluted cladding texture plates on outer face (+X)
const f1OuterTop = createTrapezoidWall(0.55, 3.35, 2.68, 0.035, matFlutedSide, 0.45);
f1OuterTop.position.x = wallThick;
rightWallGroup.add(f1OuterTop);
addBox(rightWallGroup, 0.035, 1.50, 0.20, matFlutedSide, wallThick + 0.017, 1.93, 3.25);
addBox(rightWallGroup, 0.035, 1.50, 0.20, matFlutedSide, wallThick + 0.017, 1.93, 0.65);

// 3-panel sliding glass window inside fluted strip 1
const sideWin3 = addSlidingWindow(rightWallGroup, 2.40, 1.50, 3, 0.14);
sideWin3.rotation.y = Math.PI / 2;
sideWin3.position.set(wallThick - 0.03, 1.93, 1.95);

// Middle white siding section (z in [-2.55, 0.55])
const rSegMid = createTrapezoidWall(-2.55, 0.55, FH, wallThick, matWhiteSidingGable, 0.34);
rightWallGroup.add(rSegMid);

// Fluted strip 2 (rear side door band: z in [-4.25, -2.55])
const rFlute2Top = createTrapezoidWall(-4.25, -2.55, 2.60, wallThick, matFlutedSide, 0.42);
rightWallGroup.add(rFlute2Top);
addBox(rightWallGroup, wallThick, 2.15, 0.20, matFlutedSide, wallThick / 2, FH + 1.075, -2.65);
addBox(rightWallGroup, wallThick, 2.15, 0.20, matFlutedSide, wallThick / 2, FH + 1.075, -4.15);
const f2OuterTop = createTrapezoidWall(-4.25, -2.55, 2.60, 0.035, matFlutedSide, 0.45);
f2OuterTop.position.x = wallThick;
rightWallGroup.add(f2OuterTop);
addBox(rightWallGroup, 0.035, 2.15, 0.20, matFlutedSide, wallThick + 0.017, FH + 1.075, -2.65);
addBox(rightWallGroup, 0.035, 2.15, 0.20, matFlutedSide, wallThick + 0.017, FH + 1.075, -4.15);

// 2-panel glass side door
const sideDoor2 = addGlassDoor(rightWallGroup, 1.30, 2.15, 2, true);
sideDoor2.rotation.y = Math.PI / 2;
sideDoor2.position.set(wallThick - 0.03, FH + 1.075, -3.40);

// Rear white siding section (z in [-5.0, -4.25])
const rSegBack = createTrapezoidWall(-HL, -4.25, FH, wallThick, matWhiteSidingGable, 0.34);
rightWallGroup.add(rSegBack);

// Continuous dark charcoal horizontal base wainscot along right wall (breaks only at side door!)
addBox(rightWallGroup, 0.032, 0.73, 7.75, matDarkWainscot, wallThick + 0.016, FH + 0.365, 1.125);
addBox(rightWallGroup, 0.032, 0.73, 0.95, matDarkWainscot, wallThick + 0.016, FH + 0.365, -4.525);
// Wainscot cap trim
addBox(rightWallGroup, 0.055, 0.038, 7.76, matDarkSteel, wallThick + 0.025, FH + 0.73, 1.125);
addBox(rightWallGroup, 0.055, 0.038, 0.96, matDarkSteel, wallThick + 0.025, FH + 0.73, -4.525);

// 2 black wall sconces flanking the rear side door
addWallSconce(rightWallGroup, wallThick + 0.02, 2.02, -2.30, Math.PI / 2);
addWallSconce(rightWallGroup, wallThick + 0.02, 2.02, -4.50, Math.PI / 2);

// 2 dark granite steps outside rear side door
addBox(houseGroup, 0.40, 0.15, 1.65, matGraniteStep, HW + 0.20, 0.225, -3.40);
addBox(houseGroup, 0.72, 0.15, 1.95, matGraniteStep, HW + 0.36, 0.075, -3.40);

// -- Left side wall (x = -2.50, NE wall facing North fence) --
const leftWallGroup = new THREE.Group();
leftWallGroup.position.set(-HW, 0, 0);
houseGroup.add(leftWallGroup);
const lShell = createTrapezoidWall(-HL, HL, FH, wallThick, matWhiteSidingGable, 0.34);
leftWallGroup.add(lShell);
// Dark base wainscot along entire NE wall
addBox(leftWallGroup, 0.032, 0.73, L, matDarkWainscot, -0.016, FH + 0.365, 0);
addBox(leftWallGroup, 0.055, 0.038, L + 0.02, matDarkSteel, -0.025, FH + 0.73, 0);
// Vertical fluted accent band + 2-panel window on NE wall (visible from cổng lớn!)
const lFlute = createTrapezoidWall(0.30, 2.40, FH + 0.73, 0.032, matFlutedSide, 0.45);
lFlute.position.x = -0.032;
leftWallGroup.add(lFlute);
const leftWin = addSlidingWindow(leftWallGroup, 1.70, 1.35, 2, 0.12, true);
leftWin.rotation.y = -Math.PI / 2;
leftWin.position.set(-0.075, 1.95, 1.35);
const leftWin2 = addSlidingWindow(leftWallGroup, 1.15, 1.0, 2, 0.12, true);
leftWin2.rotation.y = -Math.PI / 2;
leftWin2.position.set(-0.075, 2.08, -2.95);
// Corner dark steel pilasters at rear
addBox(houseGroup, 0.09, slopeTopY(-HL) - CAD.roofThick - FH, 0.09, matDarkSteel, -HW + 0.02, FH + (slopeTopY(-HL) - CAD.roofThick - FH) / 2, -HL + 0.02);
addBox(houseGroup, 0.09, slopeTopY(-HL) - CAD.roofThick - FH, 0.09, matDarkSteel,  HW - 0.02, FH + (slopeTopY(-HL) - CAD.roofThick - FH) / 2, -HL + 0.02);

// -- Rear wall (z = -5.0, SE wall) --
const backTopY = slopeTopY(-HL) - CAD.roofThick + 0.03;
addBox(houseGroup, W, backTopY - FH, wallThick, matWhiteSiding, 0, FH + (backTopY - FH) / 2, -HL + wallThick / 2);
addBox(houseGroup, W + 0.02, 0.73, 0.032, matDarkWainscot, 0, FH + 0.365, -HL - 0.016);
addBox(houseGroup, W + 0.04, 0.038, 0.055, matDarkSteel, 0, FH + 0.73, -HL - 0.025);
const backWin = addSlidingWindow(houseGroup, 1.9, 1.25, 2, 0.12, true);
backWin.rotation.y = Math.PI;
backWin.position.set(0, 1.92, -HL - 0.06);

// 6.4 Front Covered Porch (Hiên trước) & Wrap-around Granite Steps
const porchGroup = new THREE.Group();
porchGroup.name = 'HienTruoc';
houseGroup.add(porchGroup);

// Wrap-around granite steps (compacted to 2.00m projection for extra Raptor turning apron!)
addBox(porchGroup, 5.50, 0.15, 2.00, matGraniteStep, 0.30, 0.075, HL + 1.00);  // Step 1
addBox(porchGroup, 5.20, 0.15, 1.70, matGraniteStep, 0.15, 0.225, HL + 0.85);  // Step 2
addBox(porchGroup, 4.90, 0.15, 1.40, matGranite,     0.00, 0.375, HL + 0.70);  // Porch deck (y=0.45)

// Porch Canopy (flat slightly-sloped dark roof, white soffit, steel beams)
const canZ1 = HL;
const canZ2 = HL + 1.74;
const canY1 = 3.12; // top at wall
const canY2 = 2.80; // top at front edge
const canThick = 0.17;
const canW = 5.36;

const canShape = new THREE.Shape();
canShape.moveTo(canZ1, canY1 - canThick);
canShape.lineTo(canZ2, canY2 - canThick);
canShape.lineTo(canZ2, canY2);
canShape.lineTo(canZ1, canY1);
canShape.closePath();
const canGeo = new THREE.ExtrudeGeometry(canShape, { depth: canW, bevelEnabled: false });
canGeo.rotateY(-Math.PI / 2);
canGeo.translate(canW / 2, 0, 0);
const canopyMesh = new THREE.Mesh(canGeo, matDarkSteel);
canopyMesh.castShadow = true;
canopyMesh.receiveShadow = true;
porchGroup.add(canopyMesh);

// Soffit panel inside canopy underside
const soffitLen = Math.hypot(canZ2 - canZ1, canY1 - canY2);
const soffitAngle = Math.atan2(canY1 - canY2, canZ2 - canZ1);
const canSoffit = new THREE.Mesh(new THREE.BoxGeometry(canW - 0.16, 0.03, soffitLen - 0.1), matSoffit);
canSoffit.position.set(0, (canY1 + canY2) / 2 - canThick - 0.005, (canZ1 + canZ2) / 2);
canSoffit.rotation.x = soffitAngle;
porchGroup.add(canSoffit);

// Cross beams under canopy
for (let i = 0; i < 4; i++) {
  const bx = -2.28 + i * 1.52;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, soffitLen - 0.08), matDarkSteel);
  beam.position.set(bx, (canY1 + canY2) / 2 - canThick - 0.04, (canZ1 + canZ2) / 2);
  beam.rotation.x = soffitAngle;
  porchGroup.add(beam);
}
// Front gutter edge & downspout
addBox(porchGroup, canW + 0.08, 0.09, 0.09, matDarkSteel, 0, canY2 - 0.04, canZ2 + 0.03);
const colTopY = canY2 - canThick + 0.02;
const colH = colTopY - FH;
// 2 slim dark steel square columns at front corners
for (const sx of [-2.30, 2.30]) {
  addBox(porchGroup, 0.12, colH, 0.12, matDarkSteel, sx, FH + colH / 2, HL + 1.28);
  addBox(porchGroup, 0.19, 0.03, 0.19, matDarkSteel, sx, FH + 0.015, HL + 1.28);
}
// Small rainwater downspout on right column
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, colH + 0.12, 10), matDarkSteel);
pipe.position.set(2.38, FH + colH / 2, HL + 1.34);
porchGroup.add(pipe);

// 6.5 Main Shed Roof (Mái lệch — top front edge EXACTLY 5.10m!)
const roofGroup = new THREE.Group();
roofGroup.name = 'MaiLech_5_1m';
houseGroup.add(roofGroup);

const rZ1 = -(HL + CAD.overhang);
const rZ2 =  (HL + CAD.overhang);
const rW  = W + CAD.overhang * 2;
const rY1 = slopeTopY(rZ1);
const rY2 = slopeTopY(rZ2);

// Main roof fascia volume
const rShape = new THREE.Shape();
rShape.moveTo(rZ1, rY1 - CAD.roofThick);
rShape.lineTo(rZ2, rY2 - CAD.roofThick);
rShape.lineTo(rZ2, rY2);
rShape.lineTo(rZ1, rY1);
rShape.closePath();
const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: rW, bevelEnabled: false });
rGeo.rotateY(-Math.PI / 2);
rGeo.translate(rW / 2, 0, 0);
const roofFascia = new THREE.Mesh(rGeo, matDarkSteel);
roofFascia.castShadow = true;
roofFascia.receiveShadow = true;
roofGroup.add(roofFascia);

// Corrugated dark metal roof top plate
const roofSlopeLen = Math.hypot(rZ2 - rZ1, rY2 - rY1);
const roofAngle = Math.atan2(rY2 - rY1, rZ2 - rZ1);
const roofTop = new THREE.Mesh(new THREE.BoxGeometry(rW + 0.04, 0.045, roofSlopeLen + 0.04), matRoofMetal);
roofTop.position.set(0, (rY1 + rY2) / 2 + 0.02, (rZ1 + rZ2) / 2);
roofTop.rotation.x = -roofAngle;
roofTop.castShadow = true;
roofTop.receiveShadow = true;
roofGroup.add(roofTop);

// Clean white soffit under eaves
const roofSoffit = new THREE.Mesh(new THREE.BoxGeometry(rW - 0.14, 0.025, roofSlopeLen - 0.14), matSoffit);
roofSoffit.position.set(0, (rY1 + rY2) / 2 - CAD.roofThick - 0.008, (rZ1 + rZ2) / 2);
roofSoffit.rotation.x = -roofAngle;
roofGroup.add(roofSoffit);

/* ============================================================================
 * 7. POTTED PLANTS & FLOWERS (matching reference photo!)
 * ==========================================================================*/
const plantsGroup = new THREE.Group();
plantsGroup.name = 'CayCanh_ChauHoa';
houseGroup.add(plantsGroup);

const matPotWhite = new THREE.MeshStandardMaterial({ color: '#e6e3dc', roughness: 0.55 });
const matPotClay  = new THREE.MeshStandardMaterial({ color: '#8f553b', roughness: 0.78 });
const matLeafDark = new THREE.MeshStandardMaterial({ color: '#3b6a35', roughness: 0.85 });
const matLeafMid  = new THREE.MeshStandardMaterial({ color: '#558a41', roughness: 0.85 });
const matFlowerY  = new THREE.MeshStandardMaterial({ color: '#f5be18', roughness: 0.72 });
const matFlowerP  = new THREE.MeshStandardMaterial({ color: '#d95384', roughness: 0.75 });

function addPottedPlant(parent, x, y, z, scale = 1, potMat = matPotWhite, flowerMat = null) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * scale, 0.14 * scale, 0.30 * scale, 12), potMat);
  pot.position.y = 0.15 * scale;
  pot.castShadow = true;
  g.add(pot);

  const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * scale, 1), flowerMat ? matLeafDark : matLeafMid);
  foliage.position.y = 0.44 * scale;
  foliage.scale.set(1.05, 0.88, 1.05);
  foliage.castShadow = true;
  g.add(foliage);

  if (flowerMat) {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const r = (0.08 + (i % 3) * 0.075) * scale;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 8, 6), flowerMat);
      fl.position.set(Math.cos(a) * r, (0.50 + (i % 2) * 0.10) * scale, Math.sin(a) * r);
      fl.castShadow = false;
      g.add(fl);
    }
  }
  parent.add(g);
}

// 2 yellow chrysanthemum pots on porch corners
addPottedPlant(plantsGroup, -2.02, FH, HL + 1.12, 1.00, matPotWhite, matFlowerY);
addPottedPlant(plantsGroup,  2.02, FH, HL + 1.12, 1.00, matPotWhite, matFlowerY);
// Green bush at front-right step corner
addPottedPlant(plantsGroup, 2.55, 0.0, HL + 1.68, 0.96, matPotWhite, null);
// Bougainvillea & shrubs along right side wall
addPottedPlant(plantsGroup, HW + 0.45, 0.0, 3.65, 1.15, matPotClay, matFlowerP);
addPottedPlant(plantsGroup, HW + 0.42, 0.0, 0.15, 1.25, matPotClay, null);
addPottedPlant(plantsGroup, HW + 0.40, 0.0, -1.65, 0.85, matPotClay, null);
addPottedPlant(plantsGroup, HW + 0.42, 0.0, -4.65, 0.92, matPotClay, null);

/* ============================================================================
 * 8. SITE (KHUÔN VIÊN), PERIMETER FENCE & MAIN GATE (CỔNG LỚN)
 * ==========================================================================*/
const siteGroup = new THREE.Group();
siteGroup.name = 'KhuonVien_CongLon';
exportGroup.add(siteGroup);

// Concrete courtyard slab matching exact CAD rectangle (15.042m x 19.476m)
const yardSlab = new THREE.Mesh(
  new THREE.BoxGeometry(CAD.yardWidth, 0.08, CAD.yardDepth),
  matConcreteYard
);
yardSlab.position.set(0, -0.04, 0);
yardSlab.receiveShadow = true;
yardSlab.name = 'SanBeTong_KhuonVien';
siteGroup.add(yardSlab);

// Perimeter fence builder
function buildFenceSegment(x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.1) return;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const angle = Math.atan2(dx, dz);

  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  g.rotation.y = angle;

  // Lower concrete wall (0..0.92m)
  addBox(g, 0.20, 0.92, len, matFenceWall, 0, 0.46, 0);
  // Wall cap
  addBox(g, 0.26, 0.07, len + 0.02, matFenceCap, 0, 0.94, 0);
  // Top & bottom iron rails
  addBox(g, 0.04, 0.04, len, matDarkSteel, 0, 1.04, 0);
  addBox(g, 0.04, 0.04, len, matDarkSteel, 0, 1.76, 0);
  // Vertical iron fence slats
  const slatSpacing = 0.20;
  const count = Math.floor(len / slatSpacing);
  for (let i = 1; i < count; i++) {
    const zPos = -len / 2 + i * slatSpacing;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.72, 0.024), matDarkSteel);
    slat.position.set(0, 1.40, zPos);
    slat.castShadow = true;
    g.add(slat);
  }
  // Intermediate pillars every ~3.2m
  const pillars = Math.max(1, Math.round(len / 3.4));
  for (let i = 1; i < pillars; i++) {
    const zPos = -len / 2 + (len * i) / pillars;
    addBox(g, 0.30, 1.92, 0.30, matFenceWall, 0, 0.96, zPos);
    addBox(g, 0.38, 0.08, 0.38, matFenceCap, 0, 1.95, zPos);
  }
  siteGroup.add(g);
}

const xL = -CAD.yardHalfW;
const xR =  CAD.yardHalfW;
const zN = -CAD.yardHalfD; // North wall (top edge in CAD)
const zS =  CAD.yardHalfD; // South wall (bottom edge in CAD)

// North wall split around cổng lớn
buildFenceSegment(xL, zN, CAD.gateX1, zN);
buildFenceSegment(CAD.gateX2, zN, xR, zN);
// East, South, West walls
buildFenceSegment(xR, zN, xR, zS);
buildFenceSegment(xR, zS, xL, zS);
buildFenceSegment(xL, zS, xL, zN);

// Main Gate (Cổng lớn)
const gateGroup = new THREE.Group();
gateGroup.name = 'CongLon';
siteGroup.add(gateGroup);

for (const px of [CAD.gateX1, CAD.gateX2]) {
  addBox(gateGroup, 0.44, 2.38, 0.44, matFenceWall, px, 1.19, zN);
  addBox(gateGroup, 0.54, 0.09, 0.54, matFenceCap, px, 2.41, zN);
  // Warm pillar cap lamp
  addBox(gateGroup, 0.22, 0.05, 0.22, matDarkSteel, px, 2.48, zN);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), matSconceGlow);
  lamp.position.set(px, 2.58, zN);
  lamp.castShadow = false;
  gateGroup.add(lamp);
  const lp = new THREE.PointLight('#ffbe6b', 0.3, 4.5, 2);
  lp.position.set(px, 2.62, zN - 0.15);
  gateGroup.add(lp);
  warmPointLights.push(lp);
}
// Sleek overhead gate beam linking pillars
addBox(gateGroup, CAD.gateWidth + 0.56, 0.14, 0.48, matDarkSteel, CAD.gateCenterX, 2.30, zN);

// Double-leaf steel gate with pivot animation
const leafW = (CAD.gateWidth - 0.48) / 2;
const leafH = 1.96;

function makeGateLeaf(isLeft) {
  const pivot = new THREE.Group();
  const dir = isLeft ? 1 : -1;
  pivot.position.set(isLeft ? CAD.gateX1 + 0.22 : CAD.gateX2 - 0.22, 0, zN);
  // Outer frame
  addBox(pivot, leafW, 0.08, 0.06, matDarkSteel, dir * leafW / 2, leafH, 0);
  addBox(pivot, leafW, 0.08, 0.06, matDarkSteel, dir * leafW / 2, 0.12, 0);
  addBox(pivot, 0.08, leafH - 0.08, 0.06, matDarkSteel, dir * 0.04, leafH / 2 + 0.06, 0);
  addBox(pivot, 0.08, leafH - 0.08, 0.06, matDarkSteel, dir * (leafW - 0.04), leafH / 2 + 0.06, 0);
  // Horizontal modern slats
  const slatCount = 11;
  for (let i = 0; i < slatCount; i++) {
    const sy = 0.26 + i * ((leafH - 0.38) / (slatCount - 1));
    addBox(pivot, leafW - 0.12, 0.09, 0.032, matDarkSteel, dir * leafW / 2, sy, 0);
  }
  gateGroup.add(pivot);
  return pivot;
}
const gateLeftPivot = makeGateLeaf(true);
const gateRightPivot = makeGateLeaf(false);

/* ============================================================================
 * 8B. CARPORT (MÁI CHE FORD RANGER RAPTOR & XE MÁY — 6.20m × 5.00m, GÓC ĐÔNG-BẮC)
 * Open West entrance (4.70m clear span) aligns directly with cổng lớn driveway.
 * ==========================================================================*/
const carportGroup = new THREE.Group();
carportGroup.name = 'MaiCheXe_6_2x5_0m_Raptor';
exportGroup.add(carportGroup);

const cpX1 = 1.10, cpX2 = 7.30;
const cpZ1 = -9.55, cpZ2 = -4.55;
const cpW = cpX2 - cpX1; // 6.20m
const cpD = cpZ2 - cpZ1; // 5.00m
const cpCX = (cpX1 + cpX2) / 2; // 4.20m
const cpCZ = (cpZ1 + cpZ2) / 2; // -7.05m
const cpYWest = 3.10; // taller entrance clearing Raptor 1.93m easily
const cpYEast = 2.75; // slopes gently toward East fence
const cpBeamH = 0.16;

function cpTopY(x) {
  return cpYWest + (cpYEast - cpYWest) * ((x - cpX1) / cpW);
}

// 4 dark steel square columns with base plates
const cpCols = [
  [cpX1 + 0.18, cpZ1 + 0.18],
  [cpX2 - 0.18, cpZ1 + 0.18],
  [cpX1 + 0.18, cpZ2 - 0.18],
  [cpX2 - 0.18, cpZ2 - 0.18]
];
for (const [cx, cz] of cpCols) {
  const ch = cpTopY(cx) - cpBeamH;
  addBox(carportGroup, 0.14, ch, 0.14, matDarkSteel, cx, ch / 2, cz);
  addBox(carportGroup, 0.24, 0.035, 0.24, matDarkSteel, cx, 0.0175, cz);
}

// Sloped perimeter steel fascia frame
const cpSlopeLen = Math.hypot(cpW, cpYWest - cpYEast);
const cpAngleZ = -Math.atan2(cpYWest - cpYEast, cpW); // slopes down toward +X
const cpFrame = new THREE.Group();
cpFrame.position.set(cpCX, (cpYWest + cpYEast) / 2 - cpBeamH / 2, cpCZ);
cpFrame.rotation.z = cpAngleZ;
carportGroup.add(cpFrame);

// Outer beams
addBox(cpFrame, cpSlopeLen, cpBeamH, 0.12, matDarkSteel, 0, 0, -cpD / 2 + 0.06);
addBox(cpFrame, cpSlopeLen, cpBeamH, 0.12, matDarkSteel, 0, 0,  cpD / 2 - 0.06);
addBox(cpFrame, 0.14, cpBeamH, cpD, matDarkSteel, -cpSlopeLen / 2 + 0.07, 0, 0);
addBox(cpFrame, 0.14, cpBeamH, cpD, matDarkSteel,  cpSlopeLen / 2 - 0.07, 0, 0);

// Steel purlins (running N-S across width)
for (let i = 1; i <= 5; i++) {
  const px = -cpSlopeLen / 2 + (cpSlopeLen * i) / 6;
  addBox(cpFrame, 0.06, 0.09, cpD - 0.20, matDarkSteel, px, 0.02, 0);
}
// Central longitudinal ridge beam
addBox(cpFrame, cpSlopeLen - 0.20, 0.09, 0.07, matDarkSteel, 0, -0.02, 0);

// Dark-tinted semi-translucent polycarbonate canopy sheet
const matPolyRoof = new THREE.MeshPhysicalMaterial({
  color: '#2c3e50',
  roughness: 0.16,
  metalness: 0.15,
  transparent: true,
  opacity: 0.72,
  clearcoat: 0.9,
  clearcoatRoughness: 0.1
});
const cpSheet = new THREE.Mesh(
  new THREE.BoxGeometry(cpSlopeLen + 0.08, 0.03, cpD + 0.08),
  matPolyRoof
);
cpSheet.position.set(0, cpBeamH / 2 + 0.015, 0);
cpSheet.castShadow = false;
cpSheet.receiveShadow = true;
cpFrame.add(cpSheet);

// 2 warm LED ceiling downlights under carport
for (const lz of [-1.25, 1.25]) {
  const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), matDarkSteel);
  fixture.position.set(0, -cpBeamH / 2 - 0.01, lz);
  cpFrame.add(fixture);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 16), matSconceGlow);
  lens.position.set(0, -cpBeamH / 2 - 0.025, lz);
  cpFrame.add(lens);
  const pt = new THREE.PointLight('#ffd28a', 0.35, 7.5, 2);
  pt.position.set(cpCX, cpTopY(cpCX) - 0.38, cpCZ + lz);
  carportGroup.add(pt);
  warmPointLights.push(pt);
}

// Black Ford Ranger Raptor (5.36m × 2.03m body / 2.21m mirrors × 1.93m tall)
// Parked facing East (+X) along the straight extension of the North driveway.
const carGroup = new THREE.Group();
carGroup.name = 'FordRangerRaptor_Den';
carGroup.position.set(4.35, 0, -7.85);
carportGroup.add(carGroup);

const matRaptorBlack = new THREE.MeshPhysicalMaterial({
  color: '#111317',
  roughness: 0.22,
  metalness: 0.72,
  clearcoat: 0.92,
  clearcoatRoughness: 0.12
});
const matRaptorMatte = new THREE.MeshStandardMaterial({ color: '#1b1e23', roughness: 0.78, metalness: 0.22 });
const matCarGlass    = new THREE.MeshStandardMaterial({ color: '#0f1722', roughness: 0.06, metalness: 0.78 });
const matBashPlate   = new THREE.MeshStandardMaterial({ color: '#8b939c', roughness: 0.42, metalness: 0.72 });
const matTire        = new THREE.MeshStandardMaterial({ color: '#191b1f', roughness: 0.92 });
const matRim         = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.35, metalness: 0.75 });
const matHeadlight   = new THREE.MeshStandardMaterial({ color: '#fff8e1', emissive: '#ffefc2', emissiveIntensity: 0.65 });
const matAmberLED    = new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#f97316', emissiveIntensity: 1.4 });
const matTaillight   = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.75 });

// High ground-clearance chassis & matte-black lower skid trim
addBox(carGroup, 5.20, 0.22, 1.92, matRaptorMatte, 0, 0.50, 0);
// Heavy-duty front off-road bumper (+X front) & silver bash plate
addBox(carGroup, 0.26, 0.34, 2.04, matRaptorMatte, 2.58, 0.64, 0);
const bash = addBox(carGroup, 0.30, 0.24, 1.18, matBashPlate, 2.48, 0.46, 0);
bash.rotation.z = 0.42;
// Rear bumper (-X rear)
addBox(carGroup, 0.24, 0.28, 2.02, matRaptorMatte, -2.58, 0.62, 0);

// Sculpted glossy black front hood & engine bay
addBox(carGroup, 1.72, 0.62, 1.98, matRaptorBlack, 1.74, 0.90, 0);
// Hood vent / power dome
addBox(carGroup, 0.96, 0.08, 0.92, matRaptorBlack, 1.62, 1.24, 0);
addBox(carGroup, 0.28, 0.03, 0.56, matRaptorMatte, 1.72, 1.28, 0);

// Double-cab 4-door cabin
addBox(carGroup, 2.06, 0.64, 1.98, matRaptorBlack, -0.05, 0.91, 0); // doors/lower cab
addBox(carGroup, 1.96, 0.66, 1.76, matRaptorBlack, -0.10, 1.56, 0); // upper cab shell (top ~1.89m)
addBox(carGroup, 1.80, 0.48, 1.79, matCarGlass,    -0.08, 1.52, 0); // dark-tinted side glass
// Windshield & rear cab glass
const windshield = addBox(carGroup, 0.78, 0.07, 1.68, matCarGlass, 0.92, 1.48, 0);
windshield.rotation.z = -0.68;
addBox(carGroup, 0.06, 0.46, 1.64, matCarGlass, -1.07, 1.52, 0);
// Side steps / rock sliders
addBox(carGroup, 2.25, 0.08, 0.20, matRaptorMatte, -0.02, 0.44, -1.04);
addBox(carGroup, 2.25, 0.08, 0.20, matRaptorMatte, -0.02, 0.44,  1.04);
// Wide side mirrors (total width ~2.21m!)
addBox(carGroup, 0.20, 0.16, 0.20, matRaptorBlack, 0.62, 1.24, -1.05);
addBox(carGroup, 0.20, 0.16, 0.20, matRaptorBlack, 0.62, 1.24,  1.05);

// Open pickup cargo bed (thùng bán tải, rear section)
addBox(carGroup, 1.54, 0.14, 1.96, matRaptorMatte, -1.86, 0.66, 0); // bed floor
addBox(carGroup, 1.56, 0.54, 0.14, matRaptorBlack, -1.86, 0.96, -0.92); // left bed wall
addBox(carGroup, 1.56, 0.54, 0.14, matRaptorBlack, -1.86, 0.96,  0.92); // right bed wall
addBox(carGroup, 0.14, 0.54, 1.98, matRaptorBlack, -2.58, 0.96, 0); // tailgate
// Matte-black Raptor sports bar on cargo bed
for (const sz of [-0.82, 0.82]) {
  const barTop = addBox(carGroup, 0.72, 0.08, 0.08, matRaptorMatte, -1.45, 1.72, sz);
  const barLeg = addBox(carGroup, 0.09, 0.62, 0.08, matRaptorMatte, -1.78, 1.44, sz);
  barLeg.rotation.z = 0.45;
  addBox(carGroup, 0.09, 0.55, 0.08, matRaptorMatte, -1.14, 1.48, sz);
}

// Wide matte-black off-road fender flares over wheel arches
for (const wx of [-1.62, 1.66]) {
  for (const wz of [-1.02, 1.02]) {
    addBox(carGroup, 0.98, 0.18, 0.14, matRaptorMatte, wx, 0.88, wz);
  }
}

// Signature Raptor front grille + 3 amber marker lights + C-clamp LED headlights
addBox(carGroup, 0.08, 0.38, 1.40, matRaptorMatte, 2.60, 0.98, 0);
for (const az of [-0.30, 0.0, 0.30]) {
  addBox(carGroup, 0.06, 0.045, 0.12, matAmberLED, 2.64, 1.12, az);
}
for (const hz of [-0.76, 0.76]) {
  addBox(carGroup, 0.08, 0.24, 0.28, matHeadlight, 2.60, 0.98, hz);
  addBox(carGroup, 0.06, 0.28, 0.06, matAmberLED,  2.63, 0.98, hz + (hz > 0 ? 0.14 : -0.14));
}
// Vertical red LED taillights
addBox(carGroup, 0.06, 0.34, 0.18, matTaillight, -2.65, 0.98, -0.82);
addBox(carGroup, 0.06, 0.34, 0.18, matTaillight, -2.65, 0.98,  0.82);
// Subtle roof shark-fin antenna (reaches ~1.93m)
addBox(carGroup, 0.16, 0.09, 0.07, matRaptorBlack, -0.78, 1.91, 0);

// 4 chunky 33-inch off-road tires (radius 0.42m, width 0.30m) with matte-black rims
for (const wx of [-1.62, 1.66]) {
  for (const wz of [-0.94, 0.94]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.30, 20), matTire);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, 0.42, wz);
    tire.castShadow = true;
    carGroup.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.315, 14), matRim);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, 0.42, wz);
    carGroup.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.33, 10), matBashPlate);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.42, wz);
    carGroup.add(hub);
  }
}

// Helper for stylized scooter / motorbike (1.85m x 0.68m x 1.10m)
function addMotorbike(parent, x, z, bodyColor) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const matBike = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.4 });
  // Wheels
  for (const wx of [-0.62, 0.62]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14), matTire);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.24, 0);
    w.castShadow = true;
    g.add(w);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 10), matRim);
    r.rotation.x = Math.PI / 2;
    r.position.set(wx, 0.24, 0);
    g.add(r);
  }
  // Chassis, floorboard & seat
  addBox(g, 0.82, 0.12, 0.36, matDarkSteel, -0.05, 0.34, 0);
  addBox(g, 0.78, 0.28, 0.38, matBike, -0.34, 0.56, 0);
  addBox(g, 0.74, 0.10, 0.30, matTire, -0.32, 0.74, 0); // seat
  // Front leg shield & steering column
  const shield = addBox(g, 0.24, 0.62, 0.36, matBike, 0.42, 0.60, 0);
  shield.rotation.z = 0.22;
  addBox(g, 0.12, 0.14, 0.66, matDarkSteel, 0.36, 0.98, 0); // handlebar
  addBox(g, 0.08, 0.09, 0.16, matHeadlight, 0.54, 0.84, 0); // headlight
  // Side mirrors
  addBox(g, 0.05, 0.12, 0.09, matDarkSteel, 0.38, 1.12, -0.28);
  addBox(g, 0.05, 0.12, 0.09, matDarkSteel, 0.38, 1.12,  0.28);
  parent.add(g);
}

// 2 motorbikes parked neatly East in the South bay so Raptor driver door & entry apron stay wide open
addMotorbike(carportGroup, 5.65, -5.85, '#b91c1c');
addMotorbike(carportGroup, 5.65, -5.05, '#1d4ed8');

/* ============================================================================
 * 8C. OUTDOOR RELAXATION ZONE (KHÔNG GIAN THƯ GIÃN — GÓC TÂY-NAM)
 * Sàn gỗ nhựa 5.80m×4.20m + Giàn lam pergola + Sofa ngoài trời + Hồ cá 2.40m×3.40m
 * ==========================================================================*/
const loungeGroup = new THREE.Group();
loungeGroup.name = 'KhongGianThuGian';
exportGroup.add(loungeGroup);

const lgX1 = -6.70, lgX2 = -0.90;
const lgZ1 =  4.95, lgZ2 =  9.15;
const lgW = lgX2 - lgX1; // 5.80m
const lgD = lgZ2 - lgZ1; // 4.20m
const lgCX = (lgX1 + lgX2) / 2; // -3.80m
const lgCZ = (lgZ1 + lgZ2) / 2; //  7.05m
const deckH = 0.14;

const matWoodDeck = new THREE.MeshStandardMaterial({
  map: createWoodDeckTexture(2.8, 2.2),
  roughness: 0.72,
  metalness: 0.04
});
const matWoodLouver = new THREE.MeshStandardMaterial({
  color: '#8f5f3b',
  roughness: 0.65,
  metalness: 0.04
});
const matCushion = new THREE.MeshStandardMaterial({ color: '#ece7dc', roughness: 0.92 });
const matPillowWarm = new THREE.MeshStandardMaterial({ color: '#c47b47', roughness: 0.9 });
const matPillowSage = new THREE.MeshStandardMaterial({ color: '#5f7d68', roughness: 0.9 });
const matWater = new THREE.MeshPhysicalMaterial({
  color: '#1e8aa8',
  roughness: 0.08,
  metalness: 0.12,
  transparent: true,
  opacity: 0.68,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05
});

// WPC wood deck with dark perimeter trim
addBox(loungeGroup, lgW + 0.08, deckH - 0.02, lgD + 0.08, matDarkSteel, lgCX, (deckH - 0.02) / 2, lgCZ);
addBox(loungeGroup, lgW, deckH, lgD, matWoodDeck, lgCX, deckH / 2 + 0.004, lgCZ, 'SanGoNhua');

// Steel & wood-slat pergola on West side of deck (4.00m x 3.40m, height 2.75m)
const pgX1 = -6.50, pgX2 = -2.50;
const pgZ1 =  5.35, pgZ2 =  8.75;
const pgW = pgX2 - pgX1; // 4.00m
const pgD = pgZ2 - pgZ1; // 3.40m
const pgCX = (pgX1 + pgX2) / 2; // -4.50m
const pgCZ = (pgZ1 + pgZ2) / 2; //  7.05m
const pgTopY = 2.75;
const pgBeamH = 0.15;
const pgColH = pgTopY - pgBeamH - deckH;

for (const [cx, cz] of [[pgX1 + 0.08, pgZ1 + 0.08], [pgX2 - 0.08, pgZ1 + 0.08], [pgX1 + 0.08, pgZ2 - 0.08], [pgX2 - 0.08, pgZ2 - 0.08]]) {
  addBox(loungeGroup, 0.12, pgColH, 0.12, matDarkSteel, cx, deckH + pgColH / 2, cz);
  addBox(loungeGroup, 0.20, 0.025, 0.20, matDarkSteel, cx, deckH + 0.0125, cz);
}
// Perimeter steel beams
addBox(loungeGroup, pgW, pgBeamH, 0.12, matDarkSteel, pgCX, pgTopY - pgBeamH / 2, pgZ1 + 0.06);
addBox(loungeGroup, pgW, pgBeamH, 0.12, matDarkSteel, pgCX, pgTopY - pgBeamH / 2, pgZ2 - 0.06);
addBox(loungeGroup, 0.12, pgBeamH, pgD, matDarkSteel, pgX1 + 0.06, pgTopY - pgBeamH / 2, pgCZ);
addBox(loungeGroup, 0.12, pgBeamH, pgD, matDarkSteel, pgX2 - 0.06, pgTopY - pgBeamH / 2, pgCZ);
// 13 warm wood-slat roof louvers casting crisp striped shadows
const louverCount = 13;
for (let i = 0; i < louverCount; i++) {
  const lx = pgX1 + 0.24 + i * ((pgW - 0.48) / (louverCount - 1));
  addBox(loungeGroup, 0.08, 0.10, pgD - 0.20, matWoodLouver, lx, pgTopY - 0.075, pgCZ);
}
// 2 warm pendant lights under pergola (wired to Sunset mode)
for (const px of [-5.25, -3.75]) {
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), matDarkSteel);
  cord.position.set(px, pgTopY - 0.20, pgCZ);
  loungeGroup.add(cord);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.14, 14), matDarkSteel);
  shade.position.set(px, pgTopY - 0.34, pgCZ);
  loungeGroup.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), matSconceGlow);
  bulb.position.set(px, pgTopY - 0.40, pgCZ);
  loungeGroup.add(bulb);
  const lp = new THREE.PointLight('#ffca7a', 0.4, 7.0, 2);
  lp.position.set(px, pgTopY - 0.48, pgCZ);
  loungeGroup.add(lp);
  warmPointLights.push(lp);
}

// L-shaped outdoor sofa on deck under pergola
const sofaY = deckH;
// Main bench along South side (z = 8.05)
addBox(loungeGroup, 2.55, 0.26, 0.82, matDarkSteel, -4.75, sofaY + 0.13, 8.05);
addBox(loungeGroup, 2.48, 0.15, 0.74, matCushion,   -4.75, sofaY + 0.33, 8.02);
addBox(loungeGroup, 2.55, 0.44, 0.14, matDarkSteel, -4.75, sofaY + 0.48, 8.40);
addBox(loungeGroup, 2.46, 0.36, 0.15, matCushion,   -4.75, sofaY + 0.52, 8.26);
// Return chaise along West side (x = -5.92)
addBox(loungeGroup, 0.82, 0.26, 1.48, matDarkSteel, -5.92, sofaY + 0.13, 6.90);
addBox(loungeGroup, 0.74, 0.15, 1.42, matCushion,   -5.89, sofaY + 0.33, 6.90);
addBox(loungeGroup, 0.14, 0.44, 1.48, matDarkSteel, -6.26, sofaY + 0.48, 6.90);
addBox(loungeGroup, 0.15, 0.36, 1.38, matCushion,   -6.12, sofaY + 0.52, 6.90);
// 3 accent throw pillows
addBox(loungeGroup, 0.38, 0.32, 0.12, matPillowWarm, -5.45, sofaY + 0.56, 8.12);
addBox(loungeGroup, 0.38, 0.32, 0.12, matPillowSage, -4.20, sofaY + 0.56, 8.12);
const pill3 = addBox(loungeGroup, 0.12, 0.32, 0.38, matPillowWarm, -5.98, sofaY + 0.56, 6.65);
pill3.rotation.y = 0.12;

// Low coffee table with ceramic tea tray & teacups
addBox(loungeGroup, 1.15, 0.06, 0.68, matWoodLouver, -4.35, sofaY + 0.38, 6.75);
for (const [tx, tz] of [[-4.85, 6.48], [-3.85, 6.48], [-4.85, 7.02], [-3.85, 7.02]]) {
  addBox(loungeGroup, 0.05, 0.36, 0.05, matDarkSteel, tx, sofaY + 0.18, tz);
}
addBox(loungeGroup, 0.42, 0.025, 0.28, matPotWhite, -4.35, sofaY + 0.42, 6.75);
const teapot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.11, 12), matPotClay);
teapot.position.set(-4.42, sofaY + 0.48, 6.75);
loungeGroup.add(teapot);
for (const cz of [6.68, 6.82]) {
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.05, 10), matPotWhite);
  cup.position.set(-4.26, sofaY + 0.455, cz);
  loungeGroup.add(cup);
}

// 2 modern outdoor lounge armchairs on the open East side of deck
function addLoungeChair(x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, sofaY, z);
  g.rotation.y = rotY;
  addBox(g, 0.64, 0.06, 0.62, matDarkSteel, 0, 0.30, 0);
  addBox(g, 0.58, 0.10, 0.56, matCushion, 0, 0.37, 0);
  addBox(g, 0.64, 0.36, 0.06, matDarkSteel, 0, 0.50, -0.28);
  addBox(g, 0.56, 0.28, 0.10, matCushion, 0, 0.52, -0.21);
  addBox(g, 0.05, 0.46, 0.58, matDarkSteel, -0.30, 0.25, 0);
  addBox(g, 0.05, 0.46, 0.58, matDarkSteel,  0.30, 0.25, 0);
  loungeGroup.add(g);
}
addLoungeChair(-1.68, 6.08, -Math.PI * 0.68);
addLoungeChair(-1.68, 7.92, -Math.PI * 0.32);

// Mini Koi Pond / Reflecting Water Feature (2.40m x 3.40m) immediately East of deck
const pondX1 = -0.85, pondX2 = 1.55;
const pondZ1 =  5.45, pondZ2 = 8.85;
const pondW = pondX2 - pondX1; // 2.40m
const pondD = pondZ2 - pondZ1; // 3.40m
const pondCX = (pondX1 + pondX2) / 2; // 0.35m
const pondCZ = (pondZ1 + pondZ2) / 2; // 7.15m
const pondH = 0.32;
const pondRim = 0.18;

// Raised granite coping walls
addBox(loungeGroup, pondW, pondH, pondRim, matGraniteStep, pondCX, pondH / 2, pondZ1 + pondRim / 2);
addBox(loungeGroup, pondW, pondH, pondRim, matGraniteStep, pondCX, pondH / 2, pondZ2 - pondRim / 2);
addBox(loungeGroup, pondRim, pondH, pondD - pondRim * 2, matGraniteStep, pondX1 + pondRim / 2, pondH / 2, pondCZ);
addBox(loungeGroup, pondRim, pondH, pondD - pondRim * 2, matGraniteStep, pondX2 - pondRim / 2, pondH / 2, pondCZ);
// Dark basin bottom
addBox(loungeGroup, pondW - pondRim * 2, 0.05, pondD - pondRim * 2, matDarkSteel, pondCX, 0.025, pondCZ);
// Translucent turquoise water plane
const waterMesh = new THREE.Mesh(
  new THREE.BoxGeometry(pondW - pondRim * 2, 0.02, pondD - pondRim * 2),
  matWater
);
waterMesh.position.set(pondCX, 0.25, pondCZ);
waterMesh.castShadow = false;
waterMesh.receiveShadow = true;
loungeGroup.add(waterMesh);
// River stones inside pond
const matStone = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.85 });
for (const [sx, sz, sr] of [[0.72, 6.12, 0.19], [0.55, 8.20, 0.16], [-0.25, 7.65, 0.14]]) {
  const st = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), matStone);
  st.scale.set(1.3, 0.65, 1.0);
  st.position.set(sx, 0.12, sz);
  loungeGroup.add(st);
}
// 4 stylized orange/white koi fish silhouettes beneath water surface
const koiDefs = [
  [0.10, 6.35, 0.4, '#f97316'],
  [0.52, 6.95, 2.2, '#f8fafc'],
  [0.18, 7.75, -0.9, '#ea580c'],
  [0.72, 7.55, 1.5, '#fb923c']
];
for (const [kx, kz, kr, col] of koiDefs) {
  const koi = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 6),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
  );
  koi.scale.set(2.2, 0.45, 0.85);
  koi.rotation.y = kr;
  koi.position.set(kx, 0.19, kz);
  loungeGroup.add(koi);
}
// 3 small green lily pads floating on water
for (const [lx, lz, lr] of [[-0.28, 6.10, 0.16], [0.88, 6.50, 0.14], [0.05, 8.35, 0.18]]) {
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.015, 12), matLeafMid);
  pad.position.set(lx, 0.265, lz);
  loungeGroup.add(pad);
}

// 3 flat dark granite stepping stones connecting house side door area to deck/pond
for (const [sx, sz] of [[1.25, 3.85], [0.15, 4.35], [-0.95, 4.75]]) {
  addBox(loungeGroup, 0.62, 0.055, 0.44, matGraniteStep, sx, 0.028, sz);
}

// Low planter box along the South-West back edge (kept under 0.72m so view is never blocked)
addBox(loungeGroup, 0.38, 0.36, 3.00, matDarkSteel, -6.96, 0.18, 7.05);
for (let i = 0; i < 6; i++) {
  const sz = 5.80 + i * 0.50;
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), i % 2 === 0 ? matLeafDark : matLeafMid);
  bush.scale.set(0.85, 0.82, 1.0);
  bush.position.set(-6.96, 0.48, sz);
  bush.castShadow = true;
  loungeGroup.add(bush);
}

/* ============================================================================
 * 9. EXTERIOR ENVIRONMENT (GRASS, ROAD, DISTANT HILLS, TREES)
 * ==========================================================================*/
const envGroup = new THREE.Group();
scene.add(envGroup);

const grassGround = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  new THREE.MeshStandardMaterial({ map: createGrassTexture(18, 18), roughness: 0.96 })
);
grassGround.rotation.x = -Math.PI / 2;
grassGround.position.y = -0.045;
grassGround.receiveShadow = true;
envGroup.add(grassGround);

// Exterior road running East-West right outside North wall & main gate
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(140, 6.2),
  new THREE.MeshStandardMaterial({ color: '#8e9296', roughness: 0.92 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, -0.03, zN - 3.6);
road.receiveShadow = true;
envGroup.add(road);

// Subtle driveway apron connecting road to main gate
const apron = new THREE.Mesh(
  new THREE.PlaneGeometry(CAD.gateWidth + 1.4, 1.8),
  matConcreteYard
);
apron.rotation.x = -Math.PI / 2;
apron.position.set(CAD.gateCenterX, -0.02, zN - 0.8);
apron.receiveShadow = true;
envGroup.add(apron);

// Stylized distant tropical hills
const hillMat = new THREE.MeshStandardMaterial({ color: '#587849', roughness: 0.98 });
const hillDefs = [
  [-28, -42, 24, 11],
  [ 14, -46, 30, 14],
  [ 42, -16, 22, 9],
  [ 34,  34, 28, 12],
  [-36,  24, 26, 10]
];
for (const [hx, hz, hr, hh] of hillDefs) {
  const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 12), hillMat);
  h.scale.set(1.4, hh / hr, 1.0);
  h.position.set(hx, -2.5, hz);
  envGroup.add(h);
}

// Exterior default trees removed; replaced below by custom orchardGroup (cà phê & sầu riêng) with toggle.

/* ============================================================================
 * 9B. ORCHARD (VƯỜN CÀ PHÊ & SẦU RIÊNG) — Inside perimeter + surrounding yard
 * Toggleable via #toggle-orchard, exported inside exportGroup (.GLB)
 * ==========================================================================*/
const orchardGroup = new THREE.Group();
orchardGroup.name = 'VuonCaPhe_SauRieng';
exportGroup.add(orchardGroup);

const matBarkCoffee = new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 0.94 });
const matBarkDurian = new THREE.MeshStandardMaterial({ color: '#4f3829', roughness: 0.96 });
const matSoil = new THREE.MeshStandardMaterial({ color: '#4e3928', roughness: 0.98 });
const matCoffeeLeafDark = new THREE.MeshStandardMaterial({ color: '#1f5327', roughness: 0.62 });
const matCoffeeLeafMid  = new THREE.MeshStandardMaterial({ color: '#2d6e35', roughness: 0.64 });
const matCoffeeCherry   = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.38 });
const matCoffeeBlossom  = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
const matDurianLeaf1    = new THREE.MeshStandardMaterial({ color: '#3b6a2c', roughness: 0.80 });
const matDurianLeaf2    = new THREE.MeshStandardMaterial({ color: '#4c7e35', roughness: 0.82 });
const matDurianLeaf3    = new THREE.MeshStandardMaterial({ color: '#2e5523', roughness: 0.84 });
const matDurianFruit    = new THREE.MeshStandardMaterial({ color: '#9ab03c', roughness: 0.78 });

function addSoilBed(parent, radius, insideYard) {
  if (insideYard) {
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.08, radius + 0.10, 0.09, 14), matFenceCap);
    curb.position.y = 0.045;
    curb.receiveShadow = true;
    parent.add(curb);
  }
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.03, insideYard ? 0.10 : 0.05, 14), matSoil);
  soil.position.y = insideYard ? 0.05 : 0.025;
  soil.receiveShadow = true;
  parent.add(soil);
}

/** Recognizable Vietnamese Coffee Tree (cây cà phê, ~2.0m tall with red cherries) */
function addCoffeeTree(x, z, scale = 1, insideYard = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = (x * 1.7 + z * 2.3) % (Math.PI * 2);
  addSoilBed(g, 0.42 * scale, insideYard);

  // Slim woody trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042 * scale, 0.068 * scale, 1.85 * scale, 8),
    matBarkCoffee
  );
  trunk.position.y = 0.92 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 4 tiered bushy dark-green foliage layers
  const tiers = [
    { y: 0.68, r: 0.64, h: 0.34, mat: matCoffeeLeafDark },
    { y: 1.06, r: 0.56, h: 0.32, mat: matCoffeeLeafMid  },
    { y: 1.42, r: 0.44, h: 0.30, mat: matCoffeeLeafDark },
    { y: 1.74, r: 0.28, h: 0.26, mat: matCoffeeLeafMid  }
  ];
  tiers.forEach((t, ti) => {
    const foli = new THREE.Mesh(new THREE.DodecahedronGeometry(t.r * scale, 1), t.mat);
    foli.scale.set(1.06, t.h / t.r, 1.02);
    foli.position.y = t.y * scale;
    foli.rotation.y = ti * 0.7;
    foli.castShadow = true;
    foli.receiveShadow = true;
    g.add(foli);

    // Bright red coffee cherry clusters around each tier edge
    const count = ti < 2 ? 7 : 4;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ti * 0.45;
      const rr = (t.r * 0.88) * scale;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.048 * scale, 6, 5), matCoffeeCherry);
      cherry.position.set(Math.cos(a) * rr, (t.y - 0.04) * scale, Math.sin(a) * rr);
      cherry.castShadow = false;
      g.add(cherry);
    }
    // Tiny white coffee blossom accent on middle tiers
    if (ti === 1 || ti === 2) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + ti * 1.1;
        const rr = (t.r * 0.90) * scale;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.036 * scale, 6, 5), matCoffeeBlossom);
        fl.position.set(Math.cos(a) * rr, (t.y + 0.05) * scale, Math.sin(a) * rr);
        fl.castShadow = false;
        g.add(fl);
      }
    }
  });
  orchardGroup.add(g);
}

/** Recognizable Durian Tree (cây sầu riêng, ~5.5-6.5m tall with hanging spiky fruits) */
function addDurianTree(x, z, scale = 1, insideYard = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = (x * 1.1 + z * 1.9) % (Math.PI * 2);
  addSoilBed(g, 0.72 * scale, insideYard);

  // Thick sturdy trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15 * scale, 0.25 * scale, 3.85 * scale, 10),
    matBarkDurian
  );
  trunk.position.y = 1.92 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 4 angled primary woody limbs + hanging durian fruits beneath them
  const branchAngles = [0.2, 1.8, 3.35, 4.95];
  branchAngles.forEach((ba, idx) => {
    const limbLen = (1.55 + (idx % 2) * 0.25) * scale;
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055 * scale, 0.095 * scale, limbLen, 7),
      matBarkDurian
    );
    const by = (2.55 + (idx % 2) * 0.35) * scale;
    limb.position.set(Math.cos(ba) * limbLen * 0.42, by, Math.sin(ba) * limbLen * 0.42);
    limb.rotation.z = -Math.cos(ba) * 1.05;
    limb.rotation.x =  Math.sin(ba) * 1.05;
    limb.castShadow = true;
    g.add(limb);

    // Hanging durian fruit suspended beneath each main branch
    const fruitDist = (0.72 + (idx % 2) * 0.22) * scale;
    const fx = Math.cos(ba) * fruitDist;
    const fz = Math.sin(ba) * fruitDist;
    const fy = (by - 0.34 * scale);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * scale, 0.015 * scale, 0.22 * scale, 5), matBarkDurian);
    stem.position.set(fx, fy + 0.22 * scale, fz);
    g.add(stem);

    const fruit = new THREE.Mesh(new THREE.IcosahedronGeometry(0.165 * scale, 0), matDurianFruit);
    fruit.scale.set(0.88, 1.18, 0.88);
    fruit.position.set(fx, fy, fz);
    fruit.castShadow = true;
    g.add(fruit);
  });

  // Extra 5th hanging durian fruit near inner crown
  const f5 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.155 * scale, 0), matDurianFruit);
  f5.scale.set(0.88, 1.18, 0.88);
  f5.position.set(-0.42 * scale, 2.38 * scale, 0.48 * scale);
  g.add(f5);

  // Broad tiered pyramidal olive-green canopy
  const lobes = [
    { x:  0.00, y: 4.10, z:  0.00, r: 1.55, sy: 0.78, mat: matDurianLeaf3 },
    { x:  0.95, y: 3.65, z:  0.40, r: 1.08, sy: 0.72, mat: matDurianLeaf1 },
    { x: -0.92, y: 3.72, z: -0.35, r: 1.12, sy: 0.72, mat: matDurianLeaf2 },
    { x:  0.15, y: 3.78, z: -0.95, r: 1.02, sy: 0.70, mat: matDurianLeaf1 },
    { x: -0.25, y: 3.70, z:  0.92, r: 1.06, sy: 0.72, mat: matDurianLeaf3 },
    { x:  0.00, y: 5.05, z:  0.00, r: 1.12, sy: 0.86, mat: matDurianLeaf2 },
    { x:  0.00, y: 5.75, z:  0.00, r: 0.68, sy: 0.90, mat: matDurianLeaf1 }
  ];
  for (const lb of lobes) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(lb.r * scale, 1), lb.mat);
    m.scale.set(1.0, lb.sy, 1.0);
    m.position.set(lb.x * scale, lb.y * scale, lb.z * scale);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  orchardGroup.add(g);
}

const matPepperPole     = new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.92 });
const matPepperLeaf1    = new THREE.MeshStandardMaterial({ color: '#1a4d22', roughness: 0.58 });
const matPepperLeaf2    = new THREE.MeshStandardMaterial({ color: '#25632e', roughness: 0.60 });
const matPepperCrown    = new THREE.MeshStandardMaterial({ color: '#2d7335', roughness: 0.62 });
const matPepperGreen    = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.45 });
const matPepperRed      = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42 });

/** Recognizable Vietnamese Black Pepper Vine on Pole (trụ hồ tiêu, ~3.4m tall) */
function addPepperVine(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = (x * 2.1 + z * 1.3) % (Math.PI * 2);
  addSoilBed(g, 0.38 * scale, false);

  // Concrete/wood support pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072 * scale, 0.088 * scale, 3.35 * scale, 8),
    matPepperPole
  );
  pole.position.y = 1.675 * scale;
  pole.castShadow = true;
  pole.receiveShadow = true;
  g.add(pole);

  // Dense cylindrical climbing foliage column wrapping the pole tightly
  const levels = 7;
  for (let i = 0; i < levels; i++) {
    const py = (0.50 + i * 0.42) * scale;
    const rad = (i === levels - 1 ? 0.38 : 0.34 + (i % 2) * 0.07) * scale;
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(rad, 1),
      i === levels - 1 ? matPepperCrown : (i % 2 === 0 ? matPepperLeaf1 : matPepperLeaf2)
    );
    foliage.scale.set(1.0, i === levels - 1 ? 1.15 : 0.88, 1.0);
    foliage.position.set(
      (i % 2 === 0 ? 0.03 : -0.03) * scale,
      py,
      (i % 3 === 0 ? 0.03 : -0.02) * scale
    );
    foliage.rotation.y = i * 0.85;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    g.add(foliage);

    // Small hanging green/red peppercorn clusters along the vine column
    if (i >= 1 && i <= 5) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + i * 0.9;
        const cluster = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018 * scale, 0.012 * scale, 0.14 * scale, 5),
          (i + k) % 3 === 0 ? matPepperRed : matPepperGreen
        );
        cluster.position.set(Math.cos(a) * (rad + 0.02 * scale), py - 0.06 * scale, Math.sin(a) * (rad + 0.02 * scale));
        cluster.castShadow = false;
        g.add(cluster);
      }
    }
  }
  orchardGroup.add(g);
}

// Inside khuôn viên is kept completely clean white concrete (no orchard trees inside the fence).
// Surrounding exterior plantation ONLY: West, East & South sides (North road & hero camera sightline stay clear).

// 1. Hồ tiêu (black pepper poles, 14 trụ) in neat rows outside East, South & SW fences
for (const [px, pz, ps] of [
  // East rows
  [ 9.8, -2.8, 1.00], [ 9.8,  0.4, 0.96], [ 9.8,  3.6, 1.04], [ 9.8,  6.8, 0.98],
  [12.6, -1.8, 1.02], [12.6,  5.4, 0.98], [12.6,  8.6, 1.00],
  // South rows
  [-5.6, 12.2, 1.00], [-2.8, 12.2, 1.04], [ 0.0, 12.2, 0.96], [ 2.8, 12.2, 1.02],
  [ 5.6, 14.8, 1.00], [-1.4, 14.8, 0.98],
  // South-West edge
  [-9.8,  4.8, 1.02]
]) {
  addPepperVine(px, pz, ps);
}

// 2. Cà phê (coffee trees with red cherries, 14 cây) in neat rows outside West, East & South fences
for (const [cx, cz, cs] of [
  // West/SW (keeping hero camera sightline z in [-4.5, +2.0] completely clear)
  [-9.5, -5.6, 1.00], [-9.5,  2.8, 1.05], [-9.5,  7.4, 1.02], [-9.5, 10.6, 0.98],
  // East
  [ 9.8, -5.8, 0.98], [ 9.8,  9.8, 1.04], [12.6, -4.2, 1.00], [12.6,  1.2, 1.05],
  // South
  [-7.8, 12.2, 0.98], [ 5.8, 12.2, 1.02], [ 8.6, 12.2, 1.00],
  [-4.6, 14.8, 1.04], [ 2.0, 14.8, 1.00], [ 8.8, 14.8, 0.98]
]) {
  addCoffeeTree(cx, cz, cs, false);
}

// 3. Sầu riêng (tall durian trees with hanging fruits, 8 cây) framing outer perimeter
for (const [dx, dz, ds] of [
  [-11.2, -7.4, 1.08], [-12.2,  6.2, 1.15], [-11.5, 13.8, 1.10],
  [ 11.8, -5.8, 1.12], [ 13.8,  2.2, 1.08], [ 12.2, 10.5, 1.12],
  [ -3.2, 16.5, 1.15], [  5.8, 16.2, 1.10]
]) {
  addDurianTree(dx, dz, ds, false);
}

/* ============================================================================
 * 10. CAD DIMENSION LINES & VIETNAMESE LABELS OVERLAY
 * ==========================================================================*/
const cadOverlay = new THREE.Group();
cadOverlay.name = 'CAD_Annotations';
scene.add(cadOverlay);

function addDimLine(p1, p2, text, color = '#facc15', offsetY = 0.22, labelOffset = new THREE.Vector3(0, 0.35, 0), depthTest = true, scaleH = 0.48) {
  const pts = [
    new THREE.Vector3(p1.x, p1.y + offsetY, p1.z),
    new THREE.Vector3(p2.x, p2.y + offsetY, p2.z)
  ];
  const mat = new THREE.LineBasicMaterial({ color, depthTest, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  line.renderOrder = depthTest ? 10 : 40;
  cadOverlay.add(line);

  // Endpoint ticks
  for (const pt of pts) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      new THREE.MeshBasicMaterial({ color, depthTest })
    );
    dot.position.copy(pt);
    dot.renderOrder = depthTest ? 11 : 41;
    cadOverlay.add(dot);
  }

  const mid = pts[0].clone().add(pts[1]).multiplyScalar(0.5).add(labelOffset);
  const sprite = createLabelSprite(text, 'rgba(15,23,42,0.88)', color, color, scaleH);
  sprite.position.copy(mid);
  cadOverlay.add(sprite);
}

const { frontRightA: cA, frontLeftB: cB, backLeftC: cC } = CAD.corners;
// 5.0m front width (raised cleanly above front eaves)
addDimLine(cA, cB, '5.00 m', '#facc15', 5.22, new THREE.Vector3(0, 0.42, 0), true, 0.48);
// 10.0m length along NE outer edge (offset cleanly outside wall)
const neOut = new THREE.Vector3(0.65, 0, -0.50);
addDimLine(
  cB.clone().add(neOut),
  cC.clone().add(neOut),
  '10.00 m',
  '#facc15',
  0.20,
  new THREE.Vector3(0.55, 0.35, -0.45),
  true,
  0.48
);
// 4.00m setback from front-left corner to North fence
addDimLine(cB, new THREE.Vector3(cB.x, 0, zN), '4.00 m', '#38bdf8', 0.20, new THREE.Vector3(0.85, 0.32, 0), true, 0.46);
// 5.10m vertical height at front corner
addDimLine(
  new THREE.Vector3(cA.x - 0.55, 0, cA.z + 0.45),
  new THREE.Vector3(cA.x - 0.55, CAD.houseMaxH, cA.z + 0.45),
  '5.10 m',
  '#4ade80',
  0,
  new THREE.Vector3(-0.92, 0, 0.2),
  true,
  0.46
);
// 3.71m main gate width (sits cleanly on the gate beam)
addDimLine(new THREE.Vector3(CAD.gateX1, 2.68, zN), new THREE.Vector3(CAD.gateX2, 2.68, zN), 'Cổng: 3.71m (lọt lòng 3.27m)', '#fb923c', 0, new THREE.Vector3(0, 0.38, 0), true, 0.38);

// Main door (cửa chính 4 cánh) dimension line & label across front facade
const doorL = new THREE.Vector3(-1.52, FH + 2.48, HL + 0.14)
  .applyAxisAngle(new THREE.Vector3(0, 1, 0), CAD.houseRotY)
  .add(CAD.houseCenter);
const doorR = new THREE.Vector3( 1.52, FH + 2.48, HL + 0.14)
  .applyAxisAngle(new THREE.Vector3(0, 1, 0), CAD.houseRotY)
  .add(CAD.houseCenter);
addDimLine(doorL, doorR, 'Cửa chính: 3.04×2.38m', '#38bdf8', 0, new THREE.Vector3(0, -0.82, 0), true, 0.38);

// Carport dimensions & label
addDimLine(new THREE.Vector3(cpX1, 3.22, cpZ2), new THREE.Vector3(cpX2, 2.88, cpZ2), '6.20 m', '#a78bfa', 0, new THREE.Vector3(0, 0.32, 0.2), true, 0.40);
addDimLine(new THREE.Vector3(cpX1, 3.22, cpZ1), new THREE.Vector3(cpX1, 3.22, cpZ2), '5.00 m', '#a78bfa', 0, new THREE.Vector3(-0.62, 0.25, 0), true, 0.40);
const lblCarport = createLabelSprite('mái che Raptor & xe máy', 'rgba(109,40,217,0.92)', '#ffffff', 'rgba(255,255,255,0.55)', 0.46);
lblCarport.position.set(cpCX, 3.68, cpCZ);
cadOverlay.add(lblCarport);

// Smooth dashed drive-in path curve for Ford Ranger Raptor (cổng lớn → chuồng xe)
const driveCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-4.91, 0.08, -12.60),
  new THREE.Vector3(-4.91, 0.08, -9.80),
  new THREE.Vector3(-4.25, 0.08, -8.52),
  new THREE.Vector3(-2.15, 0.08, -7.95),
  new THREE.Vector3( 0.40, 0.08, -7.85),
  new THREE.Vector3( 4.10, 0.08, -7.85)
]);
const drivePts = driveCurve.getPoints(64);
const driveLine = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints(drivePts),
  new THREE.LineDashedMaterial({ color: '#f59e0b', dashSize: 0.45, gapSize: 0.26, depthTest: true })
);
driveLine.computeLineDistances();
cadOverlay.add(driveLine);

// Direction arrowhead pointing East into the carport
const arrow = new THREE.Mesh(
  new THREE.ConeGeometry(0.18, 0.48, 10),
  new THREE.MeshBasicMaterial({ color: '#f59e0b' })
);
arrow.rotation.z = -Math.PI / 2;
arrow.position.set(1.20, 0.12, -7.85);
cadOverlay.add(arrow);

const lblDrive = createLabelSprite('lộ trình Raptor vào chuồng', 'rgba(217,119,6,0.92)', '#ffffff', 'rgba(255,255,255,0.55)', 0.36);
lblDrive.position.set(-1.75, 0.62, -8.55);
cadOverlay.add(lblDrive);

// Relaxation zone dimensions & labels
addDimLine(new THREE.Vector3(lgX1, 0.24, lgZ1 - 0.18), new THREE.Vector3(lgX2, 0.24, lgZ1 - 0.18), '5.80 m', '#10b981', 0, new THREE.Vector3(0, 0.28, -0.18), true, 0.40);
addDimLine(new THREE.Vector3(lgX1 - 0.22, 0.24, lgZ1), new THREE.Vector3(lgX1 - 0.22, 0.24, lgZ2), '4.20 m', '#10b981', 0, new THREE.Vector3(-0.55, 0.28, 0), true, 0.40);
const lblLounge = createLabelSprite('không gian thư giãn', 'rgba(16,185,129,0.92)', '#ffffff', 'rgba(255,255,255,0.55)', 0.48);
lblLounge.position.set(pgCX, 3.25, pgCZ);
cadOverlay.add(lblLounge);
const lblPond = createLabelSprite('hồ tiểu cảnh', 'rgba(14,116,144,0.92)', '#ffffff', 'rgba(255,255,255,0.55)', 0.40);
lblPond.position.set(pondCX, 0.95, pondCZ);
cadOverlay.add(lblPond);
// Yard outer dims (strictly depth-tested on the ground plane)
addDimLine(new THREE.Vector3(xL, 0, zS + 0.9), new THREE.Vector3(xR, 0, zS + 0.9), '15.04 m', '#e2e8f0', 0.14, new THREE.Vector3(0, 0.35, 0.25), true, 0.44);
addDimLine(new THREE.Vector3(xR + 0.9, 0, zN), new THREE.Vector3(xR + 0.9, 0, zS), '19.48 m', '#e2e8f0', 0.14, new THREE.Vector3(0.95, 0.35, 0), true, 0.44);

// Zone labels matching exact Vietnamese text in Drawing1.dwg
const lblGate = createLabelSprite('cổng lớn', 'rgba(234,88,12,0.92)', '#ffffff', 'rgba(255,255,255,0.55)', 0.54);
lblGate.position.set(CAD.gateCenterX, 4.15, zN - 0.1);
cadOverlay.add(lblGate);

const lblYard = createLabelSprite('khuôn viên', 'rgba(15,23,42,0.84)', '#e2e8f0', 'rgba(226,232,240,0.4)', 0.50);
lblYard.position.set(-5.3, 0.70, 2.0);
cadOverlay.add(lblYard);

const lblHouse = createLabelSprite('nhà chính (5×10×5.1m)', 'rgba(15,23,42,0.90)', '#ffffff', '#38bdf8', 0.58);
lblHouse.position.set(CAD.houseCenter.x + 0.2, 5.95, CAD.houseCenter.z + 0.2);
cadOverlay.add(lblHouse);

const lblFront = createLabelSprite('mặt tiền nhà', 'rgba(14,165,233,0.92)', '#ffffff', 'rgba(255,255,255,0.55)', 0.48);
lblFront.position.set(-3.3, 3.60, -3.9);
cadOverlay.add(lblFront);

/* ============================================================================
 * 11. CAMERA PRESETS & SMOOTH TRANSITIONS
 * ==========================================================================*/
// Helper to convert house-local coordinates to world space
function houseLocalToWorld(lx, ly, lz) {
  return new THREE.Vector3(lx, ly, lz)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), CAD.houseRotY)
    .add(CAD.houseCenter);
}

const VIEWS = {
  hero: {
    // Elevated 3/4 view matching reference photo (clears the perimeter fence cleanly!)
    pos: houseLocalToWorld(6.6, 3.85, 9.8),
    target: houseLocalToWorld(0.2, 2.0, 1.0)
  },
  gate: {
    pos: new THREE.Vector3(CAD.gateCenterX - 0.1, 2.25, zN - 4.8),
    target: new THREE.Vector3(-0.9, 2.15, -2.5)
  },
  plan: {
    // Exact CAD orientation: North up (-Z), West left (-X), gate top-left!
    pos: new THREE.Vector3(-1.2, 37.0, 0.05),
    target: new THREE.Vector3(-1.2, 0.0, 0.0)
  },
  aerial: {
    pos: new THREE.Vector3(-18.0, 16.5, -22.5),
    target: new THREE.Vector3(-1.5, 1.2, -0.5)
  },
  side: {
    pos: houseLocalToWorld(12.2, 2.4, 0.2),
    target: houseLocalToWorld(1.5, 2.1, -0.2)
  },
  carport: {
    pos: new THREE.Vector3(-5.2, 4.4, -7.5),
    target: new THREE.Vector3(4.2, 1.4, -7.2)
  },
  lounge: {
    // Completely open SE courtyard looking straight across the koi pond into the pergola & sofa
    pos: new THREE.Vector3(5.6, 3.35, 5.8),
    target: new THREE.Vector3(-2.6, 1.0, 7.5)
  }
};

// Apply initial camera view immediately
camera.position.copy(VIEWS.hero.pos);
controls.target.copy(VIEWS.hero.target);
controls.update();

let camAnim = null;
function goToView(key) {
  const v = VIEWS[key];
  if (!v) return;
  camAnim = {
    startPos: camera.position.clone(),
    endPos: v.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: v.target.clone(),
    t: 0
  };
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === key);
  });
}

const hudPanel = document.getElementById('hud-panel');
const btnPanelClose = document.getElementById('btn-panel-close');
const btnPanelOpen = document.getElementById('btn-panel-open');

function setPanelCollapsed(collapsed) {
  hudPanel.classList.toggle('collapsed', collapsed);
  btnPanelOpen.classList.toggle('hidden', !collapsed);
}

btnPanelClose.addEventListener('click', () => setPanelCollapsed(true));
btnPanelOpen.addEventListener('click', () => setPanelCollapsed(false));

// Auto-collapse control panel on phones so the 3D house opens full-screen
if (window.innerWidth <= 768) {
  setPanelCollapsed(true);
}

document.querySelectorAll('[data-view]').forEach(btn => {
  btn.addEventListener('click', () => {
    goToView(btn.dataset.view);
    if (window.innerWidth <= 768) setPanelCollapsed(true);
  });
});

/* ============================================================================
 * 12. UI TOGGLES & GLB EXPORT
 * ==========================================================================*/
document.getElementById('toggle-dims').addEventListener('change', e => {
  cadOverlay.visible = e.target.checked;
});

document.getElementById('toggle-roof').addEventListener('change', e => {
  roofGroup.visible = !e.target.checked;
});

document.getElementById('toggle-carport').addEventListener('change', e => {
  carportGroup.visible = e.target.checked;
});

document.getElementById('toggle-lounge').addEventListener('change', e => {
  loungeGroup.visible = e.target.checked;
});

document.getElementById('toggle-orchard').addEventListener('change', e => {
  orchardGroup.visible = e.target.checked;
});

let gateTargetOpen = 0;
document.getElementById('toggle-gate-open').addEventListener('change', e => {
  gateTargetOpen = e.target.checked ? 1 : 0;
});

document.getElementById('toggle-sunset').addEventListener('change', e => {
  const sunset = e.target.checked;
  paintSky(sunset ? 'sunset' : 'day');
  skyTex.needsUpdate = true;
  if (sunset) {
    scene.fog.color.set('#b87d68');
    scene.fog.near = 40;
    scene.fog.far = 120;
    sunLight.color.set('#ff9955');
    sunLight.intensity = 1.65;
    sunLight.position.set(-22, 6.5, 10);
    hemiLight.color.set('#9673a6');
    hemiLight.groundColor.set('#3d352e');
    hemiLight.intensity = 0.55;
    fillLight.intensity = 0.25;
    scene.environmentIntensity = 0.2;
    matSconceGlow.emissiveIntensity = 2.8;
    matInteriorGlow.emissiveIntensity = 1.9;
    warmPointLights.forEach(p => { p.intensity = 3.2; });
    renderer.toneMappingExposure = 1.15;
  } else {
    scene.fog.color.set('#d8e7f6');
    scene.fog.near = 45;
    scene.fog.far = 130;
    sunLight.color.set('#fff8eb');
    sunLight.intensity = 2.4;
    sunLight.position.set(-14, 22, 16);
    hemiLight.color.set('#dceeff');
    hemiLight.groundColor.set('#6b705c');
    hemiLight.intensity = 0.85;
    fillLight.intensity = 0.55;
    scene.environmentIntensity = 0.42;
    matSconceGlow.emissiveIntensity = 0.35;
    matInteriorGlow.emissiveIntensity = 0.12;
    warmPointLights.forEach(p => { p.intensity = 0.45; });
    renderer.toneMappingExposure = 1.08;
  }
});

// Export clean 3D GLB file (no sky dome, no sprite labels)
document.getElementById('btn-export-glb').addEventListener('click', () => {
  const statusEl = document.getElementById('export-status');
  statusEl.textContent = 'Đang xuất file nha-cap-4-3d.glb...';
  const exporter = new GLTFExporter();
  exporter.parse(
    exportGroup,
    result => {
      const blob = new Blob([result], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nha-cap-4-3d.glb';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      statusEl.textContent = `Đã tải xong nha-cap-4-3d.glb (${(blob.size / 1024 / 1024).toFixed(2)} MB)`;
    },
    err => {
      console.error('GLB export error:', err);
      statusEl.textContent = 'Lỗi khi xuất file GLB!';
    },
    { binary: true }
  );
});

/* ============================================================================
 * 13. RESIZE & ANIMATION LOOP
 * ==========================================================================*/
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let gateAnim = 0;
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 1.85);
    const e = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, e);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, e);
    if (camAnim.t >= 1) camAnim = null;
  }

  // Smooth gate swing inward (+Y toward courtyard)
  if (Math.abs(gateAnim - gateTargetOpen) > 0.001) {
    gateAnim += (gateTargetOpen - gateAnim) * Math.min(1, dt * 4.2);
    gateLeftPivot.rotation.y  =  gateAnim * (Math.PI * 0.48);
    gateRightPivot.rotation.y = -gateAnim * (Math.PI * 0.48);
  }

  controls.update();
  renderer.render(scene, camera);
}

// Hide loading overlay & begin
enableShadows(exportGroup, true, true);
// Disable shadow casting on glass panes, translucent canopy & water so interiors stay softly lit
exportGroup.traverse(c => {
  if (c.isMesh && (c.material === matGlass || c.material === matCurtain || c.material === matPolyRoof || c.material === matWater)) {
    c.castShadow = false;
  }
});
document.getElementById('loading').classList.add('hidden');
animate();
