import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const timber = new THREE.MeshStandardMaterial({ color: 0x622f23, roughness: 0.8 });
const { lerp } = THREE.MathUtils;

// The four panels share a roof profile, including the eave returns. Cross
// sections run parallel to the ridge on the front, perpendicular on the ends.
export function createChineseRoof({
  width, depth, height, eaveOverhang, cornerLift, tileMat, ridgeMat, isGableHip,
}) {
  const roof = new THREE.Group();
  const w = width / 2 + eaveOverhang, d = depth / 2 + eaveOverhang;
  const ridge = Math.max(width * 0.28, w - d * 0.83);
  const fold = isGableHip ? 0.37 : 0;
  const radius = Math.min(0.093, w / 40);
  const tiles = [], trim = [], wood = [];

  function profile(side, sign, t, u) {
    const extent = lerp(ridge, w, Math.max(0, (t - fold) / (1 - fold)));
    const x = extent * (side ? sign : u);
    const z = d * t * (side ? u : sign);
    const y = height * (1 - t) ** 1.55 + cornerLift * (x * z / (w * d)) ** 2;
    return new THREE.Vector3(x, y, z);
  }

  function strip(rows, across, fn, reverse, repeatX, repeatY) {
    const pos = [], uv = [], index = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= across; i++) {
        const a = pos.length / 3, b = a + across + 1;
        pos.push(...fn(j / rows, i / across).toArray());
        uv.push(i / across * repeatX, j / rows * repeatY);
        if (j < rows && i < across) {
          if (reverse) index.push(a, a + 1, b, b, a + 1, b + 1);
          else index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }

  function roll(points, r, dest = trim) {
    dest.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length - 1, r, 6));
  }
  const sample = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  for (const sign of [-1, 1]) {
    for (const side of [false, true]) {
      const span = side ? d : w;
      const reverse = side ? sign > 0 : sign < 0;
      const start = side ? fold : 0;
      const point = (t, u) => profile(side, sign, lerp(start, 1, t), 2 * u - 1);
      const skin = strip(16, 24, point, reverse, span * 0.96, 2.5);
      tiles.push(skin);
      const under = skin.clone().translate(0, -0.15, 0);
      const indices = under.index.array;
      for (let i = 0; i < indices.length; i += 3) {
        [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
      }
      under.computeVertexNormals();
      wood.push(under);
      wood.push(strip(1, 24, (t, u) => {
        const p = point(1, u);
        p.y -= t * 0.16;
        return p;
      }, reverse, 1, 1));
      roll(sample(24, u => point(1, u)), radius);
      // Parallel rows of barrel tiles terminate at the hip or the ridge.
      const n = Math.ceil(span / 0.16);
      for (let i = 1; i < n; i++) {
        const u = 2 * i / n - 1;
        const stop = side ? Math.max(fold, Math.abs(u)) :
          (Math.abs(u) * w <= ridge ? 0 : fold + (1 - fold) * (Math.abs(u) * w - ridge) / (w - ridge));
        roll(sample(7, t => {
          const v = lerp(stop, 1, t);
          const p = profile(side, sign, v, 0);
          if (side) p.z = u * d;
          else p.x = u * w;
          p.y = height * (1 - v) ** 1.55 + cornerLift * (p.x * p.z / (w * d)) ** 2 + 0.012;
          return p;
        }), radius * 0.48);
      }
    }
    if (!isGableHip) continue;
    wood.push(strip(1, 24, (t, u) => {
      const p = profile(true, sign, fold * Math.abs(2 * u - 1), Math.sign(u - 0.5));
      p.y = lerp(p.y, height * (1 - fold) ** 1.55 - 0.14, t);
      return p;
    }, sign > 0, 1, 1));
    for (const end of [-1, 1]) {
      roll(sample(16, t => {
        const p = profile(false, sign, t, end);
        p.y += 0.055;
        return p;
      }), radius * 1.5);
    }
    const x = ridge * sign;
    roll([new THREE.Vector3(x - sign * 0.4, height + 0.1, 0),
      new THREE.Vector3(x, height + 0.16, 0),
      new THREE.Vector3(x + sign * 0.14, height + 0.4, 0),
      new THREE.Vector3(x, height + 0.58, 0)], radius * 1.9);
  }
  if (isGableHip) {
    trim.push(new THREE.BoxGeometry(2 * ridge, radius * 3.8, radius * 4).translate(0, height + 0.09, 0));
  }
  for (const [parts, mat] of [[wood, timber], [tiles, tileMat], [trim, ridgeMat]]) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
    mesh.userData.decorative = parts === trim;
    mesh.castShadow = mesh.receiveShadow = true;
    roof.add(mesh);
  }
  return roof;
}
