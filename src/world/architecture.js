import * as THREE from 'three';
import { routes, buildStairs, buildRoute } from './trails.js';
import {
  createPlaqueTexture,
  createCoupletTexture,
  createVerticalSteleTexture,
} from './textures.js';

import { createChineseRoof } from './roofs.js';

function box(parent, mat, size, position) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.position.set(...position);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// The extruded profile supplies both façades and the intrados. Individual
// voussoirs sit outside the opening, with recessed joints between stones.
function createArchedGateWall({
  width = 22,
  height = 8.0,
  depth = 11.0,
  archRadius = 2.35,
  archSpringY = 2.7,
  wallMat,
  stoneMat,
}) {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(-archRadius, 0);
  shape.lineTo(-archRadius, archSpringY);
  shape.absarc(0, archSpringY, archRadius, Math.PI, 0, true);
  shape.lineTo(archRadius, 0);
  shape.lineTo(width * 0.5, 0);
  shape.lineTo(width * 0.5, height);
  shape.lineTo(-width * 0.5, height);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 24,
  });
  extrudeGeo.translate(0, 0, -depth * 0.5);
  const pos = extrudeGeo.attributes.position;
  const uv = extrudeGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const side = Math.abs(extrudeGeo.attributes.normal.getZ(i)) < 0.5;
    uv.setXY(i, (side ? pos.getZ(i) : pos.getX(i)) / (side ? 16 : 5),
      (pos.getY(i) + (side ? pos.getX(i) : 0)) / (side ? 7.2 : 4));
  }
  const wall = new THREE.Mesh(extrudeGeo, [wallMat, stoneMat]);
  wall.castShadow = wall.receiveShadow = true;
  group.add(wall);
  const r = archRadius;
  const voussoirs = 17;
  for (const sign of [-1, 1]) {
    const z = sign * (depth / 2 + 0.08);
    for (const side of [-1, 1]) {
      const span = width / 2 - r - 0.5;
      box(group, stoneMat, [span, 1.6, 0.28], [side * (r + 0.5 + span / 2), 0.69, z]);
      box(group, stoneMat, [span + 0.06, 0.16, 0.34], [side * (r + 0.5 + span / 2), 1.53, z]);
      for (let j = 0; j < 5; j++) {
        box(group, stoneMat, [0.5, archSpringY / 5 - 0.014, 0.34],
          [side * (r + 0.25), archSpringY * (j + 0.5) / 5, z]);
      }
    }
    for (let i = 0; i < voussoirs; i++) {
      const a = Math.PI * i / voussoirs + 0.003, b = Math.PI * (i + 1) / voussoirs - 0.003;
      const outer = r + (i === 8 ? 0.58 : 0.5);
      const shape = new THREE.Shape();
      shape.moveTo(r * Math.cos(a), r * Math.sin(a));
      shape.absarc(0, 0, r, a, b, false);
      shape.absarc(0, 0, outer, b, a, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.33, bevelEnabled: false, curveSegments: 2 });
      const stone = new THREE.Mesh(geo, stoneMat);
      stone.position.set(0, archSpringY, z - 0.165);
      stone.castShadow = stone.receiveShadow = true;
      group.add(stone);
    }
  }
  box(group, stoneMat, [width + 0.28, 0.24, depth + 0.38], [0, height - 0.12, 0]);
  return group;
}

function createClassicalHall({
  width = 12,
  depth = 8,
  wallH = 4.2,
  plinthH = 1.2,
  roofH = 3.2,
  overhang = 1.4,
  doubleEave = false,
  wallMat,
  stoneMat,
  caihuaMat,
  tileMat,
  ridgeMat,
  windowMat,
  skirtDepth = 0.03,
  plaqueText = '',
  plaqueStyle = 'royal_blue',
}) {
  const hall = new THREE.Group();

  const totalPlinthH = plinthH + skirtDepth;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.1, totalPlinthH, depth + 1.1),
    stoneMat
  );
  plinth.position.y = plinthH - totalPlinthH * 0.5;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  hall.add(plinth);

  // 正门前条石踏跺台阶
  if (plinthH >= 0.5) {
    const stepW = Math.min(width * 0.42, 4.6);
    const count = Math.ceil(plinthH / 0.19);
    for (let j = 1; j < count; j++) {
      const rise = plinthH * j / count;
      box(hall, stoneMat, [stepW, rise + skirtDepth, 0.34],
        [0, (rise - skirtDepth) / 2, depth / 2 + 0.55 + (count - j - 0.5) * 0.34]);
    }
  }

  const baseTop = plinthH;

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, depth), wallMat);
  body.position.y = baseTop + wallH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  hall.add(body);

  const mokong = plaqueText === '摩空閣';
  const bays = mokong ? 3 : 2 * Math.max(1, Math.round((width / 3 - 1) / 2)) + 1;
  const lintel = new THREE.MeshStandardMaterial({ color: 0x2d615b, roughness: 0.65 });
  const bayW = width / bays;
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x8d231b, roughness: 0.62 });
  for (let i = 0; i <= bays; i++) {
    const px = -width * 0.5 + i * bayW;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, wallH, 10), pillarMat);
    col.position.set(px, baseTop + wallH * 0.5, depth * 0.5 + 0.07);
    col.castShadow = true;
    hall.add(col);

    const front = depth / 2;
    const shoulder = baseTop + wallH;
    box(hall, stoneMat, [0.43, 0.23, 0.45], [px, baseTop + 0.115, front + 0.08]);
    for (let j = 0; j < 3; j++) {
      box(hall, j === 1 ? pillarMat : lintel, [0.42 + 0.27 * j, 0.14, 0.51 + j * 0.22],
        [px, shoulder - 0.15 + j * 0.15, front + 0.12 + j * 0.13]);
    }
    if (i < bays && windowMat) {
      const isCenterDoor = i === Math.floor(bays * 0.5);
      const winH = isCenterDoor ? wallH * 0.74 : wallH * 0.53;
      const winY = isCenterDoor ? baseTop + winH * 0.5 : baseTop + wallH * 0.52;
      const center = px + bayW / 2;
      const winW = bayW * (mokong ? 0.52 : 0.7);
      let pane;
      if (mokong && isCenterDoor) {
        const door = new THREE.Shape();
        door.moveTo(-winW / 2, 0);
        door.lineTo(-winW / 2, winH - winW / 2);
        door.absarc(0, winH - winW / 2, winW / 2, Math.PI, 0, true);
        door.lineTo(winW / 2, 0);
        door.closePath();
        const geo = new THREE.ShapeGeometry(door);
        const uv = geo.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / winW + 0.5, uv.getY(k) / winH);
        pane = new THREE.Mesh(geo, windowMat);
        pane.position.set(center, baseTop, front + 0.045);
        const ring = new THREE.Mesh(new THREE.RingGeometry(winW / 2, winW / 2 + 0.14, 24, 1, 0, Math.PI), stoneMat);
        ring.position.set(center, baseTop + winH - winW / 2, front + 0.06);
        hall.add(ring);
      } else {
        pane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), windowMat);
        pane.position.set(center, winY, front + 0.04);
        box(hall, pillarMat, [winW + 0.18, 0.10, 0.14], [center, winY + winH / 2, front + 0.07]);
        if (!isCenterDoor) box(hall, stoneMat, [winW + 0.25, 0.15, 0.28], [center, winY - winH / 2, front + 0.07]);
      }
      for (const dir of [-1, 1]) {
        const h = mokong && isCenterDoor ? winH - winW / 2 : winH;
        box(hall, mokong ? stoneMat : pillarMat, [0.12, h, 0.14],
          [center + dir * (winW + 0.12) / 2, winY - winH / 2 + h / 2, front + 0.07]);
      }
      hall.add(pane);
    }
  }

  const beamH = 0.68;
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.36, beamH, depth + 0.36),
    caihuaMat
  );
  beam.position.y = baseTop + wallH + beamH * 0.45;
  hall.add(beam);

  let roofStartY = baseTop + wallH + beamH * 0.8;

  if (doubleEave) {
    const lowerRoof = createChineseRoof({
      width: width + 0.8,
      depth: depth + 0.8,
      height: roofH * 0.46,
      eaveOverhang: overhang * 1.05,
      cornerLift: 0.52,
      tileMat,
      ridgeMat,
      isGableHip: false,
    });
    lowerRoof.position.y = roofStartY - 0.12;
    hall.add(lowerRoof);

    const upperCore = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.86, 1.55, depth * 0.84),
      caihuaMat
    );
    upperCore.position.y = roofStartY + 0.64;
    hall.add(upperCore);
    roofStartY += 1.40;
  }

  const mainRoof = createChineseRoof({
    width: doubleEave ? width * 0.88 : width,
    depth: doubleEave ? depth * 0.86 : depth,
    height: roofH,
    eaveOverhang: overhang,
    cornerLift: 0.64,
    tileMat,
    ridgeMat,
    isGableHip: true,
  });
  mainRoof.position.y = roofStartY;
  hall.add(mainRoof);

  if (plaqueText) {
    const pTex = createPlaqueTexture(plaqueText, { style: plaqueStyle, rtl: true });
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.42, metalness: 0.18 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.6 });
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 0.88, 0.14),
      [frameMat, frameMat, frameMat, frameMat, pMat, frameMat]
    );
    const py = doubleEave ? baseTop + wallH - 0.28 : baseTop + wallH + 0.16;
    plaque.position.set(0, py, depth * 0.5 + 0.22);
    plaque.position.z += 0.13;
    hall.add(plaque);
  }

  return hall;
}

/**
 * 构建冲天式石牌坊（升仙坊 & 天街四柱三间盘龙石坊）
 */
function createStoneArchway({
  fourPillars = true,
  title = '天街',
  stoneMat,
  greyTileMat,
}) {
  const arch = new THREE.Group();
  const pillarPositions = fourPillars ? [-5.2, -1.95, 1.95, 5.2] : [-2.35, 2.35];
  for (const px of pillarPositions) {
    const outer = Math.abs(px) > 3;
    const h = outer ? 4.75 : 5.96;
    box(arch, stoneMat, [0.5, h, 0.5], [px, h / 2, 0]);
    box(arch, stoneMat, [0.94, 2, 1.58], [px, -0.35, 0]);
    box(arch, stoneMat, [0.77, 0.22, 1.34], [px, 0.76, 0]);
    box(arch, stoneMat, [0.72, 0.22, 0.72], [px, h - 0.17, 0]);
    for (const sz of [-1, 1]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 12), stoneMat);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(px, 1.13, sz * 0.47);
      arch.add(drum);
    }
    if (fourPillars) {
      const points = Array.from({ length: 60 }, (_, i) => {
        const a = i * Math.PI / 10;
        const r = 0.255 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
        return new THREE.Vector3(px + r * Math.cos(a), 1.45 + i * 0.033, r * Math.sin(a));
      });
      const carving = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 84, 0.055, 6);
      arch.add(new THREE.Mesh(carving, stoneMat));
    }
  }

  const centerSpan = fourPillars ? 3.9 : 4.7;
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(centerSpan + 0.6, 0.48, 0.45), stoneMat);
  mainBeam.position.set(0, 4.26, 0);
  arch.add(mainBeam);

  const subBeam = new THREE.Mesh(new THREE.BoxGeometry(centerSpan + 0.6, 0.48, 0.42), stoneMat);
  subBeam.position.set(0, 5.78, 0);
  arch.add(subBeam);

  const plaqueTex = createPlaqueTexture(title, { style: 'stone_arch', rtl: true });
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.8 });
  const plaqueBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.96, 0.48),
    [stoneMat, stoneMat, stoneMat, stoneMat, plaqueMat, plaqueMat]
  );
  plaqueBox.position.set(0, 5.02, 0);
  arch.add(plaqueBox);

  const centerRoof = createChineseRoof({
    width: centerSpan,
    depth: 1.4,
    height: 1.15,
    eaveOverhang: 0.65,
    cornerLift: 0.32,
    tileMat: greyTileMat,
    ridgeMat: stoneMat,
    isGableHip: true,
  });
  centerRoof.position.set(0, 6.15, 0);
  arch.add(centerRoof);

  if (fourPillars) {
    [-3.58, 3.58].forEach((sx) => {
      const sideBeam1 = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.55, 0.42), stoneMat);
      sideBeam1.position.set(sx, 3.65, 0);
      arch.add(sideBeam1);

      const sideBeam2 = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.48, 0.4), stoneMat);
      sideBeam2.position.set(sx, 4.45, 0);
      arch.add(sideBeam2);

      const sideRoof = createChineseRoof({
        width: 2.8,
        depth: 1.25,
        height: 0.95,
        eaveOverhang: 0.52,
        cornerLift: 0.26,
        tileMat: greyTileMat,
        ridgeMat: stoneMat,
        isGableHip: true,
      });
      sideRoof.position.set(sx, 4.89, 0);
      arch.add(sideRoof);
    });
  }

  return arch;
}

/**
 * 构建全山连续平滑盘道石阶、条石广场台地、青白石望柱栏杆及皇家道教古建筑群
 */
export function createTaishanArchitecture(sharedTextures) {
  const root = new THREE.Group();
  root.name = 'TaishanArchitecture';

  const stoneMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.ashlar.map,
    bumpMap: sharedTextures.ashlar.bumpMap,
    bumpScale: 0.16,
    color: 0xc8c3ba,
    roughness: 0.86,
  });

  const balustradeMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.granite.map,
    color: 0xd6d5d0,
    roughness: 0.78,
  });

  const crimsonWallMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.crimsonWall,
    roughness: 0.84,
  });

  const caihuaMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.caihua,
    roughness: 0.55,
  });

  const yellowGlazeMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.yellowTile.map,
    bumpMap: sharedTextures.yellowTile.bumpMap,
    bumpScale: 0.14,
    roughness: 0.28,
    metalness: 0.15,
  });
  const yellowRidgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6a128,
    roughness: 0.3,
    metalness: 0.22,
  });

  const goldenBronzeTileMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.goldTile.map,
    bumpMap: sharedTextures.goldTile.bumpMap,
    bumpScale: 0.15,
    color: 0xc8a980,
    roughness: 0.24,
    metalness: 0.48,
  });
  const goldenBronzeRidgeMat = new THREE.MeshStandardMaterial({
    color: 0xb89155,
    roughness: 0.22,
    metalness: 0.52,
  });

  const greyTileMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.greyTile.map,
    bumpMap: sharedTextures.greyTile.bumpMap,
    bumpScale: 0.14,
    roughness: 0.72,
    metalness: 0.08,
  });
  const greyRidgeMat = new THREE.MeshStandardMaterial({
    color: 0x525a63,
    roughness: 0.76,
  });

  const windowGlowMat = new THREE.MeshStandardMaterial({
    map: sharedTextures.latticeWindow.map,
    emissiveMap: sharedTextures.latticeWindow.emissiveMap,
    emissive: new THREE.Color(0xff9d3b),
    emissiveIntensity: 0.0,
    roughness: 0.62,
  });

  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xcf2d1f,
    emissive: new THREE.Color(0xff5e24),
    emissiveIntensity: 0.2,
    roughness: 0.42,
  });

  const nightPointLights = [];
  const brass = new THREE.MeshStandardMaterial({ color: 0xb98638, roughness: 0.46, metalness: 0.42 });
  const addLanternPair = (parent, xL, xR, y, z, withPointLight = false) => {
    [xL, xR].forEach((lx) => {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), lanternGlowMat);
      lantern.scale.set(1.0, 1.28, 1.0);
      lantern.position.set(lx, y, z);
      parent.add(lantern);
      box(parent, brass, [0.07, 0.09, 0.66], [lx, y + 0.53, z - 0.28]);
      box(parent, brass, [0.042, 0.25, 0.042], [lx, y + 0.42, z]);
      for (const dir of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), brass);
        cap.position.set(lx, y + dir * 0.32, z);
        parent.add(cap);
      }
      box(parent, lanternGlowMat, [0.056, 0.22, 0.056], [lx, y - 0.43, z]);
    });
    if (withPointLight) {
      const pt = new THREE.PointLight(0xff8e3c, 0, 26, 1.6);
      pt.position.set((xL + xR) * 0.5, y - 0.3, z + 0.8);
      parent.add(pt);
      nightPointLights.push(pt);
    }
  };

  const postTransforms = [];
  const railMatrices = [];
  const dummy = new THREE.Object3D();

  function addRails(route, keep) {
    for (const side of [-1, 1]) {
      let last = null;
      for (const p of route.stations) {
        const offset = side * Math.max(0, p.width / 2 - 0.21);
        const x = p.x + p.nx * offset, z = p.z + p.nz * offset;
        if (!keep(p, side, x, z)) {
          last = null;
          continue;
        }
        const pos = new THREE.Vector3(x, p.y, z);
        if (last && last.distanceTo(pos) < 2.25) continue;
        postTransforms.push({ x, y: p.y + 0.21, z, yaw: Math.atan2(-p.nz, p.nx) });
        if (last) {
          dummy.position.lerpVectors(last, pos, 0.5);
          dummy.lookAt(pos);
          dummy.position.y += 0.57;
          dummy.scale.set(0.15, 0.44, last.distanceTo(pos));
          dummy.updateMatrix();
          railMatrices.push(dummy.matrix.clone());
        }
        last = pos;
      }
    }
  }

  box(root, stoneMat, [7.2, 2, 4], [-6, 45.03, 204]);
  for (const route of routes) root.add(buildStairs(route, stoneMat));
  addRails(routes[0], (p, side, x, z) => {
    if (z > 63.8) return Math.abs(z - 140) > 2;
    if (z > 26 && x < 17) return false;
    if (z > 12) return side === -1 && p.x < 51;
    if (z > -13) return x < 59;
    if (z > -26 || z < -78) return false;
    if (z > -49) return true;
    return z < -61 && z > -64;
  });
  addRails(routes[1], p => p.x > 62 && p.z > 13.5);
  addRails(routes[2], p => p.x > 41.2 && p.x < 92.5);

  const riguanTerraceGeo = new THREE.CylinderGeometry(8.1, 8.8, 5.6, 20);
  const riguanTerrace = new THREE.Mesh(riguanTerraceGeo, stoneMat);
  riguanTerrace.position.set(101.5, 178.0 - 2.75, -56.0);
  riguanTerrace.castShadow = true;
  riguanTerrace.receiveShadow = true;
  root.add(riguanTerrace);

  const riguanArc = [];
  for (let k = 0; k <= 8; k++) {
    const ang = -Math.PI * 0.44 + (k / 8) * Math.PI * 0.88;
    riguanArc.push({
      x: 101.5 + Math.cos(ang) * 7.7,
      y: 178.05,
      z: -56.0 + Math.sin(ang) * 7.5,
      width: 0.4,
    });
  }
  addRails(buildRoute(riguanArc), (p, side) => side === 1 && Math.abs(p.z + 59.5) > 2.8);

  // 五岳独尊与孔子小天下处条石铺装观景坪（消除绿草穿地，深厚挡土石基直抵崖底）
  const wuyueTerrace = new THREE.Mesh(new THREE.BoxGeometry(14.5, 6.0, 11.5), stoneMat);
  wuyueTerrace.position.set(32.5, 179.0 - 2.96, -56.5);
  wuyueTerrace.castShadow = true;
  wuyueTerrace.receiveShadow = true;
  root.add(wuyueTerrace);

  const confuciusTerrace = new THREE.Mesh(new THREE.BoxGeometry(9.8, 6.4, 8.4), stoneMat);
  confuciusTerrace.position.set(19.8, 184.0 - 3.16, -69.5);
  confuciusTerrace.castShadow = true;
  confuciusTerrace.receiveShadow = true;
  root.add(confuciusTerrace);

  const postInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.30, 1.85, 0.30),
    balustradeMat,
    postTransforms.length
  );
  postInst.castShadow = true;
  postInst.receiveShadow = true;
  postTransforms.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  root.add(postInst);

  const railInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    balustradeMat,
    railMatrices.length
  );
  railInst.castShadow = true;
  railInst.receiveShadow = true;
  railMatrices.forEach((mat4, i) => {
    railInst.setMatrixAt(i, mat4);
  });
  railInst.instanceMatrix.needsUpdate = true;
  root.add(railInst);

  // =========================================================================
  // 二、【升仙坊】 十八盘咽喉双柱冲天石坊 (-2.5, 84.0, 140.0)
  // =========================================================================
  const shengxianArch = createStoneArchway({
    fourPillars: false,
    title: '升仙坊',
    stoneMat: balustradeMat,
    greyTileMat,
  });
  shengxianArch.position.set(-2.5, 84.0, 140.0);
  shengxianArch.rotation.y = -0.05;
  root.add(shengxianArch);

  // =========================================================================
  // 三、【南天门与摩空阁 + 南北条石门庭 + 西翼悬崖红墙配殿群】 (0, 142.0, 50.0)
  // =========================================================================
  const nantianmenGroup = new THREE.Group();
  nantianmenGroup.position.set(0, 142.0, 50.0);
  root.add(nantianmenGroup);

  const ntmSouthCourt = new THREE.Mesh(new THREE.BoxGeometry(19.6, 6.0, 11.0), stoneMat);
  ntmSouthCourt.position.set(0, -2.96, 8.2);
  ntmSouthCourt.receiveShadow = true;
  nantianmenGroup.add(ntmSouthCourt);

  const ntmNorthCourt = new THREE.Mesh(new THREE.BoxGeometry(18.2, 6.0, 10.4), stoneMat);
  ntmNorthCourt.position.set(0, -2.96, -7.8);
  ntmNorthCourt.receiveShadow = true;
  nantianmenGroup.add(ntmNorthCourt);

  box(nantianmenGroup, stoneMat, [16, 3.2, 6], [0, -1.56, 0]);
  const gateWall = createArchedGateWall({
    width: 15.44,
    height: 7.52,
    depth: 10.02,
    archRadius: 2.10,
    archSpringY: 2.65,
    wallMat: crimsonWallMat,
    stoneMat,
  });
  nantianmenGroup.add(gateWall);

  for (const side of [-1, 1]) {
    box(nantianmenGroup, crimsonWallMat, [3.6, 5.1, 6.8], [side * 9.5, 2.54, 0]);
    box(nantianmenGroup, greyTileMat, [3.69, 0.28, 7.2], [side * 9.56, 5.18, 0]);
    box(nantianmenGroup, stoneMat, [3.58, 3.5, 7], [side * 9.51, -0.35, 0]);
  }
  const ntmPlaqueTex = createPlaqueTexture('南天門', { style: 'white_marble', rtl: true });
  const ntmFrameMat = new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.6 });
  const ntmPlaqueMat = new THREE.MeshStandardMaterial({ map: ntmPlaqueTex, roughness: 0.4, metalness: 0.2 });
  const ntmPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.25, 0.18),
    [ntmFrameMat, ntmFrameMat, ntmFrameMat, ntmFrameMat, ntmPlaqueMat, ntmFrameMat]
  );
  ntmPlaque.position.set(0, 6.28, 5.13);
  nantianmenGroup.add(ntmPlaque);

  const coupletMatR = new THREE.MeshStandardMaterial({ map: createCoupletTexture('門闢九霄仰步三天勝蹟'), roughness: 0.45 });
  const cRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 4.5, 0.14),
    [ntmFrameMat, ntmFrameMat, ntmFrameMat, ntmFrameMat, coupletMatR, ntmFrameMat]
  );
  cRight.position.set(3.18, 3.42, 5.34);
  nantianmenGroup.add(cRight);

  const coupletMatL = new THREE.MeshStandardMaterial({ map: createCoupletTexture('階崇萬級俯臨千嶂奇觀'), roughness: 0.45 });
  const cLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 4.5, 0.14),
    [ntmFrameMat, ntmFrameMat, ntmFrameMat, ntmFrameMat, coupletMatL, ntmFrameMat]
  );
  cLeft.position.set(-3.18, 3.42, 5.34);
  nantianmenGroup.add(cLeft);

  addLanternPair(nantianmenGroup, -4.6, 4.6, 6.2, 5.4, true);

  const mokongPavilion = createClassicalHall({
    width: 13.49,
    depth: 8.32,
    wallH: 3.65,
    plinthH: 0.35,
    roofH: 2.45,
    overhang: 1.55,
    doubleEave: true,
    wallMat: crimsonWallMat,
    stoneMat,
    caihuaMat,
    tileMat: yellowGlazeMat,
    ridgeMat: yellowRidgeMat,
    windowMat: windowGlowMat,
    plaqueText: '摩空閣',
    plaqueStyle: 'white_marble',
  });
  mokongPavilion.position.set(0, 7.52, 0);
  nantianmenGroup.add(mokongPavilion);

  // 西翼延伸红墙与间距充裕的两座青瓦配殿
  const westWingWall = new THREE.Mesh(new THREE.BoxGeometry(28.5, 9.6, 3.4), crimsonWallMat);
  westWingWall.position.set(-25.0, 1.8, 1.8);
  westWingWall.castShadow = true;
  westWingWall.receiveShadow = true;
  nantianmenGroup.add(westWingWall);

  const westHall1 = createClassicalHall({
    skirtDepth: 3.2,
    width: 9.8,
    depth: 6.0,
    wallH: 3.6,
    plinthH: 1.2,
    roofH: 2.6,
    overhang: 1.15,
    doubleEave: false,
    wallMat: crimsonWallMat,
    stoneMat,
    caihuaMat,
    tileMat: greyTileMat,
    ridgeMat: greyRidgeMat,
    windowMat: windowGlowMat,
  });
  westHall1.position.set(-19.2, 4.6, -1.2);
  nantianmenGroup.add(westHall1);

  const westHall2 = createClassicalHall({
    skirtDepth: 3.2,
    width: 8.4,
    depth: 5.8,
    wallH: 3.5,
    plinthH: 1.4,
    roofH: 2.5,
    overhang: 1.12,
    doubleEave: false,
    wallMat: crimsonWallMat,
    stoneMat,
    caihuaMat,
    tileMat: greyTileMat,
    ridgeMat: greyRidgeMat,
    windowMat: windowGlowMat,
  });
  westHall2.position.set(-31.8, 4.9, -1.3);
  nantianmenGroup.add(westHall2);

  // =========================================================================
  // 四、【天街 · 四柱三间盘龙石坊、条石古街长廊与平行对齐古肆客栈群】
  // =========================================================================
  const tianjieArch = createStoneArchway({
    fourPillars: true,
    title: '天街',
    stoneMat: balustradeMat,
    greyTileMat,
  });
  tianjieArch.position.set(14.2, 145.2, 29.8);
  // 垂直横跨天街步道，正面朝向南天门方向来客！
  tianjieArch.rotation.y = -1.285;
  // Extend the paving beyond both outer piers.
  box(tianjieArch, stoneMat, [12.2, 2.9, 2.3], [0, -1.58, 0]);
  root.add(tianjieArch);

  const tianjieTerraceGroup = new THREE.Group();
  tianjieTerraceGroup.position.set(35.5, 148.55, 20.2);
  tianjieTerraceGroup.rotation.y = 0.275; // 与天街严格平行！
  const tjSlabGeo = new THREE.BoxGeometry(45.0, 5.8, 14.2, 12, 1, 1);
  const tjPos = tjSlabGeo.attributes.position;
  for (let i = 0; i < tjPos.count; i++) {
    const lx = tjPos.getX(i);
    tjPos.setY(i, tjPos.getY(i) + lx * 0.148);
  }
  tjSlabGeo.computeVertexNormals();
  const tjSlabMesh = new THREE.Mesh(tjSlabGeo, stoneMat);
  tjSlabMesh.position.y = -3.12;
  tjSlabMesh.castShadow = true;
  tjSlabMesh.receiveShadow = true;
  tianjieTerraceGroup.add(tjSlabMesh);
  root.add(tianjieTerraceGroup);

  // 三座天街古肆茶楼：正门 (+Z) 全部以 rotY = +0.275 平行面向天街石板路，屋檐留足胡同间隙！
  const shopsConfig = [
    { x: 22.8, y: 146.9, z: 19.6, w: 8.6, d: 5.6, rotY: 0.275, plaque: '蓬萊驛' },
    { x: 34.2, y: 148.6, z: 16.2, w: 9.4, d: 5.8, rotY: 0.275, plaque: '白雲居' },
    { x: 45.4, y: 150.3, z: 12.9, w: 8.4, d: 5.6, rotY: 0.275, plaque: '岱宗茗' },
  ];
  shopsConfig.forEach((sc, idx) => {
    const shop = createClassicalHall({
      skirtDepth: 3.2,
      width: sc.w,
      depth: sc.d,
      wallH: 3.8 + (idx % 2) * 0.4,
      plinthH: 1.0,
      roofH: 2.35,
      overhang: 1.08,
      doubleEave: false,
      wallMat: crimsonWallMat,
      stoneMat,
      caihuaMat,
      tileMat: greyTileMat,
      ridgeMat: greyRidgeMat,
      windowMat: windowGlowMat,
      plaqueText: sc.plaque,
      plaqueStyle: 'royal_blue',
    });
    shop.position.set(sc.x, sc.y, sc.z);
    shop.rotation.y = sc.rotY;
    addLanternPair(shop, -sc.w * 0.36, sc.w * 0.36, 4.2, sc.d * 0.5 + 0.52, idx === 1);
    root.add(shop);
  });

  const bixiaGroup = new THREE.Group();
  bixiaGroup.position.set(80.0, 156.0, -10.0);
  root.add(bixiaGroup);

  // 满铺整座宫观院落的花岗岩条石大台基（顶面 y = 156.04m，高出开挖地面 0.62m，寸草不侵！）
  const bxFoundation = new THREE.Mesh(new THREE.BoxGeometry(39.6, 9.2, 46.8), stoneMat);
  bxFoundation.position.set(0, -4.56, -1.0);
  bxFoundation.castShadow = true;
  bxFoundation.receiveShadow = true;
  bixiaGroup.add(bxFoundation);

  const wallThick = 0.85;
  const wallHeight = 3.8;
  [-18.8, 18.8].forEach((wx) => {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallHeight, 44.8), crimsonWallMat);
    wMesh.position.set(wx, wallHeight * 0.5, -1.0);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    bixiaGroup.add(wMesh);
  });
  for (const side of [-1, 1]) {
    box(bixiaGroup, greyTileMat, [1.25, 0.26, 44.8], [side * 18.8, wallHeight + 0.09, -1]);
    box(bixiaGroup, greyTileMat, [13.4, 0.25, 5.88], [side * 12.6, 5.17, 19.55]);
  }
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(38.4, wallHeight + 2.4, wallThick), crimsonWallMat);
  northWall.position.set(0, (wallHeight + 2.4) * 0.5, -23.4);
  bixiaGroup.add(northWall);

  const southGateWall = createArchedGateWall({
    width: 38.4,
    height: 5.1,
    depth: 5.6,
    archRadius: 2.05,
    archSpringY: 2.05,
    wallMat: crimsonWallMat,
    stoneMat,
  });
  southGateWall.position.set(0, 0, 19.55);
  bixiaGroup.add(southGateWall);

  const shanmenPavilion = createClassicalHall({
    width: 11.2,
    depth: 5.2,
    wallH: 3.3,
    plinthH: 0.2,
    roofH: 2.45,
    overhang: 1.15,
    doubleEave: false,
    wallMat: crimsonWallMat,
    stoneMat,
    caihuaMat,
    tileMat: greyTileMat,
    ridgeMat: greyRidgeMat,
    windowMat: windowGlowMat,
    plaqueText: '碧霞祠',
    plaqueStyle: 'royal_blue',
  });
  shanmenPavilion.position.set(0, 5.1, 19.55);
  addLanternPair(shanmenPavilion, -4.0, 4.0, 3.0, 3.1, true);
  bixiaGroup.add(shanmenPavilion);

  [-1, 1].forEach((dir) => {
    const tower = createClassicalHall({
      width: 4.6,
      depth: 4.6,
      wallH: 4.6,
      plinthH: 0.8,
      roofH: 2.15,
      overhang: 0.95,
      doubleEave: true,
      wallMat: crimsonWallMat,
      stoneMat,
      caihuaMat,
      tileMat: greyTileMat,
      ridgeMat: greyRidgeMat,
      windowMat: windowGlowMat,
    });
    tower.position.set(dir * 13.8, 0.04, 12.6);
    bixiaGroup.add(tower);

    const stelePavilion = createClassicalHall({
      width: 3.8,
      depth: 3.8,
      wallH: 2.9,
      plinthH: 0.7,
      roofH: 1.95,
      overhang: 0.88,
      doubleEave: false,
      wallMat: crimsonWallMat,
      stoneMat,
      caihuaMat,
      tileMat: yellowGlazeMat,
      ridgeMat: yellowRidgeMat,
    });
    stelePavilion.position.set(dir * 6.9, 0.04, 8.6);
    bixiaGroup.add(stelePavilion);

    const sideHall = createClassicalHall({
      width: 10.4,
      depth: 4.8,
      wallH: 3.5,
      plinthH: 0.8,
      roofH: 2.25,
      overhang: 0.95,
      doubleEave: false,
      wallMat: crimsonWallMat,
      stoneMat,
      caihuaMat,
      tileMat: greyTileMat,
      ridgeMat: greyRidgeMat,
      windowMat: windowGlowMat,
    });
    sideHall.position.set(dir * 14.0, 0.04, -2.0);
    sideHall.rotation.y = dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    bixiaGroup.add(sideHall);
  });

  // 院心大铜香炉与明代万历/嘉靖双铜碑（配独立石须弥座）
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x78643c,
    roughness: 0.34,
    metalness: 0.80,
  });
  const censerPedestal = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 2.8), balustradeMat);
  censerPedestal.position.set(0, 0.3, -1.2);
  bixiaGroup.add(censerPedestal);

  const bowl = new THREE.LatheGeometry([
    [0, 0.98], [0.64, 0.98], [1.02, 1.28], [1.04, 1.65], [0.94, 1.8],
    [1.12, 1.9], [1.12, 2.04], [0.96, 2.04], [0.88, 1.65], [0, 1.63],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);
  const censer = new THREE.Mesh(bowl, bronzeMat);
  censer.position.z = -1.2;
  censer.castShadow = true;
  bixiaGroup.add(censer);
  for (let i = 0; i < 3; i++) {
    const a = (2 * Math.PI * i) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.58, 8), bronzeMat);
    leg.position.set(0.53 * Math.sin(a), 0.84, 0.53 * Math.cos(a) - 1.2);
    bixiaGroup.add(leg);
  }
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 6, 18), bronzeMat);
    handle.position.set(1.06 * side, 1.82, -1.2);
    bixiaGroup.add(handle);
  }

  [-4.8, 4.8].forEach((bx) => {
    const steleBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.9), balustradeMat);
    steleBase.position.set(bx, 0.32, -4.2);
    bixiaGroup.add(steleBase);

    const bronzeStele = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.5, 0.4), bronzeMat);
    bronzeStele.position.set(bx, 2.35, -4.2);
    bronzeStele.castShadow = true;
    bixiaGroup.add(bronzeStele);
  });

  const mainTerrace = new THREE.Mesh(new THREE.BoxGeometry(26.4, 2.6, 13.6), stoneMat);
  mainTerrace.position.set(0, 1.32, -15.6);
  mainTerrace.castShadow = true;
  mainTerrace.receiveShadow = true;
  bixiaGroup.add(mainTerrace);

  for (let i = 1; i <= 12; i++) {
    const h = 2.58 * i / 13;
    box(bixiaGroup, balustradeMat, [5.8, h, 0.32], [0, 0.04 + h / 2, -8.8 + (12.5 - i) * 0.32]);
  }

  const bixiaMainHall = createClassicalHall({
    width: 18.8,
    depth: 10.0,
    wallH: 5.2,
    plinthH: 0.8,
    roofH: 4.3,
    overhang: 1.78,
    doubleEave: true,
    wallMat: crimsonWallMat,
    stoneMat,
    caihuaMat,
    tileMat: goldenBronzeTileMat,
    ridgeMat: goldenBronzeRidgeMat,
    windowMat: windowGlowMat,
    plaqueText: '贊化東皇',
    plaqueStyle: 'royal_blue',
  });
  bixiaMainHall.position.set(0, 2.6, -15.8);
  addLanternPair(bixiaMainHall, -6.2, 6.2, 5.0, 5.6, true);
  bixiaGroup.add(bixiaMainHall);

  // =========================================================================
  // 六、【玉皇顶 · 1545米泰山极顶庙宇、极顶石碑与古登封台】 (0, 193.2, -95.0)
  // =========================================================================
  const yuhuangGroup = new THREE.Group();
  yuhuangGroup.position.set(0, 193.2, -95.0);
  root.add(yuhuangGroup);

  // 宽阔四方收分条石极顶高台（顶面 y = 193.24m，高于清表地面 0.62m，开阔无遮挡！）
  const yhFortGeo = new THREE.CylinderGeometry(14.8, 17.8, 8.6, 4);
  yhFortGeo.rotateY(Math.PI * 0.25);
  const yhFort = new THREE.Mesh(yhFortGeo, stoneMat);
  yhFort.scale.set(1.36, 1.0, 1.28);
  yhFort.position.set(0, -4.26, 0);
  yhFort.castShadow = true;
  yhFort.receiveShadow = true;
  yuhuangGroup.add(yhFort);

  // Granite courtyard edging leaves the central stair approach open.
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 10; i++) {
      const z = -12.6 + i * 2.52;
      box(yuhuangGroup, balustradeMat, [0.28, 1.08, 0.28], [side * 13.63, 0.57, z]);
      if (i < 10) {
        box(yuhuangGroup, stoneMat, [0.22, 0.56, 2.34], [side * 13.63, 0.55, z + 1.26]);
      }
    }
    box(yuhuangGroup, stoneMat, [9.95, 0.68, 0.38], [side * 8.62, 0.37, 12.6]);
    box(yuhuangGroup, balustradeMat, [10.18, 0.15, 0.48], [side * 8.62, 0.78, 12.6]);
    for (let i = 0; i < 4; i++) {
      box(yuhuangGroup, balustradeMat, [0.3, 1.08, 0.4], [side * (3.65 + i * 2.5), 0.57, 12.6]);
    }
  }
  box(yuhuangGroup, crimsonWallMat, [27.4, 2.1, 0.58], [0, 1.08, -12.68]);
  box(yuhuangGroup, greyTileMat, [27.64, 0.24, 0.9], [0, 2.23, -12.68]);

  const yuhuangHall = createClassicalHall({
    width: 12.4,
    depth: 6.6,
    wallH: 4.1,
    plinthH: 0.9,
    roofH: 2.95,
    overhang: 1.24,
    doubleEave: false,
    wallMat: crimsonWallMat,
    stoneMat,
    caihuaMat,
    tileMat: greyTileMat,
    ridgeMat: greyRidgeMat,
    windowMat: windowGlowMat,
    plaqueText: '玉皇頂',
    plaqueStyle: 'royal_blue',
  });
  yuhuangHall.position.set(0, 0.04, -7.2);
  addLanternPair(yuhuangHall, -4.2, 4.2, 4.2, 3.8, true);
  yuhuangGroup.add(yuhuangHall);

  [-10.4, 10.4].forEach((tx) => {
    const sidePav = createClassicalHall({
      width: 4.2,
      depth: 4.2,
      wallH: 2.95,
      plinthH: 0.6,
      roofH: 1.95,
      overhang: 0.86,
      doubleEave: false,
      wallMat: crimsonWallMat,
      stoneMat,
      caihuaMat,
      tileMat: greyTileMat,
      ridgeMat: greyRidgeMat,
      windowMat: windowGlowMat,
    });
    sidePav.position.set(tx, 0.04, 2.2);
    yuhuangGroup.add(sidePav);
  });

  // 院心「泰山極頂 1545米」石碑与八角祈福护栏
  const jidingTex = createVerticalSteleTexture(['泰', '山', '極', '頂'], ['1', '5', '4', '5', '米'], 1545);
  const jidingStele = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.65, 0.45),
    [
      stoneMat, stoneMat, stoneMat, stoneMat,
      new THREE.MeshStandardMaterial({ map: jidingTex, roughness: 0.8 }),
      stoneMat,
    ]
  );
  jidingStele.position.set(0, 1.54, 2.4);
  jidingStele.castShadow = true;
  yuhuangGroup.add(jidingStele);

  box(yuhuangGroup, stoneMat, [1.56, 0.26, 1.08], [0, 0.17, 2.4]);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    for (const h of [0.32, 0.94]) {
      const rail = box(yuhuangGroup, balustradeMat, [0.16, 0.18, 1.78],
        [2.16 * Math.cos(a), h, 2.4 + 2.16 * Math.sin(a)]);
      rail.rotation.y = -a;
    }
  }

  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xc92519, roughness: 0.6 });
  for (let a = 0; a < 8; a++) {
    const theta = (a / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.18, 0.24), balustradeMat);
    post.position.set(Math.cos(theta) * 2.34, 0.63, 2.4 + Math.sin(theta) * 2.34);
    yuhuangGroup.add(post);

    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.14), goldenBronzeRidgeMat);
    lock.position.set(Math.cos(theta + 0.35) * 2.23, 0.90, 2.4 + Math.sin(theta + 0.35) * 2.23);
    lock.rotation.y = -theta;
    yuhuangGroup.add(lock);

    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.07), ribbonMat);
    rib.position.set(Math.cos(theta + 0.45) * 2.23, 0.70, 2.4 + Math.sin(theta + 0.45) * 2.23);
    yuhuangGroup.add(rib);
  }

  // 西南侧帝王封禅祭天【古登封臺】（移出正殿外，醒目独立展示！）
  const dengfengAltar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 3.8), balustradeMat);
  dengfengAltar.position.set(-8.4, 0.56, 8.0);
  dengfengAltar.castShadow = true;
  dengfengAltar.receiveShadow = true;
  yuhuangGroup.add(dengfengAltar);

  const dengfengTex = createVerticalSteleTexture(['古', '登', '封', '臺'], [], 1770);
  const dengfengStele = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 2.35, 0.4),
    [
      stoneMat, stoneMat, stoneMat, stoneMat,
      new THREE.MeshStandardMaterial({ map: dengfengTex, roughness: 0.82 }),
      stoneMat,
    ]
  );
  dengfengStele.position.set(-8.4, 2.22, 8.0);
  dengfengStele.castShadow = true;
  yuhuangGroup.add(dengfengStele);

  // A fixed masonry scale keeps the courses on a single voussoir and a
  // full courtyard from stretching to the same number of stones.
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.material !== stoneMat) return;
    const { position, normal, uv } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const u = Math.abs(normal.getX(i)) > 0.7 ? z : x;
      const v = Math.abs(normal.getY(i)) > 0.7 ? z : y;
      uv.setXY(i, u / 16, v / 7.2);
    }
  });
  return {
    group: root,
    nightPointLights,
    windowGlowMat,
    lanternGlowMat,
  };
}
