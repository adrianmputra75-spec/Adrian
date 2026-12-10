import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  dispose: () => void;
}

/**
 * Probe WebGL2 renderer string to detect software rasterizers (SwiftShader/llvmpipe/WARP).
 * Keeps scene content identical while letting callers scale expensive shadow/AA passes safely.
 */
export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Generate procedural studio/IBL reflections via RoomEnvironment + PMREMGenerator
 * so metallic bicycle tubes, brake rotors, spokes, chrome stanchions, and glass facades render accurately.
 */
export function applyRoomEnvironmentIBL(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): () => void {
  try {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    return () => {
      if (scene.environment === envTarget.texture) {
        scene.environment = null;
      }
      envTarget.dispose();
    };
  } catch (err) {
    console.warn('RoomEnvironment IBL unavailable on this WebGL context:', err);
    return () => {};
  }
}

function deterministicHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Build a tangent-space normal map DataTexture from a grayscale height buffer.
 */
function buildNormalMapFromHeight(
  heights: Float32Array,
  size: number,
  strength: number,
  wrap: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => {
    const sx = ((x % size) + size) % size;
    const sy = ((y % size) + size) % size;
    return heights[sy * size + sx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y - 1);
      const hU = sample(x, y + 1);

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const normalTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  normalTex.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  normalTex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  normalTex.repeat.set(repeatX, repeatY);
  normalTex.anisotropy = maxAnisotropy;
  normalTex.generateMipmaps = true;
  normalTex.minFilter = THREE.LinearMipmapLinearFilter;
  normalTex.magFilter = THREE.LinearFilter;
  normalTex.needsUpdate = true;
  return normalTex;
}

/**
 * Procedural PBR Texture Set for Smooth Urban Asphalt + Concrete Curb Shoulders.
 * Designed for the main downhill road ribbon (UV u in [0..1] spans outer-left concrete apron -> curb -> asphalt -> curb -> outer-right concrete apron).
 */
export function createAsphaltRoadPbrMaps(
  maxAnisotropy: number,
  repeatY = 38
): PbrTextureSet {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Smooth urban concrete apron + sidewalk borders (0..96 and 416..512)
  aCtx.fillStyle = '#475569';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8'; // ~0.78 roughness for brushed concrete
  rCtx.fillRect(0, 0, size, size);

  // Subtle concrete slab tonal variation & expansion joints on outer sidewalks
  for (let y = 0; y < size; y += 64) {
    aCtx.fillStyle = (y / 64) % 2 === 0 ? '#526074' : '#465468';
    aCtx.fillRect(0, y, 96, 62);
    aCtx.fillRect(416, y, 96, 62);

    aCtx.fillStyle = '#334155';
    aCtx.fillRect(0, y + 62, 96, 2);
    aCtx.fillRect(416, y + 62, 96, 2);

    rCtx.fillStyle = '#dcdcdc';
    rCtx.fillRect(0, y + 62, 96, 2);
    rCtx.fillRect(416, y + 62, 96, 2);
  }

  // Raised concrete curb bevel border highlight
  aCtx.fillStyle = '#64748b';
  aCtx.fillRect(84, 0, 12, size);
  aCtx.fillRect(416, 0, 12, size);
  aCtx.fillStyle = '#1e293b';
  aCtx.fillRect(94, 0, 4, size);
  aCtx.fillRect(414, 0, 4, size);

  // Smooth dark asphalt carriageway (98..414)
  const asphaltGrad = aCtx.createLinearGradient(98, 0, 414, 0);
  asphaltGrad.addColorStop(0.0, '#1a2230');
  asphaltGrad.addColorStop(0.22, '#222c3d');
  asphaltGrad.addColorStop(0.5, '#1e2736');
  asphaltGrad.addColorStop(0.78, '#222c3d');
  asphaltGrad.addColorStop(1.0, '#1a2230');
  aCtx.fillStyle = asphaltGrad;
  aCtx.fillRect(98, 0, 316, size);

  // Matching asphalt roughness gradient (polishing sheen in tire lanes)
  const roughGrad = rCtx.createLinearGradient(98, 0, 414, 0);
  roughGrad.addColorStop(0.0, '#a8a8a8'); // 0.66 near gutter
  roughGrad.addColorStop(0.26, '#6e6e6e'); // 0.43 polished left lane
  roughGrad.addColorStop(0.5, '#969696'); // 0.59 crown
  roughGrad.addColorStop(0.74, '#6e6e6e'); // 0.43 polished right lane
  roughGrad.addColorStop(1.0, '#a8a8a8');
  rCtx.fillStyle = roughGrad;
  rCtx.fillRect(98, 0, 316, size);

  // Micro aggregate mineral grain & height buffer for normal map
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const h = deterministicHash(x, y);
      const inAsphalt = x >= 98 && x <= 414;
      const inCurbSeam = (x >= 92 && x <= 98) || (x >= 414 && x <= 420);

      let elev = inAsphalt ? h * 0.42 : 0.65 + h * 0.25;
      if (inCurbSeam) elev = 0.15;
      if (!inAsphalt && y % 64 >= 62) elev = 0.2;

      heights[y * size + x] = elev;
      heights[y * size + Math.min(size - 1, x + 1)] = elev;
      heights[Math.min(size - 1, y + 1) * size + x] = elev;
      heights[Math.min(size - 1, y + 1) * size + Math.min(size - 1, x + 1)] = elev;

      if (inAsphalt && h > 0.72) {
        aCtx.fillStyle = h > 0.9 ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.28)';
        aCtx.fillRect(x, y, 2, 2);
      } else if (!inAsphalt && h > 0.68) {
        aCtx.fillStyle = 'rgba(203, 213, 225, 0.12)';
        aCtx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Crisp thermoplastic road edge lines
  aCtx.fillStyle = '#f8fafc';
  aCtx.fillRect(104, 0, 9, size);
  aCtx.fillRect(399, 0, 9, size);
  rCtx.fillStyle = '#585858'; // Smooth reflective road paint
  rCtx.fillRect(104, 0, 9, size);
  rCtx.fillRect(399, 0, 9, size);

  // Crisp golden dashed centerline
  aCtx.fillStyle = '#facc15';
  rCtx.fillStyle = '#525252';
  for (let d = 12; d < size; d += 96) {
    aCtx.fillRect(250, d, 12, 54);
    rCtx.fillRect(250, d, 12, 54);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const normalMap = buildNormalMapFromHeight(
    heights,
    size,
    1.8,
    true,
    1,
    repeatY,
    maxAnisotropy
  );
  normalMap.wrapS = THREE.ClampToEdgeWrapping;

  return {
    map,
    roughnessMap,
    normalMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
    },
  };
}

/**
 * Procedural PBR Texture Set for Modern Urban Concrete Plaza & Sidewalk Ground Terrain.
 */
export function createUrbanConcretePbrMaps(
  maxAnisotropy: number,
  repeatX = 48,
  repeatY = 48
): PbrTextureSet {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base urban concrete tone
  aCtx.fillStyle = '#334155';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c4c4c4'; // Matte concrete ~0.77 roughness
  rCtx.fillRect(0, 0, size, size);

  // Asphalt avenue bands crossing the urban district grid
  aCtx.fillStyle = '#1e293b';
  for (let i = 0; i < size; i += 128) {
    aCtx.fillRect(i, 0, 22, size);
    aCtx.fillRect(0, i, size, 22);
    rCtx.fillStyle = '#888888';
    rCtx.fillRect(i, 0, 22, size);
    rCtx.fillRect(0, i, size, 22);
  }

  // Architectural concrete pavers inside each block
  const heights = new Float32Array(size * size);
  for (let bx = 22; bx < size; bx += 128) {
    for (let by = 22; by < size; by += 128) {
      const alt = ((bx + by) / 128) % 2 === 0;
      aCtx.fillStyle = alt ? '#475569' : '#3b4a61';
      aCtx.fillRect(bx + 2, by + 2, 102, 102);

      rCtx.fillStyle = alt ? '#b8b8b8' : '#c8c8c8';
      rCtx.fillRect(bx + 2, by + 2, 102, 102);

      // Inner architectural concrete plaza inset
      aCtx.strokeStyle = '#64748b';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(bx + 12, by + 12, 82, 82);

      // Sub-paver joints
      aCtx.fillStyle = '#293548';
      aCtx.fillRect(bx + 52, by + 2, 2, 102);
      aCtx.fillRect(bx + 2, by + 52, 102, 2);
    }
  }

  // Crosswalk stripes at urban street intersections
  aCtx.fillStyle = '#e2e8f0';
  for (let x = 36; x < size; x += 256) {
    for (let c = 0; c < 5; c++) {
      aCtx.fillRect(x + c * 14, 4, 7, 14);
    }
  }

  // Micro surface grain for concrete + asphalt heightfield
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const h = deterministicHash(x, y);
      const isStreet = x % 128 < 22 || y % 128 < 22;
      const isJoint = !isStreet && (x % 64 < 2 || y % 64 < 2);
      const elev = isJoint ? 0.12 : isStreet ? 0.25 + h * 0.3 : 0.65 + h * 0.28;

      heights[y * size + x] = elev;
      heights[y * size + Math.min(size - 1, x + 1)] = elev;
      heights[Math.min(size - 1, y + 1) * size + x] = elev;
      heights[Math.min(size - 1, y + 1) * size + Math.min(size - 1, x + 1)] = elev;

      if (h > 0.78) {
        aCtx.fillStyle = isStreet ? 'rgba(15, 23, 42, 0.22)' : 'rgba(226, 232, 240, 0.08)';
        aCtx.fillRect(x, y, 2, 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const normalMap = buildNormalMapFromHeight(
    heights,
    size,
    1.6,
    true,
    repeatX,
    repeatY,
    maxAnisotropy
  );

  return {
    map,
    roughnessMap,
    normalMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
    },
  };
}

/**
 * Generates a soft elliptical dark contact-shadow alpha texture for placing directly under bike tires.
 */
export function createRadialContactShadowTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Two overlapping tire contact patches + soft bike frame drop shadow
  const frameGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.46);
  frameGrad.addColorStop(0.0, 'rgba(2, 6, 23, 0.78)');
  frameGrad.addColorStop(0.45, 'rgba(2, 6, 23, 0.45)');
  frameGrad.addColorStop(0.8, 'rgba(2, 6, 23, 0.14)');
  frameGrad.addColorStop(1.0, 'rgba(2, 6, 23, 0.0)');

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(0.65, 1.0);
  ctx.translate(-w * 0.5, -h * 0.5);
  ctx.fillStyle = frameGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an Asphalt + Urban Concrete Curb circular showcase floor stage for the LGB 3D Model Previewer.
 * Top asphalt riding surface rests at exact y = 0.00 so bottom-grounded tires touch flush with zero gap.
 */
export function createUrbanPreviewStage(maxAnisotropy: number): {
  stageGroup: THREE.Group;
  dispose: () => void;
} {
  const stageGroup = new THREE.Group();
  const roadMaps = createAsphaltRoadPbrMaps(maxAnisotropy, 1.4);
  const concreteMaps = createUrbanConcretePbrMaps(maxAnisotropy, 3, 3);

  // 1. Main Smooth Asphalt Riding Deck (top face at exact y = 0.00)
  const asphaltGeo = new THREE.CylinderGeometry(1.78, 1.82, 0.08, 64);
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: roadMaps.map,
    roughnessMap: roadMaps.roughnessMap,
    normalMap: roadMaps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.72,
    metalness: 0.08,
    envMapIntensity: 1.0,
  });
  const asphaltPad = new THREE.Mesh(asphaltGeo, asphaltMat);
  asphaltPad.position.y = -0.04;
  asphaltPad.receiveShadow = true;
  stageGroup.add(asphaltPad);

  // 2. Surrounding Urban Concrete Plaza Deck (stepped cleanly below asphalt curb at y = -0.015)
  const concreteGeo = new THREE.CylinderGeometry(2.55, 2.65, 0.12, 64);
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.map,
    roughnessMap: concreteMaps.roughnessMap,
    normalMap: concreteMaps.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.86,
    metalness: 0.05,
    envMapIntensity: 0.85,
  });
  const concreteBase = new THREE.Mesh(concreteGeo, concreteMat);
  concreteBase.position.y = -0.075;
  concreteBase.receiveShadow = true;
  stageGroup.add(concreteBase);

  // 3. Brushed Steel Curb Trim Ring separating asphalt & concrete plaza
  const trimGeo = new THREE.TorusGeometry(1.80, 0.022, 12, 64);
  trimGeo.rotateX(Math.PI / 2);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.88,
  });
  const trimRing = new THREE.Mesh(trimGeo, trimMat);
  trimRing.position.y = -0.008;
  trimRing.receiveShadow = true;
  stageGroup.add(trimRing);

  // 4. Outer Urban Plaza Rim Accent
  const outerRimGeo = new THREE.TorusGeometry(2.56, 0.018, 10, 64);
  outerRimGeo.rotateX(Math.PI / 2);
  const outerRimMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.75,
  });
  const outerRim = new THREE.Mesh(outerRimGeo, outerRimMat);
  outerRim.position.y = -0.016;
  stageGroup.add(outerRim);

  return {
    stageGroup,
    dispose: () => {
      asphaltGeo.dispose();
      asphaltMat.dispose();
      concreteGeo.dispose();
      concreteMat.dispose();
      trimGeo.dispose();
      trimMat.dispose();
      outerRimGeo.dispose();
      outerRimMat.dispose();
      roadMaps.dispose();
      concreteMaps.dispose();
    },
  };
}
