import * as THREE from 'three';
import { MAIN_TRAIL_POINTS, BIXIA_TRAIL_POINTS, RIGUAN_TRAIL_POINTS } from './blueprint.js';

const { lerp, clamp } = THREE.MathUtils;
const CELL = 10;
const key = (i, j) => i + 4096 * j;

// Parameterize each horizontal span separately. Grade and width use distance
// along that span so a flat landing stays flat, even between steep stairs.
export function buildRoute(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p.x, 0, p.z)));
  const stations = [];
  const grid = new Map();
  let distance = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const at = u => curve.getPoint((i - 1 + u) / (points.length - 1));
    const count = Math.max(12, Math.ceil(at(0).distanceTo(at(1)) * 5));
    const lengths = [0];
    for (let j = 1; j <= count; j++) {
      lengths.push(lengths[j - 1] + at(j / count).distanceTo(at((j - 1) / count)));
    }
    const length = lengths[count];
    const steps = Math.ceil(Math.max(length / 0.63, Math.abs(b.y - a.y) / 0.225));
    let k = 1;
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
      const f = j / steps;
      const d = length * f;
      while (k < count && lengths[k] < d) k++;
      const u = (k - 1 + (d - lengths[k - 1]) / (lengths[k] - lengths[k - 1])) / count;
      const { x, z } = at(u);
      stations.push({ x, z, y: lerp(a.y, b.y, f), width: lerp(a.width, b.width, f), s: distance + d });
    }
    distance += length;
  }
  for (const [i, p] of stations.entries()) {
    const prev = stations[i - 1] ?? p, next = stations[i + 1] ?? p;
    const len = Math.hypot(next.x - prev.x, next.z - prev.z);
    p.nx = (next.z - prev.z) / len;
    p.nz = (prev.x - next.x) / len;
    if (!i) continue;
    // Include the terrain falloff in the lookup envelope.
    const pad = 16;
    for (let col = Math.floor((p.x - pad) / CELL); col <= (p.x + pad) / CELL; col++) {
      for (let row = Math.floor((p.z - pad) / CELL); row <= (p.z + pad) / CELL; row++) {
        const cell = key(col, row);
        if (!grid.has(cell)) grid.set(cell, []);
        grid.get(cell).push(i);
      }
    }
  }
  return { stations, grid };
}

export function closestOnPolyline({ stations, grid }, x, z) {
  const indices = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!indices) return null;
  let best = Infinity, y, halfW;
  for (const i of indices) {
    const a = stations[i - 1], b = stations[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    const d2 = (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2;
    if (d2 >= best) continue;
    best = d2;
    y = lerp(a.y, b.y, t);
    halfW = lerp(a.width, b.width, t) / 2;
  }
  return { dist: Math.sqrt(best), y, halfW };
}

export const routes = [MAIN_TRAIL_POINTS, BIXIA_TRAIL_POINTS, RIGUAN_TRAIL_POINTS].map(buildRoute);

// Consecutive treads share both ends of their common edge. Only the exposed
// part of each riser is emitted. Independent rotated boxes overlap in bends.
export function buildStairs(route, material) {
  const vertices = [], indices = [];
  const edge = (p, side, y) => [p.x + side * p.nx * p.width / 2, y, p.z + side * p.nz * p.width / 2];
  function quad(a, b, c, d) {
    const i = vertices.length / 3;
    vertices.push(...a, ...b, ...c, ...d);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const { stations } = route;
  let prevHeight;
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const top = (a.y + b.y) / 2 + 0.012, base = top - 4.8;
    const al = edge(a, -1, top), ar = edge(a, 1, top);
    const bl = edge(b, -1, top), br = edge(b, 1, top);
    quad(al, bl, br, ar);
    quad(al, edge(a, -1, base), edge(b, -1, base), bl);
    quad(br, edge(b, 1, base), edge(a, 1, base), ar);
    const lower = prevHeight ?? base;
    if (lower !== top) quad(al, ar, edge(a, 1, lower), edge(a, -1, lower));
    if (i === stations.length - 1) quad(br, bl, edge(b, -1, base), edge(b, 1, base));
    prevHeight = top;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const stairs = new THREE.Mesh(geo, material);
  stairs.castShadow = stairs.receiveShadow = true;
  stairs.name = 'Stone stairs';
  return stairs;
}
