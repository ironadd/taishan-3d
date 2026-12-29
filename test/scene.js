import { createTaishanArchitecture } from '../src/world/architecture.js';
import { createTaishanRocksAndMonoliths } from '../src/world/rocks.js';
import { createTaishanTerrain } from '../src/world/terrain.js';
import { createTaishanVegetation } from '../src/world/vegetation.js';
import { createNavigation } from '../src/world/navigation.js';

// Textures don't affect contact geometry. Only the Canvas drawing API is
// stubbed so these checks can exercise the actual scene in Node without WebGL.
export function scene() {
  const ctx = new Proxy({}, { get: () => () => ctx });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const textures = new Proxy({}, { get: () => new Proxy({}, { get: () => null }) });
    const arch = createTaishanArchitecture(textures).group;
    const terrain = createTaishanTerrain({});
    const rocks = createTaishanRocksAndMonoliths(textures);
    const trees = createTaishanVegetation({}, textures);
    return { arch, terrain, rocks, nav: createNavigation(terrain, arch, rocks, trees) };
  } finally {
    delete globalThis.document;
  }
}
