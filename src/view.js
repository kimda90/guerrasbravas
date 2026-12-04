import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RULES, PLATFORMS, platformParts, platformRotation } from './config.js';

const C = {
  ink: '#24313d', soil: '#9e6241', cream: '#fff3d5', gold: '#ffcf54',
  skin: ['#d99b66', '#bd7c52', '#e1aa78', '#c58c62'],
};

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 1, ...options });
}

function mesh(parent, geometry, color, x = 0, y = 0, z = 0, options = {}) {
  const object = new THREE.Mesh(geometry, material(color, options));
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(parent, w, h, d, color, x = 0, y = 0, z = 0, options) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, options);
}

function cylinder(parent, top, bottom, height, color, x, y, z, segments = 6) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, segments), color, x, y, z);
}

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function disposeObject(object) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  object.traverse(child => {
    if (child.geometry) geometries.add(child.geometry);
    for (const mat of Array.isArray(child.material) ? child.material : [child.material]) {
      if (!mat) continue;
      materials.add(mat);
      if (mat.map) textures.add(mat.map);
    }
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(mat => mat.dispose());
  textures.forEach(texture => texture.dispose());
  object.removeFromParent();
}

// Bake the decorative city into one vertex-colored draw call.
function bakeScenery(group) {
  group.updateMatrixWorld(true);
  const parts = [];
  group.traverse(child => {
    if (!child.isMesh) return;
    const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    geometry.applyMatrix4(child.matrixWorld);
    geometry.deleteAttribute('uv');
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    const color = child.material.color;
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  });
  const geometry = mergeGeometries(parts, false);
  parts.forEach(part => part.dispose());
  disposeObject(group);
  const result = new THREE.Mesh(geometry, material('#ffffff', { vertexColors: true }));
  result.name = 'Barrio y estadio';
  return result;
}

// Keep each animated limb and prop to one draw call without sharing disposal ownership.
function batchGroup(group) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  const parts = [];
  group.traverse(child => {
    if (!child.isMesh) return;
    const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, child.matrixWorld));
    geometry.deleteAttribute('uv');
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) child.material.color.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  });
  const geometry = mergeGeometries(parts, false);
  parts.forEach(part => part.dispose());
  for (const child of [...group.children]) disposeObject(child);
  const result = new THREE.Mesh(geometry, material('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
  result.castShadow = true;
  result.receiveShadow = true;
  group.add(result);
  return group;
}

function triangle(color, radius = 0.17) {
  const shape = new THREE.Shape();
  shape.moveTo(-radius, radius * 0.7);
  shape.lineTo(radius, radius * 0.7);
  shape.lineTo(0, -radius);
  shape.closePath();
  return new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
}

/** Procedural visuals. Physics and turn state remain in the game module. */
export class GameView {
  constructor(container, { fastRendering = false } = {}) {
    this.container = container;
    this.fastRendering = fastRendering;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#b4c7cf', 118, 235);
    this.camera = new THREE.OrthographicCamera(-48, 48, 23, -23, 0.1, 280);
    this.camera.position.set(44, 12, 100);
    this.camera.lookAt(44, 12, 0);
    this.targetCenter = new THREE.Vector2(44, 12);
    this.targetZoom = 1;
    this.followingUnit = false;
    this.renderer = new THREE.WebGLRenderer({ antialias: !fastRendering, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(fastRendering ? 0.5 : Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !fastRendering;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute('aria-label', 'Campo de juego de Guerras Bravas');
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.clock = 0;
    this.effects = [];
    this.pickups = new Set();
    this._ray = new THREE.Raycaster();
    this._plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.8);
    this._point = new THREE.Vector3();
    this._dummy = new THREE.Object3D();
    this._rng = seeded(5703);

    this.createSky();
    this.createLights();
    this.createCity();
    this.createOverlays();
    this.createWater();
    this.resize();
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(container);
  }

  createSky() {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#83afcd');
    gradient.addColorStop(0.64, '#d5e0d8');
    gradient.addColorStop(1, '#efd5ae');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 16, 512);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = texture;
  }

  createLights() {
    this.scene.add(new THREE.HemisphereLight('#d5edff', '#836045', 2.6));
    const sun = new THREE.DirectionalLight('#fff0cc', 3.2);
    sun.position.set(-15, 65, 65);
    sun.target.position.set(44, 5, 0);
    sun.castShadow = !this.fastRendering;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 48, bottom: -38, near: 1, far: 200 });
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.08;
    this.scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#b8d4ed', 0.65);
    fill.position.set(100, 20, 15);
    this.scene.add(fill);
  }

  createCity() {
    const group = new THREE.Group();
    const random = seeded(1948);
    const farColors = ['#8c9caa', '#9aa6ae', '#a0a9af', '#9dacae'];
    for (let i = 0; i < 27; i++) {
      const x = -8 + i * 4;
      const height = 5 + random() * 12;
      box(group, 3.5 + random() * 2, height, 4, farColors[i % farColors.length], x, 7 + height / 2, -48 - random() * 8);
    }

    const colors = ['#c5ac98', '#a9b4b6', '#be9f8e', '#b6aa9b', '#bcb9ac', '#a5b3b5'];
    for (let i = 0; i < 18; i++) {
      const x = -4 + i * 5.7;
      const height = 5.3 + random() * 7;
      const width = 4.5 + random() * 1.5;
      const z = -24 - random() * 7;
      box(group, width, height, 4.4, colors[i % colors.length], x, 6.5 + height / 2, z);
      box(group, width + 0.3, 0.25, 4.6, '#d0bca7', x, 6.5 + height, z);
      const rows = Math.floor(height / 2.2);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 2; col++) {
          if (random() < 0.16) continue;
          box(group, 0.78, 1.12, 0.05, '#667886', x - width * 0.24 + col * width * 0.48, 8 + row * 2.15, z + 2.23);
          if (random() > 0.7) box(group, 0.75, 0.05, 0.12, '#c3b7a4', x - width * 0.24 + col * width * 0.48, 8 + row * 2.15, z + 2.28);
        }
      }
      if (i % 2 === 0) {
        const top = 6.5 + height;
        const tankX = x + 0.5;
        for (const dx of [-0.55, 0.55]) box(group, 0.13, 1.5, 0.13, '#7c8587', tankX + dx, top + 0.75, z);
        cylinder(group, 0.75, 0.8, 1.7, '#acb7b7', tankX, top + 2.2, z, 8);
        cylinder(group, 0.76, 0.76, 0.12, '#8f9d9f', tankX, top + 3.1, z, 8);
      }
      if (i % 3 === 1) {
        box(group, 0.08, 2.8, 0.08, '#78888f', x - 1, 7.9 + height, z);
        box(group, 1.5, 0.05, 0.05, '#78888f', x - 1, 9 + height, z);
      }
      if (i % 4 === 0) {
        box(group, 1.6, 0.85, 0.05, '#86b7cf', x + 0.5, 11.4, z + 2.3);
        box(group, 1.6, 0.28, 0.06, '#e3e5dc', x + 0.5, 11.4, z + 2.34);
      }
    }

    // The stadium is scenery. Its muted colors separate it from playable ground.
    const stadiumX = 67;
    box(group, 27, 4.2, 9, '#a8aca8', stadiumX, 11.5, -14);
    for (let tier = 0; tier < 8; tier++) {
      const y = 13.7 + tier * 0.65;
      const z = -13.2 - tier * 0.48;
      box(group, 26.5, 0.55, 1.1, tier % 3 === 0 ? '#c2ae6a' : '#7c95a6', stadiumX, y, z);
      for (const stripe of [-9, 0, 9]) box(group, 0.58, 0.58, 1.16, '#c7bda9', stadiumX + stripe, y, z + 0.02);
    }
    box(group, 27.5, 0.4, 1.5, '#c5c0ae', stadiumX, 19.1, -17);
    for (let i = 0; i < 10; i++) {
      box(group, 0.14, 2.6, 0.14, '#909e9e', stadiumX - 12.5 + i * 2.8, 20.2, -17);
    }
    box(group, 27, 0.12, 0.12, '#949f9e', stadiumX, 21.5, -17);
    for (const [x, height] of [[50, 26.2], [84, 27.5]]) {
      box(group, 0.28, height - 8, 0.3, '#7f9299', x, 8 + (height - 8) / 2, -17);
      for (let j = 0; j < 6; j++) {
        const brace = box(group, 1.8, 0.1, 0.12, '#889a9f', x, 10.8 + j * 2.45, -16.95);
        brace.rotation.z = j % 2 ? -0.86 : 0.86;
      }
      box(group, 3.9, 2.35, 0.4, '#677d87', x, height, -17);
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
        box(group, 0.45, 0.44, 0.07, '#fff1c3', x - 1.45 + col * 0.73, height - 0.7 + row * 0.7, -16.76);
      }
    }

    // Wall, fencing, and trees establish a continuous neighborhood behind the arena.
    box(group, 108, 2.7, 0.6, '#b6b9b1', 44, 8.4, -7);
    box(group, 108, 0.37, 0.7, '#7eabb9', 44, 9.1, -6.9);
    box(group, 108, 0.25, 0.82, '#d1c2a7', 44, 9.8, -7);
    for (let i = 0; i < 23; i++) {
      box(group, 0.27, 4, 0.35, '#a6aaa5', -8 + i * 4.8, 9, -6.85);
    }
    for (const x of [0, 23, 42, 48, 88]) {
      cylinder(group, 0.22, 0.35, 4, '#a48c68', x, 10, -9, 5);
      for (let i = 0; i < 5; i++) {
        const leaves = mesh(group, new THREE.IcosahedronGeometry(1.7 + random(), 0), i % 2 ? '#9baa70' : '#a8b67b', x + (random() - 0.5) * 3.2, 12 + random() * 2.5, -9 + (random() - 0.5));
        leaves.scale.y = 1.15;
      }
    }

    for (const [x, y, scale] of [[3, 29, 1.2], [28, 32, 1], [42, 27, 0.75], [74, 33, 1.5], [96, 28, 0.9]]) {
      for (let i = 0; i < 4; i++) {
        const cloud = mesh(group, new THREE.IcosahedronGeometry(1, 0), '#f1dfc4', x + i * 1.65 * scale, y + (i % 2) * 0.35, -65);
        cloud.scale.set(2.3 * scale, (0.5 + (i % 2) * 0.3) * scale, 0.8);
      }
    }
    this.scene.add(bakeScenery(group));
  }

  createOverlays() {
    const trajectoryGeometry = new THREE.BufferGeometry();
    trajectoryGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(512 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    trajectoryGeometry.setDrawRange(0, 0);
    this.trajectory = new THREE.Points(trajectoryGeometry, new THREE.PointsMaterial({ color: C.cream, size: 3.6, sizeAttenuation: false, depthTest: false }));
    this.trajectory.renderOrder = 20;
    this.trajectory.frustumCulled = false;
    this.scene.add(this.trajectory);
    this.aimCone = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, -0.5, 0, 1, 0.5, 0], 3)),
      new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
    this.aimCone.renderOrder = 19;
    this.aimCone.visible = false;
    this.aimCone.frustumCulled = false;
    this.scene.add(this.aimCone);
    const targetMaterial = new THREE.MeshBasicMaterial({ color: '#ffdc73', depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    this.aimTarget = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.35, 32), targetMaterial);
    this.aimTarget.add(ring);
    for (const [x, y, rotation] of [[0.44,0,0],[-0.44,0,0],[0,0.44,Math.PI/2],[0,-0.44,Math.PI/2]]) {
      const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.22,0.075), targetMaterial);
      tick.position.set(x,y,0); tick.rotation.z = rotation; this.aimTarget.add(tick);
    }
    this.aimTarget.traverse(child => { child.renderOrder = 22; });
    this.aimTarget.visible = false;
    this.scene.add(this.aimTarget);
    this.selection = new THREE.Mesh(new THREE.CircleGeometry(1, 96),
      new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthTest: true, depthWrite: false }));
    this.placementRange = new THREE.Mesh(new THREE.RingGeometry(0.984, 1.016, 96),
      new THREE.MeshBasicMaterial({ color: '#e9f5fb', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
    this.placementRange.visible = false;
    this.placementRange.renderOrder = 11;
    this.scene.add(this.placementRange);
    this.placementPreview = new THREE.Group();
    const previewMaterial = new THREE.MeshBasicMaterial({ color: '#98e6a4', transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
    this.placementPreview.userData.material = previewMaterial;
    for (let i = 0; i < 2; i++) {
      const part = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), previewMaterial);
      part.renderOrder = 12;
      this.placementPreview.add(part);
    }
    this.placementPreview.visible = false;
    this.scene.add(this.placementPreview);
    this.selection.renderOrder = 10;
    this.selection.visible = false;
    this.scene.add(this.selection);
  }

  createWater() {
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(180, 60), new THREE.MeshBasicMaterial({ color: '#416d80', transparent: true, opacity: 0.92 }));
    this.water.position.set(44, -38, 3.1);
    this.scene.add(this.water);
    const positions = new Float32Array(101 * 3);
    for (let i = 0; i <= 100; i++) {
      positions[i * 3] = -10 + i * 1.08;
      positions[i * 3 + 1] = -8;
      positions[i * 3 + 2] = 3.2;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.waterline = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#a5d0d3', transparent: true, opacity: 0.75 }));
    this.waterline.frustumCulled = false;
    this.scene.add(this.waterline);
    this.waterLevel = -8;
  }

  createUnit(team, index = 0) {
    const group = new THREE.Group();
    group.name = `Unidad ${team.short || team.name} ${index + 1}`;
    const rig = new THREE.Group();
    const width = index % 2 === 0 ? 1.08 : 0.94;
    rig.scale.x = width;
    group.add(rig);
    const body = new THREE.Group();
    rig.add(body);
    const skin = C.skin[index % C.skin.length];
    const pants = index % 3 === 1 ? '#45535a' : '#27343e';
    const legs = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.135, 0.55, 0);
      box(leg, 0.185, 0.36, 0.25, pants, 0, -0.16, 0);
      box(leg, 0.045, 0.35, 0.014, '#d8ded7', side * 0.065, -0.16, 0.135);
      box(leg, 0.29, 0.13, 0.39, '#e8e6da', 0.055, -0.46, 0.04);
      box(leg, 0.25, 0.1, 0.31, '#364753', 0.025, -0.365, 0.03);
      box(leg, 0.23, 0.035, 0.13, '#f8f4e4', 0.025, -0.325, 0.15);
      rig.add(leg);
      batchGroup(leg);
      legs.push(leg);
    }
    const torso = cylinder(body, 0.265, 0.24, 0.49, team.color, 0, 0.78, 0, 6);
    torso.rotation.y = Math.PI / 6;
    if (team.pattern === 'band') box(body, 0.48, 0.14, 0.035, team.accent, 0, 0.81, 0.235);
    if (team.pattern === 'sash') {
      const sash = box(body, 0.11, 0.57, 0.035, team.accent, 0, 0.78, 0.239);
      sash.rotation.z = -0.69;
    }
    if (team.pattern === 'halves') box(body, 0.24, 0.43, 0.035, team.accent, 0.117, 0.78, 0.239);
    if (team.pattern === 'stripes') for (const x of [-0.15, 0, 0.15]) box(body, 0.065, 0.43, 0.035, team.accent, x, 0.78, 0.239);
    cylinder(body, 0.085, 0.08, 0.14, skin, 0, 1.06, 0, 5);
    const arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.29, 0.98, 0);
      const sleeve = box(arm, 0.19, 0.21, 0.27, team.color, side * 0.025, -0.08, 0);
      sleeve.rotation.z = side * 0.19;
      const forearm = box(arm, 0.15, 0.28, 0.19, skin, side * 0.07, -0.26, 0.04);
      forearm.rotation.z = side * 0.15;
      box(arm, 0.2, 0.18, 0.22, skin, side * 0.09, -0.42, 0.09);
      arm.rotation.z = side * 0.13;
      rig.add(arm);
      batchGroup(arm);
      arms.push(arm);
    }
    const head = mesh(body, new THREE.DodecahedronGeometry(0.224, 0), skin, 0.035, 1.246, 0.018);
    head.scale.set(0.87, 0.94, 0.92);
    box(body, 0.12, 0.08, 0.1, skin, 0.205, 1.25, 0.11);
    box(body, 0.115, 0.035, 0.025, '#3f302a', 0.125, 1.18, 0.209);
    box(body, 0.058, 0.041, 0.025, '#fff2d6', 0.14, 1.29, 0.212);
    box(body, 0.025, 0.038, 0.029, '#282d2c', 0.16, 1.29, 0.227);
    const brow = box(body, 0.09, 0.033, 0.035, '#493e32', 0.13, 1.33, 0.217);
    brow.rotation.z = -0.14;
    cylinder(body, index % 2 ? 0.19 : 0.17, 0.23, 0.13, index % 3 === 2 ? '#434544' : team.color, 0.02, 1.433, 0, 6);
    if (index % 2 === 0) {
      const brim = box(body, 0.29, 0.04, 0.29, team.color, 0.12, 1.389, 0.16);
      brim.rotation.z = -0.06;
    } else cylinder(body, 0.265, 0.265, 0.045, team.color, 0.02, 1.38, 0, 6);
    batchGroup(body);

    const heldKind = ['chair', 'stick', 'bottle', 'flag'][index % 4];
    const held = this.createProp(heldKind, team.accent);
    held.scale.setScalar(heldKind === 'flag' ? 0.5 : 0.43);
    held.position.set(0.47, heldKind === 'flag' ? 0.94 : 0.66, 0.18);
    held.rotation.z = heldKind === 'flag' ? -0.12 : -0.16;
    rig.add(held);

    const bar = new THREE.Group();
    bar.position.set(0, 1.73, 0.5);
    box(bar, 1.22, 0.16, 0.035, '#24363b');
    const fill = box(bar, 1.08, 0.075, 0.015, '#aee587', 0, 0, 0.028);
    const teamDot = mesh(bar, new THREE.CircleGeometry(0.11, 6), team.accent, -0.75, 0, 0.03, { emissive: team.accent, emissiveIntensity: 0.25 });
    teamDot.material.side = THREE.DoubleSide;
    group.add(bar);
    const nameCanvas = document.createElement('canvas');
    nameCanvas.width = 256; nameCanvas.height = 64;
    const nameTexture = new THREE.CanvasTexture(nameCanvas);
    nameTexture.colorSpace = THREE.SRGBColorSpace;
    const nameLabel = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTexture, transparent: true, depthTest: false, depthWrite: false }));
    nameLabel.position.set(0, 2.06, 0.7);
    nameLabel.scale.set(2.35, 0.59, 1);
    nameLabel.renderOrder = 30;
    group.add(nameLabel);
    const marker = triangle(C.gold, 0.48);
    marker.position.set(0, 2.92, 0.6);
    marker.material.depthTest = false;
    marker.renderOrder = 31;
    group.add(marker);
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.64, 0.685, 12), new THREE.MeshBasicMaterial({ color: '#8ee3e0', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    aura.position.set(0, 0.78, 0.48);
    aura.scale.y = 1.15;
    aura.visible = false;
    group.add(aura);
    const effectDot = mesh(group, new THREE.OctahedronGeometry(0.11, 0), '#f5f1db', 1.4, 1.97, 0.5);
    effectDot.visible = false;
    const buffCanvas = document.createElement('canvas');
    buffCanvas.width = 320; buffCanvas.height = 72;
    const buffTexture = new THREE.CanvasTexture(buffCanvas);
    buffTexture.colorSpace = THREE.SRGBColorSpace;
    const buffLabel = new THREE.Sprite(new THREE.SpriteMaterial({ map: buffTexture, transparent: true, depthTest: false, depthWrite: false }));
    buffLabel.position.set(0, 2.49, 0.7);
    buffLabel.scale.set(3.6, 0.81, 1);
    buffLabel.renderOrder = 30;
    buffLabel.visible = false;
    group.add(buffLabel);
    group.userData = { rig, legs, arms, fill, bar, marker, aura, effectDot, width, held, heldKind, team,
      nameCanvas, nameTexture, nameLabel, displayedName: null,
      buffCanvas, buffTexture, buffLabel, displayedBuff: '' };
    group.position.z = 1.8;
    this.scene.add(group);
    return group;
  }

  updateUnit(group, state) {
    const data = group.userData;
    const time = state.time ?? this.clock;
    const walk = state.walking ? Math.sin(time * 15) : 0;
    group.position.set(state.x, state.y, 1.8);
    group.visible = state.health > 0;
    data.rig.scale.x = data.width * (state.facing < 0 ? -1 : 1);
    data.rig.position.y = state.walking ? Math.abs(walk) * 0.035 : Math.sin(time * 2 + state.x) * 0.009;
    data.legs[0].rotation.z = walk * 0.3;
    data.legs[1].rotation.z = -walk * 0.3;
    data.arms[0].rotation.z = -0.13 - walk * 0.1;
    data.arms[1].rotation.z = 0.13 + walk * 0.1;
    const health = THREE.MathUtils.clamp(state.health / RULES.maxHealth, 0, 1);
    data.fill.scale.x = Math.max(health, 0.001);
    data.fill.position.x = -(1 - health) * 0.54;
    data.fill.material.color.set(health > 0.55 ? '#b0e79a' : health > 0.25 ? '#ffd36a' : '#ef7465');
    data.marker.visible = Boolean(state.active);
    data.marker.position.y = (state.buff > 0 ? 3.48 : 2.92) + Math.sin(time * 4) * 0.08;
    if (data.displayedName !== state.name) {
      data.displayedName = state.name;
      const ctx = data.nameCanvas.getContext('2d');
      ctx.clearRect(0, 0, 256, 64);
      ctx.font = 'bold 42px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 7; ctx.strokeStyle = '#172c39'; ctx.fillStyle = '#fff3d5';
      ctx.strokeText(state.name || '', 128, 32); ctx.fillText(state.name || '', 128, 32);
      data.nameTexture.needsUpdate = true;
    }
    data.aura.visible = Boolean(state.shield > 0);
    const bonus = Math.round((state.buff || 0) * 100);
    const buffText = bonus ? `+${bonus}% ATK  +${bonus}% DEF` : '';
    data.buffLabel.visible = Boolean(buffText);
    if (data.displayedBuff !== buffText) {
      data.displayedBuff = buffText;
      const ctx = data.buffCanvas.getContext('2d');
      ctx.clearRect(0, 0, 320, 72);
      ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = '#172c39'; ctx.fillStyle = '#a9f2b5';
      ctx.strokeText(buffText, 160, 36); ctx.fillText(buffText, 160, 36);
      data.buffTexture.needsUpdate = true;
    }
    data.effectDot.visible = Boolean(state.effect);
    if (data.effectDot.visible) data.effectDot.material.color.set(state.effect === 'smoke' ? '#b7a4dc' : '#f9efcb');
    if (state.weapon) this.setHeldItem(group, state.weapon);
  }

  setHeldItem(group, kind) {
    const data = group.userData;
    if (data.heldKind === kind) return;
    this.remove(data.held);
    data.held = this.createProp(kind, data.team.accent);
    data.heldKind = kind;
    data.held.scale.setScalar(kind === 'flag' ? 0.5 : 0.43);
    data.held.position.set(0.47, kind === 'flag' ? 0.94 : 0.66, 0.18);
    data.held.rotation.z = -0.16;
    data.rig.add(data.held);
  }

  createPlatform(kind, color = C.gold, teamColor = '#20314b', pattern = 'band') {
    const group = new THREE.Group(), size = PLATFORMS[kind];
    if (kind === 'flag') {
      box(group, size.width, size.height, 0.28, '#a88753');
      const cloth = platformParts(kind)[1];
      box(group, cloth.width, cloth.height, 0.09, teamColor, cloth.x, cloth.y, 0.06);
      if (pattern === 'stripes') {
        for (const dx of [-0.46, 0, 0.46]) box(group, 0.18, cloth.height, 0.015, color, cloth.x + dx, cloth.y, 0.115);
      } else if (pattern === 'halves') {
        box(group, cloth.width / 2, cloth.height, 0.015, color, cloth.x + cloth.width / 4, cloth.y, 0.115);
      } else if (pattern === 'sash') {
        const sash = box(group, 0.22, 1.15, 0.015, color, cloth.x, cloth.y, 0.115);
        sash.rotation.z = -0.6;
      } else box(group, cloth.width, cloth.height * 0.3, 0.015, color, cloth.x, cloth.y, 0.115);
      box(group, 0.22, 0.12, 0.32, '#ece6cf', 0, size.height / 2 - 0.06, 0);
    } else {
      for (const x of [-0.64, 0.64]) box(group, 0.12, 1.2, 0.17, '#6a858c', x, 0, 0);
      for (const y of [-0.45, 0, 0.51]) box(group, 1.4, 0.18, 0.32, '#e0b750', 0, y, 0);
      for (const x of [-0.42, -0.14, 0.14, 0.42]) box(group, 0.08, 1.02, 0.12, '#758d91', x, 0, 0);
    }
    return group;
  }

  setPlacementPreview(unit, point, kind, valid) {
    const size = PLATFORMS[kind];
    this.placementRange.visible = Boolean(unit && size);
    this.placementPreview.visible = Boolean(unit && size && point);
    if (!unit || !size) return;
    this.placementRange.position.set(unit.x, unit.y, 4.1);
    this.placementRange.scale.set(RULES.placementRadius, RULES.placementRadius, 1);
    if (!point) return;
    this.placementPreview.position.set(point.x, point.y, 4.3);
    this.placementPreview.rotation.z = platformRotation(point.tilt);
    const parts = platformParts(kind);
    this.placementPreview.children.forEach((child, index) => {
      const part = parts[index]; child.visible = Boolean(part);
      if (part) { child.position.set(part.x, part.y, 0); child.scale.set(part.width, part.height, 1); }
    });
    this.placementPreview.userData.material.color.set(valid ? '#91e7a1' : '#ef6556');
  }

  createProp(kind, color = C.gold) {
    const group = new THREE.Group();
    group.name = `Objeto ${kind}`;
    if (kind === 'chair') {
      box(group, 0.65, 0.095, 0.55, '#faf1da', 0, -0.04, 0);
      for (const x of [-0.25, 0.25]) for (const z of [-0.2, 0.2]) {
        const leg = box(group, 0.075, 0.52, 0.075, '#e8e5d7', x, -0.31, z);
        leg.rotation.z = x * -0.25;
      }
      box(group, 0.67, 0.085, 0.095, '#faf4e3', 0, 0.58, -0.23);
      for (const x of [-0.29, 0.29]) box(group, 0.08, 0.65, 0.085, '#f6f1df', x, 0.27, -0.23);
      for (const x of [-0.16, 0, 0.16]) box(group, 0.065, 0.5, 0.07, '#f8f3e1', x, 0.3, -0.23);
      group.rotation.y = -0.4;
    } else if (kind === 'brick') {
      box(group, 0.59, 0.25, 0.29, '#c2794d');
      box(group, 0.57, 0.025, 0.27, '#d18c58', 0, 0.137, 0);
    } else if (kind === 'firecracker') {
      cylinder(group, 0.16, 0.16, 0.53, '#d94b3a', 0, 0, 0, 8);
      box(group, 0.06, 0.25, 0.06, '#d9ba75', 0.04, 0.34, 0);
      mesh(group, new THREE.OctahedronGeometry(0.11), '#ffe18b', 0.04, 0.48, 0, { emissive: '#ffd36a', emissiveIntensity: 1.2 });
      box(group, 0.26, 0.12, 0.035, '#e0c48c', 0, -0.02, 0.16);
    } else if (kind === 'stick') {
      box(group, 0.18, 1.03, 0.18, '#b88c54');
      box(group, 0.035, 0.77, 0.02, '#d6af74', -0.04, 0.06, 0.1);
      group.rotation.z = -0.25;
    } else if (kind === 'knife') {
      box(group, 0.15, 0.38, 0.13, '#394044', 0, -0.27, 0);
      const shape = new THREE.Shape();
      shape.moveTo(-0.095, -0.08); shape.lineTo(0.09, -0.08); shape.lineTo(0.055, 0.43); shape.lineTo(-0.095, 0.62); shape.closePath();
      const blade = mesh(group, new THREE.ExtrudeGeometry(shape, { depth: 0.055, bevelEnabled: false }), '#c9d3d4', 0, 0, 0);
      blade.material.metalness = 0.3;
      group.rotation.z = -0.5;
    } else if (kind === 'pistol') {
      box(group, 0.72, 0.18, 0.19, '#48535b', 0.13, 0.16, 0);
      const grip = box(group, 0.2, 0.38, 0.16, '#2b343c', -0.07, -0.07, 0);
      grip.rotation.z = -0.18;
      box(group, 0.33, 0.08, 0.14, '#303b43', 0.08, 0.02, 0);
    } else if (kind === 'bottle') {
      cylinder(group, 0.15, 0.17, 0.55, '#865123', 0, -0.04, 0, 6);
      cylinder(group, 0.06, 0.12, 0.18, '#9f6531', 0, 0.33, 0, 6);
      cylinder(group, 0.06, 0.06, 0.2, '#986131', 0, 0.51, 0, 6);
      box(group, 0.23, 0.2, 0.035, '#ceaa67', 0, -0.02, 0.152);
    } else if (kind === 'tire') {
      const tire = mesh(group, new THREE.TorusGeometry(0.34, 0.14, 4, 10), '#30383c');
      tire.rotation.y = 0.15;
    } else if (kind === 'drum') {
      const drum = cylinder(group, 0.4, 0.4, 0.42, color, 0, 0, 0, 10);
      drum.rotation.x = Math.PI / 2;
      for (const z of [-0.23, 0.23]) {
        const cap = cylinder(group, 0.41, 0.41, 0.035, '#e9e1c9', 0, 0, z, 10);
        cap.rotation.x = Math.PI / 2;
      }
      const stick = box(group, 0.06, 0.8, 0.06, '#b68a51', 0.42, 0.17, 0.2);
      stick.rotation.z = -0.5;
    } else if (kind === 'flag') {
      box(group, 0.065, 1.8, 0.065, '#ac8753', -0.18, 0, 0);
      const positions = new Float32Array([
        -0.15, 0.7, 0, 0.35, 0.68, 0.1, 0.85, 0.52, 0,
        -0.15, 0.2, 0, 0.35, 0.16, 0.1, 0.85, 0.04, 0,
      ]);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setIndex([0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4]);
      geometry.computeVertexNormals();
      const cloth = mesh(group, geometry, color, 0, 0, 0, { side: THREE.DoubleSide });
      cloth.castShadow = false;
    } else if (kind === 'barrier') {
      for (const x of [-0.55, 0.55]) {
        box(group, 0.1, 1.15, 0.1, '#758d91', x, -0.02, 0);
        box(group, 0.4, 0.09, 0.5, '#657d82', x, -0.58, 0);
      }
      for (const y of [-0.24, 0.31]) box(group, 1.4, 0.18, 0.08, '#e0b750', 0, y, 0);
      for (const x of [-0.28, 0, 0.28]) box(group, 0.06, 0.5, 0.06, '#7f9595', x, 0.02, 0);
    } else if (kind === 'choripan') {
      const bun = mesh(group, new THREE.CapsuleGeometry(0.19, 0.42, 2, 6), '#d4a557');
      bun.rotation.z = Math.PI / 2;
      const sausage = cylinder(group, 0.09, 0.09, 0.75, '#9f5033', 0, 0.06, 0.14, 6);
      sausage.rotation.z = Math.PI / 2;
      box(group, 0.49, 0.035, 0.04, '#70955c', 0, 0.14, 0.15);
    } else if (kind === 'bag') {
      const bag = box(group, 0.48, 0.57, 0.13, '#f3eee0', 0, 0, 0);
      bag.rotation.z = 0.1;
      box(group, 0.42, 0.035, 0.145, '#b8cad0', 0, 0.22, 0);
      mesh(group, new THREE.OctahedronGeometry(0.15), '#fff8e8', 0, -0.1, 0.09);
    } else if (kind === 'smoke') {
      for (let i = 0; i < 2; i++) {
        const roll = cylinder(group, 0.065, 0.08, 0.7, '#e0c998', (i - 0.5) * 0.18, 0, 0, 6);
        roll.rotation.z = i ? 0.2 : -0.15;
      }
      mesh(group, new THREE.IcosahedronGeometry(0.16, 0), '#d8dfda', 0.05, 0.57, 0);
    } else {
      box(group, 0.65, 0.48, 0.45, color);
    }
    return batchGroup(group);
  }

  createPickup(kind) {
    const group = new THREE.Group();
    group.name = `Entrega ${kind}`;
    const colors = { ammo: '#dfb34f', tools: '#71b7b2', armor: '#7cb8d1', choripan: '#d6a56f', bag: '#eee7d5', smoke: '#91b078' };
    const color = colors[kind] || C.gold;
    const crate = box(group, 0.95, 0.73, 0.75, color, 0, 0, 0);
    for (const x of [-0.37, 0.37]) box(group, 0.09, 0.78, 0.79, '#6e654d', x, 0, 0);
    box(group, 0.96, 0.09, 0.79, '#75694b', 0, 0, 0);
    const badge = box(group, 0.44, 0.4, 0.035, '#f8ecd1', 0, 0.03, 0.41);
    if (kind === 'armor') {
      mesh(group, new THREE.CircleGeometry(0.14, 5), '#568ba0', 0, 0.03, 0.44);
    } else if (kind === 'ammo') {
      for (const x of [-0.1, 0, 0.1]) box(group, 0.045, 0.2, 0.02, '#6f5833', x, 0.03, 0.44);
    } else {
      const prop = this.createProp(kind === 'tools' ? 'stick' : kind);
      prop.scale.setScalar(0.35);
      prop.position.set(0, 0.03, 0.5);
      group.add(prop);
    }
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.64, 0.7, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    halo.position.z = -0.02;
    group.add(halo);
    const marker = triangle(color, 0.14);
    marker.position.set(0, 0.83, 0.1);
    group.add(marker);
    group.userData = { pickup: true, halo, marker, crate, badge };
    this.pickups.add(group);
    return group;
  }

  setTrajectory(points, color = C.cream) {
    const positions = this.trajectory.geometry.getAttribute('position');
    const count = Math.min(points.length, positions.count);
    for (let i = 0; i < count; i++) positions.setXYZ(i, points[i].x, points[i].y, 4);
    positions.needsUpdate = true;
    this.trajectory.geometry.setDrawRange(0, count);
    this.trajectory.material.color.set(color);
  }

  setAimGuide(guide) {
    this.aimCone.visible = Boolean(guide && !guide.trajectory);
    this.aimTarget.visible = Boolean(guide);
    if (!guide) return;
    this.aimTarget.position.set(guide.targetX, guide.targetY, 4.4);
    this.aimCone.position.set(guide.x, guide.y, 4.2);
    this.aimCone.rotation.z = guide.angle;
    this.aimCone.scale.set(guide.length, guide.width, 1);
  }

  setSelection(position, radius = RULES.allyRadius, color = C.gold) {
    this.selection.visible = Boolean(position);
    if (!position) return;
    this.selection.position.set(position.x, position.y + RULES.unitHalfHeight, 2.05);
    this.selection.scale.set(radius, radius, 1);
    this.selection.material.color.set(color);
  }

  burst(x, y, color = C.gold, count = 16) {
    const amount = Math.min(Math.max(1, count), 56);
    const particles = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.11), material(color), amount);
    const velocity = [];
    for (let i = 0; i < amount; i++) {
      const angle = this._rng() * Math.PI * 2;
      const speed = 1.4 + this._rng() * 5.3;
      velocity.push({ x, y, z: 2 + this._rng(), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + 1.5, spin: this._rng() * 7, scale: 0.6 + this._rng() });
      this._dummy.position.set(x, y, 2);
      this._dummy.updateMatrix();
      particles.setMatrixAt(i, this._dummy.matrix);
    }
    particles.frustumCulled = false;
    this.scene.add(particles);
    this.effects.push({ type: 'particles', object: particles, velocity, age: 0, lifetime: 0.9 });
  }

  floatText(x, y, text, color = C.cream) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(160, Math.min(1024, String(text).length * 41));
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 58px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#263842';
    ctx.strokeText(String(text), canvas.width / 2, 48);
    ctx.fillStyle = typeof color === 'number' ? `#${new THREE.Color(color).getHexString()}` : color;
    ctx.fillText(String(text), canvas.width / 2, 48);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
    sprite.position.set(x, y + 1.5, 5);
    sprite.scale.set(canvas.width / 70, 96 / 70, 1);
    sprite.renderOrder = 50;
    this.scene.add(sprite);
    this.effects.push({ type: 'text', object: sprite, age: 0, lifetime: 1.2 });
  }

  setWaterLevel(y) {
    this.waterLevel = y;
    this.water.position.y = y - 30;
  }

  overview() {
    this.followingUnit = false;
    this.targetCenter.set(44, 12);
    this.targetZoom = 1;
  }

  focus(position) {
    this.followingUnit = true;
    this.targetZoom = 1.8;
    this.followUnit(position);
  }

  followUnit(position) {
    if (!this.followingUnit || !position) return;
    // Keep the unit in frame, with space above it to aim, without changing zoom.
    this.targetCenter.set(position.x, position.y + 3);
    this.targetCenter.copy(this.clampCameraCenter(this.targetCenter, this.targetZoom));
  }

  clampCameraCenter(center, zoom) {
    const halfWidth = (this.camera.right - this.camera.left) / (2 * zoom);
    const halfHeight = (this.camera.top - this.camera.bottom) / (2 * zoom);
    const left = -12 + halfWidth;
    const right = RULES.worldWidth + 12 - halfWidth;
    const bottom = RULES.worldBottom - 10 + halfHeight;
    const top = RULES.worldHeight + 2 - halfHeight;
    return new THREE.Vector2(
      left <= right ? THREE.MathUtils.clamp(center.x, left, right) : RULES.worldWidth / 2,
      bottom <= top ? THREE.MathUtils.clamp(center.y, bottom, top) : 12,
    );
  }

  applyManualCamera(center, zoom = this.camera.zoom) {
    this.targetCenter.copy(this.clampCameraCenter(center, zoom));
    this.targetZoom = zoom;
    this.camera.position.x = this.targetCenter.x;
    this.camera.position.y = this.targetCenter.y;
    this.camera.zoom = zoom;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  panByPixels(dx, dy) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || (!dx && !dy)) return;
    this.followingUnit = false;
    const worldPerPixelX = (this.camera.right - this.camera.left) / (this.camera.zoom * rect.width);
    const worldPerPixelY = (this.camera.top - this.camera.bottom) / (this.camera.zoom * rect.height);
    this.applyManualCamera(new THREE.Vector2(
      this.camera.position.x - dx * worldPerPixelX,
      this.camera.position.y + dy * worldPerPixelY,
    ));
  }

  zoom(delta, clientX, clientY) {
    if (!Number.isFinite(delta) || delta === 0) return;
    // Free camera zoom is cursor-anchored; following keeps the unit as the anchor.
    const anchored = !this.followingUnit && Number.isFinite(clientX) && Number.isFinite(clientY);
    const before = anchored ? this.screenToWorld(clientX, clientY) : null;
    const center = new THREE.Vector2(this.camera.position.x, this.camera.position.y);
    const zoom = THREE.MathUtils.clamp(this.camera.zoom * (delta > 0 ? 1.2 : 1 / 1.2), 0.85, 3.2);
    this.camera.zoom = zoom;
    this.camera.updateProjectionMatrix();
    if (before) {
      const after = this.screenToWorld(clientX, clientY);
      center.x += before.x - after.x;
      center.y += before.y - after.y;
    }
    this.applyManualCamera(center, zoom);
  }

  getCameraState() {
    return {
      x: this.camera.position.x,
      y: this.camera.position.y,
      zoom: this.camera.zoom,
      targetX: this.targetCenter.x,
      targetY: this.targetCenter.y,
      targetZoom: this.targetZoom,
      followingUnit: this.followingUnit,
    };
  }

  screenToWorld(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1);
    this._ray.setFromCamera(point, this.camera);
    this._ray.ray.intersectPlane(this._plane, this._point);
    return { x: this._point.x, y: this._point.y };
  }

  project(x, y, z = 1.8) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const vector = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: rect.left + (vector.x + 1) * rect.width / 2, y: rect.top + (1 - vector.y) * rect.height / 2 };
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    const viewWidth = Math.max(96, 42 * aspect);
    const viewHeight = viewWidth / aspect;
    this.camera.left = -viewWidth / 2;
    this.camera.right = viewWidth / 2;
    this.camera.top = viewHeight / 2;
    this.camera.bottom = -viewHeight / 2;
    this.targetCenter.copy(this.clampCameraCenter(this.targetCenter, this.targetZoom));
    const center = this.clampCameraCenter(this.camera.position, this.camera.zoom);
    this.camera.position.x = center.x;
    this.camera.position.y = center.y;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.renderer.setSize(width, height, false);
  }

  render(dt = 1 / 60) {
    dt = Math.min(Math.max(dt, 0), 0.1);
    this.clock += dt;
    this.selection.material.opacity = 0.225 + 0.075 * Math.sin(this.clock * 3);
    const smooth = 1 - Math.exp(-dt * 7);
    this.camera.position.x += (this.targetCenter.x - this.camera.position.x) * smooth;
    this.camera.position.y += (this.targetCenter.y - this.camera.position.y) * smooth;
    const previousZoom = this.camera.zoom;
    this.camera.zoom += (this.targetZoom - this.camera.zoom) * smooth;
    if (Math.abs(previousZoom - this.camera.zoom) > 0.00001) this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();

    const line = this.waterline.geometry.getAttribute('position');
    for (let i = 0; i < line.count; i++) line.setY(i, this.waterLevel + Math.sin(i * 0.55 + this.clock * 1.4) * 0.055);
    line.needsUpdate = true;
    for (const pickup of this.pickups) {
      pickup.userData.halo.rotation.z = this.clock * 0.3;
      pickup.userData.marker.position.y = 0.83 + Math.sin(this.clock * 3 + pickup.position.x) * 0.09;
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const effect = this.effects[i];
      effect.age += dt;
      if (effect.age >= effect.lifetime) {
        this.remove(effect.object);
        this.effects.splice(i, 1);
        continue;
      }
      if (effect.type === 'text') {
        effect.object.position.y += dt * 1.8;
        effect.object.material.opacity = Math.min(1, (effect.lifetime - effect.age) * 2.4);
      } else {
        const fade = Math.max(0.02, 1 - effect.age / effect.lifetime);
        effect.velocity.forEach((particle, index) => {
          particle.x += particle.vx * dt;
          particle.y += particle.vy * dt;
          particle.vy -= 9 * dt;
          this._dummy.position.set(particle.x, particle.y, particle.z);
          this._dummy.rotation.set(effect.age * particle.spin, effect.age * 4, effect.age * 2);
          this._dummy.scale.setScalar(particle.scale * fade);
          this._dummy.updateMatrix();
          effect.object.setMatrixAt(index, this._dummy.matrix);
        });
        effect.object.instanceMatrix.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  remove(group) {
    if (!group) return;
    this.pickups.delete(group);
    disposeObject(group);
  }

  dispose() {
    this._resizeObserver.disconnect();
    this.scene.background?.dispose();
    disposeObject(this.scene);
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.effects.length = 0;
    this.pickups.clear();
  }
}
