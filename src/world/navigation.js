import * as THREE from 'three';

const SIZE = 3;
const cell = (x, z) => Math.floor(x / SIZE) + 16384 * Math.floor(z / SIZE);
export const EYE = 1.68;
const HEIGHT = 1.94, RADIUS = 0.24, STEP = 0.32;
const footprint = Array.from({ length: 8 }, (_, i) => [
  RADIUS * Math.cos(i * Math.PI / 4), RADIUS * Math.sin(i * Math.PI / 4),
]);

// The terrain uses the same warped coordinates in both horizontal directions.
// Interpolate the rendered triangle (including its diagonal), not the noise
// field. They can differ by several metres near a cut or a cliff.
function terrainSampler(geometry) {
  const positions = geometry.attributes.position;
  const n = Math.sqrt(positions.count);
  function index(x) {
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (positions.getX(mid) <= x) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  const fraction = (i, v) => THREE.MathUtils.clamp(
    (v - positions.getX(i)) / (positions.getX(i + 1) - positions.getX(i)), 0, 1);
  return (x, z) => {
    const i = index(x), j = index(z), a = j * n + i;
    const u = fraction(i, x), v = fraction(j, z);
    const b = positions.getY(a + 1), c = positions.getY(a + n);
    if (u + v <= 1) return (1 - u - v) * positions.getY(a) + u * b + v * c;
    return (u + v - 1) * positions.getY(a + n + 1) + (1 - v) * b + (1 - u) * c;
  };
}

// A vertical query intersects the projected triangles of each solid in one
// spatial cell. Keep separate intervals for each mesh and each instance so
// the space below a lintel, bridge or balcony remains traversable.
export function createNavigation(terrain, ...groups) {
  const ground = terrainSampler(terrain.geometry);
  const cells = new Map();
  const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  const matrix = new THREE.Matrix4();
  let id = 0;

  function addMesh(geometry, transform) {
    const pos = geometry.attributes.position, indices = geometry.index?.array;
    const count = indices?.length ?? pos.count;
    id++;
    for (let i = 0; i < count; i += 3) {
      a.fromBufferAttribute(pos, indices ? indices[i] : i).applyMatrix4(transform);
      b.fromBufferAttribute(pos, indices ? indices[i + 1] : i + 1).applyMatrix4(transform);
      c.fromBufferAttribute(pos, indices ? indices[i + 2] : i + 2).applyMatrix4(transform);
      const bx = b.x - a.x, bz = b.z - a.z, cx = c.x - a.x, cz = c.z - a.z;
      const det = bx * cz - bz * cx;
      if (Math.abs(det) < 1e-8) continue;
      const tri = { id, x: a.x, z: a.z, y: a.y, by: b.y - a.y, cy: c.y - a.y,
        ux: cz / det, uz: -cx / det, vx: -bz / det, vz: bx / det };
      const x0 = Math.floor(Math.min(a.x, b.x, c.x) / SIZE), x1 = Math.floor(Math.max(a.x, b.x, c.x) / SIZE);
      const z0 = Math.floor(Math.min(a.z, b.z, c.z) / SIZE), z1 = Math.floor(Math.max(a.z, b.z, c.z) / SIZE);
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
          const key = cell(ix * SIZE, iz * SIZE);
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(tri);
        }
      }
    }
  }

  for (const group of groups) {
    group.updateMatrixWorld(true);
    group.traverse(mesh => {
      if (!mesh.isMesh || mesh.userData.decorative || mesh.material.userData?.decorative) return;
      const geometry = mesh.geometry.userData.collider ?? mesh.geometry;
      if (!mesh.isInstancedMesh) return addMesh(geometry, mesh.matrixWorld);
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        addMesh(geometry, matrix.premultiply(mesh.matrixWorld));
      }
    });
  }

  function sample(x, z, feet = Infinity) {
    let floor = ground(x, z), ceiling = Infinity;
    let current = -1, low = Infinity, high = -Infinity;
    const tris = cells.get(cell(x, z));
    if (tris) {
      for (let i = 0; i <= tris.length; i++) {
        const tri = tris[i];
        if (tri?.id !== current) {
          if (low > feet + STEP) ceiling = Math.min(ceiling, low);
          else floor = Math.max(floor, high);
          if (!tri) break;
          current = tri.id;
          low = Infinity;
          high = -Infinity;
        }
        const dx = x - tri.x, dz = z - tri.z;
        const u = dx * tri.ux + dz * tri.uz, v = dx * tri.vx + dz * tri.vz;
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const y = tri.y + tri.by * u + tri.cy * v;
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
    }
    return { floor, ceiling };
  }

  function clearance(x, z, feet) {
    const center = sample(x, z, feet);
    let { ceiling } = center;
    const floor = center.floor;
    if (floor > feet + STEP) return null;
    for (const [dx, dz] of footprint) {
      const rim = sample(x + dx, z + dz, Math.max(feet, floor));
      if (rim.floor > Math.max(feet, floor) + STEP) return null;
      ceiling = Math.min(ceiling, rim.ceiling);
    }
    if (ceiling < Math.max(feet, floor) + HEIGHT) return null;
    return { floor, ceiling };
  }

  function walk(pos, state, dx, dz, dt) {
    // A substep is smaller than the thinnest railing. Slide along a wall
    // when the diagonal movement fails and only one axis is blocked.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.105));
    let feet = pos.y - EYE;
    function move(x, z) {
      const hit = clearance(x, z, feet);
      if (!hit) return false;
      if (hit.floor > feet || (state.onGround && hit.floor > feet - STEP)) feet = hit.floor;
      pos.set(x, feet + EYE, z);
      return true;
    }
    for (let i = 0; i < n && (dx || dz); i++) {
      const x = pos.x + dx / n, z = pos.z + dz / n;
      if (!move(x, z) && dx && dz) {
        move(x, pos.z);
        move(pos.x, z);
      }
    }
    const hit = clearance(pos.x, pos.z, feet) ?? sample(pos.x, pos.z, feet);
    state.velY -= 19.6 * dt;
    feet += state.velY * dt;
    if (feet + HEIGHT >= hit.ceiling) {
      feet = hit.ceiling - HEIGHT;
      state.velY = 0;
    }
    state.onGround = feet <= hit.floor;
    if (state.onGround) {
      feet = hit.floor;
      state.velY = 0;
    }
    pos.y = feet + EYE;
  }

  // Leave a covered passage horizontally before climbing. Walking can
  // end anywhere below either gate, below an eave or beside a column.
  function openSky(from, to) {
    if (sample(from.x, from.z).floor < from.y) return from;
    const desired = Math.atan2(to.z - from.z, to.x - from.x);
    let best = Infinity, exit = from;
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16;
      let clear = 0;
      for (let n = 1; n <= 80; n++) {
        const x = from.x + n * 0.16 * Math.cos(angle);
        const z = from.z + n * 0.16 * Math.sin(angle);
        const hit = sample(x, z, from.y - 0.4);
        if (hit.floor > from.y - 0.24 || hit.ceiling < from.y + 0.24) break;
        clear = hit.ceiling === Infinity ? clear + 1 : 0;
        if (clear < 5) continue;
        const cost = n - 6 * Math.cos(angle - desired);
        if (cost < best) {
          best = cost;
          exit = new THREE.Vector3(x, from.y, z);
        }
        break;
      }
    }
    return exit;
  }

  // Plan altitude ahead of the camera. A narrow roof influences the approach
  // and departure rather than causing a vertical jump on the crossing frame.
  function flight(origin, to) {
    const from = openSky(origin, to);
    const distance = from.distanceTo(to);
    const n = Math.max(24, Math.ceil(distance / 0.36));
    const path = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = new THREE.Vector3().lerpVectors(from, to, t);
      p.y += Math.sin(Math.PI * t) * Math.min(19, distance * 0.09);
      const margin = Math.min(2.6, i * 0.16, (n - i) * 0.16);
      p.y = Math.max(p.y, sample(p.x, p.z).floor + margin);
      path.push(p);
    }
    const slope = distance / n * 0.72;
    for (let i = n - 1; i >= 0; i--) path[i].y = Math.max(path[i].y, path[i + 1].y - slope);
    for (let i = 1; i <= n; i++) path[i].y = Math.max(path[i].y, path[i - 1].y - slope);
    const duration = Math.max(0.1, distance);
    const leave = origin.distanceTo(from) / duration;
    const up = (path[0].y - from.y) / duration, down = (path[n].y - to.y) / duration;
    return (t, out) => {
      if (t <= 0) return out.copy(origin);
      if (t >= 1) return out.copy(to);
      const travel = t * (1 + up + down + leave);
      if (travel < leave) return out.lerpVectors(origin, from, travel / leave);
      const u = travel - leave - up;
      if (u < 0) return out.lerpVectors(from, path[0], 1 + u / up);
      if (u > 1 && down > 0) return out.lerpVectors(path[n], to, (u - 1) / down);
      const f = Math.min(n, u * n);
      return out.lerpVectors(path[Math.floor(f)], path[Math.ceil(f)], f % 1);
    };
  }
  return { sample, clearance, walk, flight, ground };
}
