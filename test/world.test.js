import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { scene } from './scene.js';
import { EYE } from '../src/world/navigation.js';
import { routes } from '../src/world/trails.js';
import { SCENIC_SPOTS, WALK_STARTS, PILGRIMAGE_TOUR_KEYFRAMES, worldYToAltitude } from '../src/world/blueprint.js';
import { batchArchitecture } from '../src/world/batching.js';

const { nav, arch } = scene();

test('tread edges keep their winding, including the inside of each turn', () => {
  for (const { stations } of routes) {
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      assert.ok(Math.abs(b.y - a.y) <= 0.226);
      for (const sign of [-1, 1]) {
        const dx = b.x - a.x + (b.nx * b.width - a.nx * a.width) * sign / 2;
        const dz = b.z - a.z + (b.nz * b.width - a.nz * a.width) * sign / 2;
        for (const p of [a, b]) {
          assert.ok(dz * p.nx - dx * p.nz > 0, 'folded tread at ' + i);
        }
      }
    }
  }
});

for (const [index, route] of routes.entries()) {
  test(['summit', 'Bixia', 'Riguan'][index] + ' route is clear in both directions across three lanes', () => {
    for (const path of [route.stations, [...route.stations].reverse()]) {
      for (const offset of [-0.75, 0, 0.75]) {
        const lane = p => new Vector3(p.x + p.nx * offset, p.y, p.z + p.nz * offset);
        const pos = lane(path[0]);
        pos.y = nav.sample(pos.x, pos.z, pos.y).floor + EYE;
        const state = { velY: 0, onGround: true };
        for (let i = 1; i < path.length; i++) {
          const a = lane(path[i - 1]), b = lane(path[i]);
          for (let j = 1; j <= 4; j++) {
            const target = new Vector3().lerpVectors(a, b, j / 4);
            nav.walk(pos, state, target.x - pos.x, target.z - pos.z, 1 / 32);
            const at = ' at ' + target.toArray().map(v => v.toFixed(2)).join(', ');
            assert.ok(Math.hypot(target.x - pos.x, target.z - pos.z) < 0.015, 'blocked' + at);
            assert.ok(Math.abs(pos.y - EYE - target.y) < 0.35, 'height discontinuity' + at);
            assert.ok(nav.ground(pos.x, pos.z) < target.y - 0.12, 'exposed terrain' + at);
          }
        }
      }
    }
  });
}

test('both gate passages have headroom and solid piers, including at sprint speed', () => {
  for (const [x, z, y, half] of [[0, 50, 142.04, 5], [80, 9.55, 156.04, 2.8]]) {
    for (let j = -half; j <= half; j += 0.1) {
      const pass = nav.clearance(x, z + j, y);
      assert.ok(pass && pass.ceiling > y + 3.9);
      assert.equal(nav.clearance(x + 3.4, z + j, y), null);
    }
    const pos = new Vector3(x, y + EYE, z);
    nav.walk(pos, { onGround: true, velY: 0 }, 8, 0, 0.05);
    assert.ok(pos.x > x + 1.4 && pos.x < x + 2);
  }
});

test('wall sliding, ceiling and floor contacts work under the arch', () => {
  const pos = new Vector3(1.78, 142.04 + EYE, 51);
  const state = { onGround: true, velY: 0 };
  nav.walk(pos, state, 0.6, -0.6, 0.05);
  assert.ok(pos.x < 1.9 && pos.z < 50.5);
  state.onGround = false;
  state.velY = 12;
  for (let i = 0; i < 48; i++) {
    nav.walk(pos, state, 0, 0, 0.04);
    assert.ok(pos.y + 0.2 < nav.sample(pos.x, pos.z, 142).ceiling);
  }
  assert.ok(state.onGround);
});

test('all walk entries are clear and all photographic viewpoints are above the scene', () => {
  for (const spot of Object.values(SCENIC_SPOTS)) {
    const [x, y, z] = spot.camPos;
    assert.ok(y - nav.sample(x, z).floor >= 2, spot.id);
    if (spot.id === 'overview') continue;
    const [sx, sz] = WALK_STARTS[spot.id];
    assert.ok(nav.clearance(sx, sz, nav.sample(sx, sz).floor), spot.id);
  }
});

test('all preset flights clear roofs and rocks and land on their programmed endpoints', () => {
  const positions = Object.values(SCENIC_SPOTS).map(s => new Vector3(...s.camPos));
  const tour = PILGRIMAGE_TOUR_KEYFRAMES.map(s => new Vector3(...s.pos));
  const check = (start, end) => {
    const path = nav.flight(start, end), point = new Vector3();
    assert.ok(path(0, point).distanceTo(start) < 1e-5);
    assert.ok(path(1, point).distanceTo(end) < 1e-5);
    for (let i = 0; i <= 500; i++) {
      path(i / 500, point);
      assert.ok(point.y - nav.sample(point.x, point.z).floor > 0.25, point.toArray().join(', '));
    }
  };
  for (const a of positions) for (const b of positions) if (a !== b) check(a, b);
  for (let i = 1; i < tour.length; i++) check(tour[i - 1], tour[i]);
});

test('static batches retain triangle count and reduce mesh submissions', () => {
  function stats() {
    let meshes = 0, triangles = 0;
    arch.traverse(o => {
      if (!o.isMesh) return;
      meshes++;
      triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.count ?? 1);
      for (const v of o.geometry.attributes.position.array) assert.ok(Number.isFinite(v));
    });
    return { meshes, triangles };
  }
  const before = stats();
  batchArchitecture(arch);
  const after = stats();
  assert.equal(before.triangles, after.triangles);
  assert.ok(after.meshes < before.meshes / 3);
  console.log('Architecture meshes', before.meshes, '→', after.meshes);
});

test('flights starting beneath a gate clear the vault before climbing', () => {
  for (const [x, y, z] of [[0, 142, 50], [1.72, 142, 47], [80, 156, 10]]) {
    const from = new Vector3(x, y + EYE + 0.04, z);
    for (const { camPos } of Object.values(SCENIC_SPOTS)) {
      const path = nav.flight(from, new Vector3(...camPos));
      const pos = new Vector3();
      for (let j = 0; j <= 600; j++) {
        path(j / 600, pos);
        const hit = nav.sample(pos.x, pos.z, pos.y - 0.4);
        assert.ok(pos.y - hit.floor > 0.12 && hit.ceiling - pos.y > 0.12, pos.toArray().join(', '));
      }
    }
  }
});

test('walking elevation tracks the gate and summit markers', () => {
  assert.equal(worldYToAltitude(nav.sample(0, 50, 142).floor), 1460);
  assert.equal(worldYToAltitude(nav.sample(0, -85).floor), 1545);
});
