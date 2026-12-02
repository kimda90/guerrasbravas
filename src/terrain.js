import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import polygonClipping from 'polygon-clipping';

const DEPTH = 2.8;
const EPSILON = 1e-7;

const LAND = [
  [[[0, -8], [25, -8], [25, 3], [23, 4], [23, 7], [20, 7], [20, 10], [15, 10], [13, 13], [9, 13], [8, 16], [1, 16], [0, 15]]],
  [[[29, -8], [61, -8], [61, 8], [58, 8], [58, 10], [54, 10], [52, 13], [47, 13], [47, 10], [43, 10], [40, 9], [35, 9], [34, 12], [29, 12]]],
  [[[65, -8], [88, -8], [88, 13], [85, 15], [80, 15], [79, 12], [74, 12], [72, 9], [68, 9], [65, 7]]],
];

const CAVES = [
  [[[16.5, 2.8], [26, 2.8], [26, 6], [21, 6], [19, 6.8], [16.5, 5.5]]],
  [[[32, 0], [42, 0], [44.5, 1.8], [44.5, 4], [42, 5.4], [35, 5.4], [32, 3.5]]],
  [[[45.5, 2.5], [63, 2.5], [63, 6.2], [57, 6.2], [55, 8.4], [51, 9], [47.5, 8.3], [45.5, 6]]],
  [[[64, 2.2], [74.4, 2.2], [76, 3.5], [76, 6], [73.5, 7.6], [69, 6.8], [67, 5.4], [64, 5.4]]],
];

const SPAWNS = [
  [3, 16], [6.2, 16], [30.6, 12], [33.2, 12],
  [81, 15], [84.2, 15], [18.2, 2.8], [21.6, 2.8],
  [36.3, 9], [39.6, 9], [69.8, 2.2], [73.1, 2.2],
  [10, 13], [12.6, 13], [48.5, 13], [51.5, 13],
];

function ringArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(area / 2);
}

function polygonArea(polygons) {
  return polygons.reduce((sum, polygon) => sum + ringArea(polygon[0])
    - polygon.slice(1).reduce((holes, ring) => holes + ringArea(ring), 0), 0);
}

function insideRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j];
    const [bx, by] = ring[i];
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
    if (Math.abs(cross) < EPSILON && x >= Math.min(ax, bx) - EPSILON
      && x <= Math.max(ax, bx) + EPSILON && y >= Math.min(ay, by) - EPSILON
      && y <= Math.max(ay, by) + EPSILON) return true;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function contains(polygons, x, y) {
  return polygons.some(polygon => insideRing(x, y, polygon[0])
    && !polygon.slice(1).some(hole => insideRing(x, y, hole)));
}

function highestSurface(polygons, x) {
  let highest = -Infinity;
  for (const [ring] of polygons) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j];
      const [bx, by] = ring[i];
      if (x < Math.min(ax, bx) - EPSILON || x > Math.max(ax, bx) + EPSILON) continue;
      if (Math.abs(bx - ax) < EPSILON) {
        if (Math.abs(x - ax) < EPSILON) highest = Math.max(highest, ay, by);
      } else {
        highest = Math.max(highest, ay + (by - ay) * (x - ax) / (bx - ax));
      }
    }
  }
  return Number.isFinite(highest) ? highest : null;
}

function shapeOf(polygon) {
  const points = ring => ring.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(points(polygon[0]));
  for (const hole of polygon.slice(1)) shape.holes.push(new THREE.Path(points(hole)));
  return shape;
}

function noise(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function facetsFrom(geometry) {
  const position = geometry.getAttribute('position');
  const indices = geometry.index.array;
  const positions = [];
  const colors = [];
  const color = new THREE.Color();

  function triangle(a, b, c, depth = 0) {
    const edge = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]),
      Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
    if (edge > 4.5 && depth < 4) {
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
      const ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2];
      triangle(a, ab, ca, depth + 1);
      triangle(ab, b, bc, depth + 1);
      triangle(ca, bc, c, depth + 1);
      triangle(ab, bc, ca, depth + 1);
      return;
    }
    const cx = (a[0] + b[0] + c[0]) / 3;
    const cy = (a[1] + b[1] + c[1]) / 3;
    const shade = noise(cx, cy);
    color.setHSL(0.069 + shade * 0.015, 0.48 + shade * 0.1,
      0.23 + Math.max(0, cy + 8) * 0.0045 + shade * 0.09);
    for (const [x, y] of [a, b, c]) {
      positions.push(x, y, 0.035 + noise(x, y) * 0.025);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let i = 0; i < indices.length; i += 3) {
    const points = [indices[i], indices[i + 1], indices[i + 2]]
      .map(index => [position.getX(index), position.getY(index)]);
    triangle(...points);
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  result.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  result.computeVertexNormals();
  return result;
}

/** The rendered contours and Rapier collision mesh share the same polygons. */
export class Terrain {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.polygons = polygonClipping.difference(LAND, CAVES);
    this.revision = 0;
    this.spawnPoints = SPAWNS.map(([x, y]) => ({ x, y: y + 0.04 }));
    this.group = new THREE.Group();
    this.group.name = 'destructible-terrain';
    this.scene.add(this.group);
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this._colliders = [];
    this.materials = {
      side: new THREE.MeshStandardMaterial({ color: '#70432d', roughness: 1, flatShading: true }),
      front: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
      grass: new THREE.MeshStandardMaterial({ color: '#96ad39', roughness: 1, flatShading: true, side: THREE.DoubleSide }),
      grassDark: new THREE.MeshStandardMaterial({ color: '#657e35', roughness: 1, flatShading: true }),
      stone: new THREE.MeshStandardMaterial({ color: '#a9967e', roughness: 1, flatShading: true }),
      concrete: new THREE.MeshStandardMaterial({ color: '#b8ad91', roughness: 1, flatShading: true }),
      brick: new THREE.MeshStandardMaterial({ color: '#ab6140', roughness: 1, flatShading: true }),
      mortar: new THREE.LineBasicMaterial({ color: '#dbc1a1', transparent: true, opacity: 0.62 }),
    };
    this._rebuild();
  }

  get area() { return polygonArea(this.polygons); }
  get colliders() { return this._colliders; }

  solidAt(x, y) { return contains(this.polygons, x, y); }

  lineClear(a, b) {
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(distance / 0.1));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (this.solidAt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
    }
    return true;
  }

  heightAt(x) { return highestSurface(this.polygons, x); }

  destroy(x, y, radius) {
    if (!(radius > 0)) return 0;
    const ring = Array.from({ length: 28 }, (_, i) => {
      const angle = i * Math.PI * 2 / 28;
      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
    });
    const next = polygonClipping.difference(this.polygons, [ring]);
    const removed = this.area - polygonArea(next);
    if (removed <= EPSILON) return 0;
    this.polygons = next;
    this.revision += 1;
    this._rebuild();
    return removed;
  }

  applySnapshot(polygons, revision) {
    if (revision === this.revision) return;
    this.polygons = polygons;
    this.revision = revision;
    this._rebuild();
  }

  _rebuild() {
    for (const collider of this._colliders) this.world.removeCollider(collider, true);
    this._colliders = [];
    this.group.traverse(object => object.geometry?.dispose());
    this.group.clear();

    for (const polygon of this.polygons) {
      const shape = shapeOf(polygon);
      const face = new THREE.ShapeGeometry(shape, 1);
      const source = face.getAttribute('position');
      const vertices = new Float32Array(source.count * 2);
      for (let i = 0; i < source.count; i++) {
        vertices[i * 2] = source.getX(i);
        vertices[i * 2 + 1] = source.getY(i);
      }
      const indices = Uint32Array.from(face.index.array);
      const descriptor = RAPIER.ColliderDesc.trimesh(vertices, indices)
        .setFriction(0.85).setRestitution(0.05);
      this._colliders.push(this.world.createCollider(descriptor, this.body));

      const extrusion = new THREE.ExtrudeGeometry(shape, {
        depth: DEPTH, bevelEnabled: false, curveSegments: 1, steps: 1,
      });
      extrusion.translate(0, 0, -DEPTH);
      const body = new THREE.Mesh(extrusion, this.materials.side);
      body.receiveShadow = true;
      body.castShadow = true;
      this.group.add(body);

      const front = new THREE.Mesh(facetsFrom(face), this.materials.front);
      front.receiveShadow = true;
      this.group.add(front);
      face.dispose();
      this._addGrass(polygon[0]);
    }
    this._addMasonry();
    this._addStones();
  }

  _addGrass(ring) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j];
      const b = ring[i];
      const cx = (a[0] + b[0]) / 2;
      const cy = (a[1] + b[1]) / 2;
      const originalY = highestSurface(LAND, cx);
      if (Math.abs(a[0] - b[0]) < 0.15 || originalY === null || Math.abs(cy - originalY) > 0.12) continue;
      const outline = new THREE.Shape([
        new THREE.Vector2(a[0], a[1] + 0.08), new THREE.Vector2(b[0], b[1] + 0.08),
        new THREE.Vector2(b[0], b[1] - 0.22), new THREE.Vector2(a[0], a[1] - 0.22),
      ]);
      const geometry = new THREE.ExtrudeGeometry(outline, { depth: DEPTH, bevelEnabled: false, steps: 1, curveSegments: 1 });
      geometry.translate(0, 0, -DEPTH + 0.1);
      const strip = new THREE.Mesh(geometry, this.materials.grass);
      strip.receiveShadow = true;
      this.group.add(strip);

      const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const count = Math.floor(length / 1.45);
      for (let n = 0; n < count; n++) {
        const t = (n + 0.45) / count;
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t;
        const height = 0.15 + noise(x, y) * 0.2;
        const blades = new THREE.BufferGeometry();
        blades.setAttribute('position', new THREE.Float32BufferAttribute([
          x - 0.16, y + 0.06, 0.16, x - 0.2, y + height, 0.16, x + 0.03, y + 0.06, 0.16,
          x, y + 0.06, 0.16, x + 0.14, y + height * 1.4, 0.16, x + 0.2, y + 0.06, 0.16,
        ], 3));
        blades.computeVertexNormals();
        this.group.add(new THREE.Mesh(blades, this.materials.grass));
      }
    }
  }

  _addMasonry() {
    const panels = [
      { x: 17.1, y: 7, w: 6.1, h: 2.8, material: this.materials.brick },
      { x: 29, y: 8.2, w: 5.2, h: 3.7, material: this.materials.concrete },
      { x: 55.5, y: 7.3, w: 5.5, h: 2.5, material: this.materials.brick },
      { x: 77.1, y: 9.2, w: 3.3, h: 3.1, material: this.materials.concrete },
    ];
    for (const panel of panels) {
      const { x, y, w, h } = panel;
      const region = [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]];
      const clipped = polygonClipping.intersection(this.polygons, region);
      for (const polygon of clipped) {
        const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(polygon)), panel.material);
        mesh.position.z = 0.13;
        this.group.add(mesh);
      }
      const lines = [];
      for (let row = 1; row * 0.48 < h; row++) {
        const py = y + row * 0.48;
        for (let column = 0; column * 0.92 < w; column++) {
          const left = x + column * 0.92;
          const right = Math.min(x + w, left + 0.86);
          if (this.solidAt(left, py) && this.solidAt((left + right) / 2, py) && this.solidAt(right, py)) {
            lines.push(left, py, 0.15, right, py, 0.15);
          }
          const px = left + (row % 2 ? 0.46 : 0);
          if (px < x + w && this.solidAt(px, py) && this.solidAt(px, py - 0.42)) {
            lines.push(px, py, 0.15, px, py - 0.42, 0.15);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
      this.group.add(new THREE.LineSegments(geometry, this.materials.mortar));
    }
  }

  _addStones() {
    for (let i = 0; i < 48; i++) {
      const x = 1 + noise(i, 17) * 86;
      const y = -6.5 + noise(i, 29) * 17;
      const radius = 0.15 + noise(i, 41) * 0.35;
      if (!this.solidAt(x, y) || !this.solidAt(x - radius, y) || !this.solidAt(x + radius, y)) continue;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), this.materials.stone);
      stone.scale.set(1.2, 0.8, 0.35);
      stone.position.set(x, y, 0.12);
      stone.rotation.z = noise(i, 3) * Math.PI;
      this.group.add(stone);
    }
  }

  dispose() {
    this.group.traverse(object => object.geometry?.dispose());
    this.group.clear();
    this.scene.remove(this.group);
    this.world.removeRigidBody(this.body);
    this._colliders = [];
    for (const material of Object.values(this.materials)) material.dispose();
  }
}
