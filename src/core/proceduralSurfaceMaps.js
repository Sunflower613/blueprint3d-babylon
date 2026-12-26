import { Color3, RawTexture, Texture } from './babylon.js';

const VALID_SURFACE_DETAIL_LEVELS = new Set(['low', 'medium', 'high', 'ultra']);

export const SURFACE_DETAIL_PROFILES = Object.freeze({
  low: Object.freeze({
    enabled: false,
    useBumpMap: false,
    maxMapSize: 0,
    anisotropy: 2
  }),
  medium: Object.freeze({
    enabled: true,
    useBumpMap: true,
    maxMapSize: 256,
    anisotropy: 4
  }),
  high: Object.freeze({
    enabled: true,
    useBumpMap: true,
    maxMapSize: 512,
    anisotropy: 4
  }),
  ultra: Object.freeze({
    enabled: true,
    useBumpMap: true,
    maxMapSize: 1024,
    anisotropy: 8
  })
});

export function normalizeSurfaceDetailLevel(level) {
  return VALID_SURFACE_DETAIL_LEVELS.has(level) ? level : 'high';
}

export function getSceneSurfaceDetailLevel(scene) {
  return normalizeSurfaceDetailLevel(scene?._blueprintSurfaceDetailLevel || 'high');
}

export function getSurfaceDetailProfile(level) {
  return SURFACE_DETAIL_PROFILES[normalizeSurfaceDetailLevel(level)];
}

/**
 * 按材质品类推断温和克制的微表面凹凸参数
 * 墙纸/海报保持平滑（bumpLevel=0），砖石/木纹/织物仅保留低强度、去噪后的细微起伏，避免出现“麻麻赖赖”的颗粒感
 */
export function resolveMaterialSurfaceProfile(descriptor = {}) {
  const id = String(descriptor.id || '').toLowerCase();
  const src = String(descriptor.src || '').toLowerCase();
  const category = String(descriptor.category || '').toLowerCase();
  const key = `${category} ${id} ${src}`;

  if (key.includes('poster_') || key.includes('wallpaper') || key.includes('wallmap')) {
    return { bumpLevel: 0, normalStrength: 0, specularTint: 0.08, specularPower: 32 };
  }
  if (key.includes('marble') || key.includes('gloss')) {
    return { bumpLevel: 0.06, normalStrength: 0.45, specularTint: 0.16, specularPower: 48 };
  }
  if (key.includes('brick') || key.includes('tile')) {
    return { bumpLevel: 0.20, normalStrength: 0.95, specularTint: 0.08, specularPower: 24 };
  }
  if (key.includes('stone') || key.includes('rock') || key.includes('sand') || key.includes('earth') || key.includes('terrazzo') || key.includes('grass')) {
    return { bumpLevel: 0.18, normalStrength: 0.85, specularTint: 0.07, specularPower: 20 };
  }
  if (key.includes('wood') || key.includes('oak') || key.includes('plank') || key.includes('parquet')) {
    return { bumpLevel: 0.12, normalStrength: 0.65, specularTint: 0.12, specularPower: 36 };
  }
  if (key.includes('fabric') || key.includes('knit') || key.includes('weave') || key.includes('rug') || key.includes('pile')) {
    return { bumpLevel: 0.16, normalStrength: 0.75, specularTint: 0.04, specularPower: 12 };
  }
  return { bumpLevel: 0.10, normalStrength: 0.55, specularTint: 0.08, specularPower: 28 };
}

/**
 * 3x3 高斯平滑预滤波，去除 JPEG 压缩块与高频像素噪点，只保留真实拼缝与纹理大结构
 */
export function smoothHeightField(heightField, width, height, passes = 2) {
  let current = heightField;
  let next = new Float32Array(width * height);
  const sample = (buf, x, y) => {
    const wx = ((x % width) + width) % width;
    const wy = ((y % height) + height) % height;
    return buf[wy * width + wx];
  };

  for (let p = 0; p < passes; p += 1) {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const sum =
          sample(current, x - 1, y - 1) * 1 +
          sample(current, x, y - 1) * 2 +
          sample(current, x + 1, y - 1) * 1 +
          sample(current, x - 1, y) * 2 +
          sample(current, x, y) * 4 +
          sample(current, x + 1, y) * 2 +
          sample(current, x - 1, y + 1) * 1 +
          sample(current, x, y + 1) * 2 +
          sample(current, x + 1, y + 1) * 1;
        next[y * width + x] = sum / 16;
      }
    }
    const tmp = current;
    current = next;
    next = tmp;
  }

  return current;
}

/**
 * 通用 Sobel 3x3 高度图转切线空间法线 RGB 缓冲
 */
export function computeSobelNormalRGB(heightField, width, height, strength = 0.75) {
  const out = new Uint8Array(width * height * 3);
  const sample = (x, y) => {
    const wx = ((x % width) + width) % width;
    const wy = ((y % height) + height) % height;
    return heightField[wy * width + wx];
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * width + x) * 3;
      out[idx] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      out[idx + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      out[idx + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
    }
  }

  return out;
}

function getProceduralCache(scene) {
  if (!scene._blueprintProceduralMapCache) {
    scene._blueprintProceduralMapCache = new Map();
  }
  return scene._blueprintProceduralMapCache;
}

function isTextureAlive(scene, texture) {
  if (!texture || texture.isDisposed) return false;
  if (scene && Array.isArray(scene.textures)) {
    return scene.textures.includes(texture);
  }
  return texture._texture !== null;
}

function extractImageSourceFromTexture(texture) {
  const internal = texture?.getInternalTexture?.();
  const candidates = [
    internal?._workingCanvas,
    internal?._htmlImage
  ];
  for (const source of candidates) {
    if (source && source.width > 0 && source.height > 0) return source;
  }
  return null;
}

function loadHtmlImageForProceduralMaps(src) {
  if (!src || typeof Image === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function deriveNormalMapFromImageElement(scene, img, cacheKey, { maxSize, normalStrength }) {
  if (typeof document === 'undefined' || !img || !scene || scene.isDisposed) return null;
  const srcWidth = img.naturalWidth || img.width || 0;
  const srcHeight = img.naturalHeight || img.height || 0;
  if (srcWidth < 2 || srcHeight < 2) return null;

  const scale = Math.min(1, maxSize / Math.max(srcWidth, srcHeight));
  const width = Math.max(8, Math.round(srcWidth * scale));
  const height = Math.max(8, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  try {
    ctx.drawImage(img, 0, 0, width, height);
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const rawHeight = new Float32Array(width * height);
    for (let i = 0; i < width * height; i += 1) {
      const offset = i * 4;
      rawHeight[i] = (rgba[offset] * 0.2126 + rgba[offset + 1] * 0.7152 + rgba[offset + 2] * 0.0722) / 255;
    }

    // 先做 2 遍 3x3 高斯去噪，彻底消除高频麻点和 JPEG 块状伪影
    const smoothedHeight = smoothHeightField(rawHeight, width, height, 2);
    const normalPixels = computeSobelNormalRGB(smoothedHeight, width, height, normalStrength);

    const normalTexture = RawTexture.CreateRGBTexture(
      normalPixels,
      width,
      height,
      scene,
      true,
      false,
      Texture.TRILINEAR_SAMPLINGMODE
    );
    normalTexture.name = `${cacheKey}_normal`;

    return { normalTexture };
  } catch (_ignored) {
    return null;
  }
}

function getOrCreateDerivedNormalMap(scene, src, baseTexture, maxSize, normalStrength) {
  if (!scene || scene.isDisposed || !src || maxSize <= 0 || normalStrength <= 0) {
    return Promise.resolve(null);
  }
  const cache = getProceduralCache(scene);
  const cacheKey = `${src}|${maxSize}|${normalStrength.toFixed(2)}`;
  const existing = cache.get(cacheKey);
  if (existing) {
    if (existing instanceof Promise) return existing;
    if (isTextureAlive(scene, existing.normalTexture)) {
      return Promise.resolve(existing);
    }
  }

  const inlineImage = extractImageSourceFromTexture(baseTexture);
  if (inlineImage) {
    const derived = deriveNormalMapFromImageElement(scene, inlineImage, cacheKey, { maxSize, normalStrength });
    if (derived) cache.set(cacheKey, derived);
    return Promise.resolve(derived);
  }

  const pending = loadHtmlImageForProceduralMaps(src).then((img) => {
    if (!img || scene.isDisposed) {
      cache.delete(cacheKey);
      return null;
    }
    const derived = deriveNormalMapFromImageElement(scene, img, cacheKey, { maxSize, normalStrength });
    if (derived) {
      cache.set(cacheKey, derived);
      return derived;
    }
    cache.delete(cacheKey);
    return null;
  });
  cache.set(cacheKey, pending);
  return pending;
}

function disposeOwnedProceduralClones(material) {
  const owned = material?._blueprintProceduralOwnedTextures;
  if (!owned) return;
  if (owned.bump) {
    if (material.bumpTexture === owned.bump) material.bumpTexture = null;
    try { owned.bump.dispose(); } catch (_ignored) {}
  }
  material._blueprintProceduralOwnedTextures = null;
}

function bindProceduralDisposalOnce(material) {
  if (!material || material._blueprintProceduralDisposeBound) return;
  material._blueprintProceduralDisposeBound = true;
  material.onDisposeObservable.addOnce(() => {
    disposeOwnedProceduralClones(material);
  });
}

function syncTextureMapping(targetTexture, referenceTexture, anisotropy) {
  if (!targetTexture) return;
  if (referenceTexture) {
    targetTexture.uScale = referenceTexture.uScale;
    targetTexture.vScale = referenceTexture.vScale;
    targetTexture.uOffset = referenceTexture.uOffset;
    targetTexture.vOffset = referenceTexture.vOffset;
    targetTexture.wrapU = referenceTexture.wrapU;
    targetTexture.wrapV = referenceTexture.wrapV;
  }
  targetTexture.anisotropicFilteringLevel = anisotropy;
}

/**
 * 根据当前场景的微表面细节档位，为贴图材质按需挂载温和、去噪后的程序化法线贴图与各向异性过滤
 * 纯色涂料/白墙保持干净丝滑，不再叠加高频颗粒噪点
 */
export function applySurfaceDetailToMaterial(scene, material, level = getSceneSurfaceDetailLevel(scene)) {
  if (!scene || !material || material.isDisposed) return;
  const descriptor = material.metadata?.blueprintMaterial;
  const surfaceConfig = material.metadata?.blueprintSurfaceConfig || {};
  if (!descriptor) return;

  const normalizedLevel = normalizeSurfaceDetailLevel(level);
  const profile = getSurfaceDetailProfile(normalizedLevel);
  const kind = descriptor.kind;

  if (kind === 'emissive' || kind === 'glass' || kind === 'stained-glass' || kind === 'mirror' || kind === 'metal') {
    if (material.diffuseTexture) {
      material.diffuseTexture.anisotropicFilteringLevel = profile.anisotropy;
    }
    return;
  }

  disposeOwnedProceduralClones(material);
  bindProceduralDisposalOnce(material);

  const requestToken = (material._blueprintProceduralToken || 0) + 1;
  material._blueprintProceduralToken = requestToken;

  if (kind === 'texture' && descriptor.src && material.diffuseTexture) {
    material.diffuseTexture.anisotropicFilteringLevel = profile.anisotropy;
    const surfaceProfile = resolveMaterialSurfaceProfile(descriptor);

    if (!descriptor.reflective) {
      const spec = profile.enabled ? surfaceProfile.specularTint : 0.08;
      material.specularColor = new Color3(spec, spec, spec);
      material.specularPower = surfaceProfile.specularPower;
    }

    if (!profile.useBumpMap || surfaceProfile.bumpLevel <= 0) {
      return;
    }

    const baseTexture = surfaceConfig.baseTexture || material.diffuseTexture;
    void getOrCreateDerivedNormalMap(
      scene,
      descriptor.src,
      baseTexture,
      profile.maxMapSize,
      surfaceProfile.normalStrength
    ).then((derived) => {
      if (!derived || material.isDisposed || scene.isDisposed) return;
      if (material._blueprintProceduralToken !== requestToken) return;

      if (derived.normalTexture && isTextureAlive(scene, derived.normalTexture)) {
        const bumpClone = derived.normalTexture.clone();
        syncTextureMapping(bumpClone, material.diffuseTexture, profile.anisotropy);
        bumpClone.level = surfaceProfile.bumpLevel;
        material.bumpTexture = bumpClone;
        material.useParallax = false;
        material._blueprintProceduralOwnedTextures = { bump: bumpClone };
      }
    });
  }
}

/**
 * 热切换整个场景的材质微表面细节档位
 */
export function setSceneSurfaceDetailLevel(scene, level) {
  if (!scene || scene.isDisposed) return 'high';
  const normalized = normalizeSurfaceDetailLevel(level);
  scene._blueprintSurfaceDetailLevel = normalized;

  if (Array.isArray(scene.materials)) {
    scene.materials.forEach((material) => {
      if (material?.metadata?.blueprintMaterial) {
        applySurfaceDetailToMaterial(scene, material, normalized);
      }
    });
  }
  return normalized;
}
