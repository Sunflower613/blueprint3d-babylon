import { boxComponent, cylinderComponent, sphereComponent, latheComponent, coneComponent } from './_helpers.js';

const WIG_HEAD_RADIUS = 0.095;

function wigHeadAnchor(size) {
  const headR = Math.min(WIG_HEAD_RADIUS, size.width * 0.44, size.height * 0.44);
  const centerY = Math.max(headR, size.height - headR * 1.06);
  return {
    centerY,
    centerZ: 0,
    radiusX: headR * 0.96,
    radiusY: headR * 1.04,
    radiusZ: headR * 1.02
  };
}

/**
 * 构建一条螺旋/波浪发束（用于卷发、马尾、双马尾）
 */
function buildCurlyStrand(registry, item, definition, parent, startPos, length, radius, count, options = {}) {
  const waveAmp = options.waveAmp ?? radius * 0.42;
  const sideBiasX = options.sideBiasX ?? 0;
  const sideBiasZ = options.sideBiasZ ?? 0;
  const segH = length / count;
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const phase = i * 1.35 + (options.phaseOffset || 0);
    const curR = radius * (1.0 - t * 0.36);
    const x = startPos.x + sideBiasX * t + Math.sin(phase) * waveAmp * (0.45 + t * 0.65);
    const y = startPos.y - (i + 0.45) * segH;
    const z = startPos.z + sideBiasZ * t + Math.cos(phase) * waveAmp * 0.55;
    sphereComponent(registry, item, definition, 'hair', {
      diameterX: curR * 2.15,
      diameterY: segH * 1.48,
      diameterZ: curR * 2.05,
      segments: 12
    }, { position: { x, y, z } }, { parent });
  }
}

/**
 * 构建一条交叉麻花辫（左右交错编织节 + 尾端发绳与发梢）
 */
function buildBraidStrand(registry, item, definition, parent, startPos, length, radius, options = {}) {
  const links = options.links || 8;
  const stepY = (length * 0.86) / links;
  const driftX = options.driftX || 0;
  const driftZ = options.driftZ || 0;

  for (let i = 0; i < links; i++) {
    const t = i / links;
    const side = i % 2 === 0 ? -1 : 1;
    const r = radius * (1.0 - t * 0.28);
    const cx = startPos.x + driftX * t + side * r * 0.42;
    const cy = startPos.y - (i + 0.5) * stepY;
    const cz = startPos.z + driftZ * t + (i % 2 === 0 ? 0.004 : -0.004);
    sphereComponent(registry, item, definition, 'hair', {
      diameterX: r * 1.85,
      diameterY: stepY * 1.45,
      diameterZ: r * 1.5,
      segments: 10
    }, {
      position: { x: cx, y: cy, z: cz },
      rotation: { x: 0, y: 0, z: side * 0.36 }
    }, { parent });
  }

  // 尾部发绳与自然垂坠发梢
  const endY = startPos.y - length * 0.86;
  const endX = startPos.x + driftX;
  const endZ = startPos.z + driftZ;
  cylinderComponent(registry, item, definition, 'tie', {
    diameterTop: radius * 1.4, diameterBottom: radius * 1.4, height: 0.016, tessellation: 12
  }, { position: { x: endX, y: endY, z: endZ } }, { parent });

  coneComponent(registry, item, definition, 'hair', {
    width: radius * 1.35, height: length * 0.16, depth: radius * 1.35
  }, {
    position: { x: endX, y: endY - length * 0.09, z: endZ },
    rotation: { x: Math.PI, y: 0, z: 0 }
  }, { parent });
}

/**
 * 通用假发模块化构建器
 */
export function buildWig(registry, item, definition, node, size, options = {}) {
  const bangs = options.bangs || 'blunt'; // 'blunt', 'air', 'side', 'parted', 'hime', 'none'
  const backStyle = options.backStyle || 'straight'; // 'straight', 'wavy', 'curly', 'bob', 'pixie', 'wolf', 'updo'
  const tieStyle = options.tieStyle || 'none'; // 'none', 'high_ponytail', 'low_ponytail', 'curly_ponytail', 'twin_straight', 'twin_curly', 'twin_short', 'single_braid', 'twin_braids', 'twin_buns', 'half_up'

  node.getChildMeshes().forEach((m) => m.dispose());
  node.getChildTransformNodes().forEach((n) => n.dispose());

  const anchor = wigHeadAnchor(size);
  const headR = anchor.radiusX / 0.96;
  const cy = anchor.centerY;
  const dropH = Math.max(0.05, cy - headR * 0.15);

  // 1. 颅顶发壳（半球顶部 + 后脑勺包裹弧面，正面脸部留空）
  const capProfile = [
    { x: headR * 1.02, y: cy - headR * 0.18 },
    { x: headR * 1.07, y: cy + headR * 0.22 },
    { x: headR * 0.96, y: cy + headR * 0.68 },
    { x: headR * 0.62, y: cy + headR * 0.98 },
    { x: 0, y: cy + headR * 1.06 }
  ];
  const cap = latheComponent(registry, item, definition, 'hair', {
    shape: capProfile,
    tessellation: 26
  }, { position: { x: 0, y: 0, z: -headR * 0.04 } }, { parent: node });
  if (cap) cap.scaling.z = 1.06;

  // 顶部发缝微微蓬松层次
  [-1, 1].forEach((side) => {
    sphereComponent(registry, item, definition, 'hair', {
      diameterX: headR * 1.15, diameterY: headR * 0.56, diameterZ: headR * 1.68, segments: 16
    }, { position: { x: side * headR * 0.24, y: cy + headR * 0.72, z: -headR * 0.06 } }, { parent: node });
  });

  // 2. 刘海部分（位于 +Z 正前方额头处）
  const frontZ = headR * 0.95;
  const browY = cy + headR * 0.34;
  if (bangs === 'blunt' || bangs === 'hime') {
    for (let i = -2; i <= 2; i++) {
      const ang = i * 0.22;
      boxComponent(registry, item, definition, 'hair', {
        width: headR * 0.38,
        height: headR * 0.66,
        depth: headR * 0.18
      }, {
        position: { x: Math.sin(ang) * headR * 0.9, y: browY, z: Math.cos(ang) * frontZ },
        rotation: { x: -0.16, y: ang, z: 0 }
      }, { parent: node });
    }
    // 姬发式公主切：两侧齐耳垂直粗切发片
    if (bangs === 'hime') {
      [-1, 1].forEach((side) => {
        boxComponent(registry, item, definition, 'hair', {
          width: headR * 0.34,
          height: headR * 1.55,
          depth: headR * 0.36
        }, {
          position: { x: side * headR * 0.96, y: cy - headR * 0.25, z: headR * 0.42 },
          rotation: { x: 0, y: side * 0.16, z: 0 }
        }, { parent: node });
      });
    }
  } else if (bangs === 'air') {
    // 轻盈空气刘海（5缕错落细弧刘海）
    [-0.42, -0.21, 0, 0.21, 0.42].forEach((ang, idx) => {
      cylinderComponent(registry, item, definition, 'hair', {
        diameterTop: headR * 0.16,
        diameterBottom: headR * 0.08,
        height: headR * (0.64 + (idx % 2) * 0.08),
        tessellation: 8
      }, {
        position: { x: Math.sin(ang) * headR * 0.92, y: browY - 0.005, z: Math.cos(ang) * frontZ },
        rotation: { x: -0.2, y: ang, z: 0 }
      }, { parent: node });
    });
  } else if (bangs === 'side') {
    // 斜扫刘海
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      boxComponent(registry, item, definition, 'hair', {
        width: headR * 0.42,
        height: headR * (0.62 + t * 0.28),
        depth: headR * 0.18
      }, {
        position: {
          x: -headR * 0.45 + t * headR * 0.98,
          y: browY + 0.015 - t * headR * 0.12,
          z: frontZ * (1.0 - Math.abs(t - 0.45) * 0.26)
        },
        rotation: { x: -0.14, y: -0.3 + t * 0.65, z: -0.34 }
      }, { parent: node });
    }
  } else if (bangs === 'parted') {
    // 八字中分刘海（左右优雅外弯垂落至脸颊）
    [-1, 1].forEach((side) => {
      boxComponent(registry, item, definition, 'hair', {
        width: headR * 0.34,
        height: headR * 0.95,
        depth: headR * 0.2
      }, {
        position: { x: side * headR * 0.64, y: cy + headR * 0.12, z: frontZ * 0.78 },
        rotation: { x: -0.1, y: side * 0.56, z: side * 0.24 }
      }, { parent: node });
    });
  }

  // 两侧修饰脸型鬓发（所有款式保留柔和侧鬓）
  const sideLen = backStyle === 'pixie' ? headR * 0.85 : (backStyle === 'bob' ? headR * 1.45 : Math.min(dropH * 0.75, headR * 2.2));
  [-1, 1].forEach((side) => {
    cylinderComponent(registry, item, definition, 'hair', {
      diameterTop: headR * 0.34,
      diameterBottom: backStyle === 'bob' ? headR * 0.28 : headR * 0.18,
      height: sideLen,
      tessellation: 12
    }, {
      position: { x: side * headR * 0.98, y: cy + headR * 0.12 - sideLen / 2, z: headR * 0.18 },
      rotation: { x: 0.06, y: 0, z: backStyle === 'bob' ? -side * 0.1 : side * 0.04 }
    }, { parent: node });
  });

  // 3. 后脑与主垂发结构
  const backCurtainH = Math.max(headR * 0.8, cy - 0.01);
  if (backStyle === 'straight') {
    const strandCount = 9;
    for (let i = 0; i < strandCount; i++) {
      const t = i / (strandCount - 1);
      const ang = Math.PI * (0.18 + t * 0.64); // 沿后半圆分布
      const sx = Math.cos(ang) * headR * 0.92;
      const sz = -Math.sin(ang) * headR * 0.96;
      const len = backCurtainH * (0.94 + Math.sin(t * Math.PI) * 0.06);
      cylinderComponent(registry, item, definition, 'hair', {
        diameterTop: headR * 0.42,
        diameterBottom: headR * 0.32,
        height: len,
        tessellation: 10
      }, {
        position: { x: sx, y: cy + headR * 0.05 - len / 2, z: sz },
        rotation: { x: 0.04, y: 0, z: -sx * 0.35 }
      }, { parent: node });
    }
  } else if (backStyle === 'wavy' || backStyle === 'curly') {
    const strandCount = backStyle === 'curly' ? 8 : 7;
    const segCount = backStyle === 'curly' ? 6 : 5;
    for (let i = 0; i < strandCount; i++) {
      const t = i / (strandCount - 1);
      const ang = Math.PI * (0.16 + t * 0.68);
      const sx = Math.cos(ang) * headR * 0.9;
      const sz = -Math.sin(ang) * headR * 0.94;
      buildCurlyStrand(registry, item, definition, node, { x: sx, y: cy + headR * 0.06, z: sz }, backCurtainH * 0.96, headR * 0.24, segCount, {
        waveAmp: headR * (backStyle === 'curly' ? 0.17 : 0.11),
        sideBiasX: sx * 0.25,
        sideBiasZ: -0.015,
        phaseOffset: i * 0.9
      });
    }
  } else if (backStyle === 'bob') {
    // 内扣波波头（流畅 Lathe 弧面收尾）
    const bobBottom = Math.max(0.01, cy - headR * 1.15);
    const bobProfile = [
      { x: headR * 0.86, y: bobBottom },
      { x: headR * 1.16, y: bobBottom + headR * 0.42 },
      { x: headR * 1.12, y: cy + headR * 0.05 },
      { x: headR * 1.02, y: cy + headR * 0.35 }
    ];
    const bobMesh = latheComponent(registry, item, definition, 'hair', {
      shape: bobProfile,
      tessellation: 26,
      arc: 0.72
    }, {
      position: { x: 0, y: 0, z: -headR * 0.04 },
      rotation: { x: 0, y: Math.PI * 0.86, z: 0 }
    }, { parent: node });
    if (bobMesh) bobMesh.scaling.z = 1.04;
  } else if (backStyle === 'pixie' || backStyle === 'wolf') {
    const isWolf = backStyle === 'wolf';
    const count = 7;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const ang = Math.PI * (0.18 + t * 0.64);
      const len = isWolf ? backCurtainH * (0.78 + Math.sin(t * Math.PI) * 0.22) : headR * 1.05;
      coneComponent(registry, item, definition, 'hair', {
        width: headR * 0.46, height: len, depth: headR * 0.36
      }, {
        position: { x: Math.cos(ang) * headR * 0.86, y: cy + headR * 0.04 - len / 2, z: -Math.sin(ang) * headR * 0.9 },
        rotation: { x: Math.PI + (isWolf ? -0.18 : 0.14), y: 0, z: (t - 0.5) * (isWolf ? 0.26 : -0.12) }
      }, { parent: node });
    }
  } else if (backStyle === 'updo') {
    // 扎发后脑勺贴合收束发包
    sphereComponent(registry, item, definition, 'hair', {
      diameterX: headR * 1.98, diameterY: headR * 1.65, diameterZ: headR * 1.88, segments: 20
    }, { position: { x: 0, y: cy + headR * 0.06, z: -headR * 0.16 } }, { parent: node });
  }

  // 4. 扎发 / 马尾 / 双马尾 / 麻花辫 / 双丸子
  const tailLen = Math.max(0.16, cy - 0.01);
  if (tieStyle === 'high_ponytail' || tieStyle === 'curly_ponytail') {
    const tiePos = { x: 0, y: cy + headR * 0.62, z: -headR * 0.92 };
    sphereComponent(registry, item, definition, 'tie', {
      diameterX: headR * 0.52, diameterY: headR * 0.34, diameterZ: headR * 0.42, segments: 12
    }, { position: tiePos }, { parent: node });

    if (tieStyle === 'curly_ponytail') {
      buildCurlyStrand(registry, item, definition, node, { x: 0, y: tiePos.y + 0.02, z: tiePos.z - headR * 0.45 }, tailLen * 1.08, headR * 0.42, 6, {
        waveAmp: headR * 0.24, sideBiasZ: -headR * 0.55
      });
    } else {
      // 向上拱起再自然垂落的高马尾
      sphereComponent(registry, item, definition, 'hair', {
        diameterX: headR * 0.72, diameterY: headR * 0.68, diameterZ: headR * 0.85, segments: 14
      }, { position: { x: 0, y: tiePos.y + headR * 0.14, z: tiePos.z - headR * 0.36 } }, { parent: node });

      cylinderComponent(registry, item, definition, 'hair', {
        diameterTop: headR * 0.64, diameterBottom: headR * 0.28, height: tailLen * 1.05, tessellation: 14
      }, {
        position: { x: 0, y: tiePos.y - tailLen * 0.48, z: tiePos.z - headR * 0.66 },
        rotation: { x: -0.14, y: 0, z: 0 }
      }, { parent: node });
    }
  } else if (tieStyle === 'low_ponytail') {
    const tiePos = { x: 0, y: cy - headR * 0.46, z: -headR * 0.94 };
    cylinderComponent(registry, item, definition, 'tie', {
      diameterTop: headR * 0.46, diameterBottom: headR * 0.46, height: 0.022, tessellation: 12
    }, { position: tiePos }, { parent: node });

    cylinderComponent(registry, item, definition, 'hair', {
      diameterTop: headR * 0.52, diameterBottom: headR * 0.28, height: Math.max(0.14, tiePos.y - 0.01), tessellation: 14
    }, { position: { x: 0, y: tiePos.y / 2, z: tiePos.z - headR * 0.16 } }, { parent: node });
  } else if (tieStyle === 'twin_straight' || tieStyle === 'twin_curly' || tieStyle === 'twin_short') {
    const isShort = tieStyle === 'twin_short';
    const isCurly = tieStyle === 'twin_curly';
    const tLen = isShort ? headR * 1.9 : tailLen * 1.02;
    [-1, 1].forEach((side) => {
      const tiePos = { x: side * headR * 0.96, y: cy + headR * 0.38, z: -headR * 0.24 };
      sphereComponent(registry, item, definition, 'tie', {
        diameter: headR * 0.38, segments: 10
      }, { position: tiePos }, { parent: node });

      if (isCurly) {
        buildCurlyStrand(registry, item, definition, node, { x: tiePos.x + side * headR * 0.34, y: tiePos.y + 0.01, z: tiePos.z }, tLen, headR * 0.34, 6, {
          waveAmp: headR * 0.2, sideBiasX: side * headR * 0.45, phaseOffset: side > 0 ? 0 : Math.PI
        });
      } else {
        sphereComponent(registry, item, definition, 'hair', {
          diameterX: headR * 0.56, diameterY: headR * 0.54, diameterZ: headR * 0.56, segments: 12
        }, { position: { x: tiePos.x + side * headR * 0.24, y: tiePos.y + headR * 0.08, z: tiePos.z } }, { parent: node });

        cylinderComponent(registry, item, definition, 'hair', {
          diameterTop: headR * 0.46, diameterBottom: headR * (isShort ? 0.38 : 0.22), height: tLen, tessellation: 14
        }, {
          position: { x: tiePos.x + side * headR * (isShort ? 0.56 : 0.42), y: tiePos.y - tLen * 0.46, z: tiePos.z - headR * 0.08 },
          rotation: { x: 0, y: 0, z: side * (isShort ? 0.34 : 0.14) }
        }, { parent: node });
      }
    });
  } else if (tieStyle === 'single_braid') {
    const start = { x: headR * 0.62, y: cy - headR * 0.24, z: -headR * 0.55 };
    buildBraidStrand(registry, item, definition, node, start, Math.max(0.18, start.y - 0.01), headR * 0.24, {
      links: 9, driftX: headR * 0.25, driftZ: headR * 0.35
    });
  } else if (tieStyle === 'twin_braids') {
    [-1, 1].forEach((side) => {
      const start = { x: side * headR * 0.84, y: cy - headR * 0.22, z: -headR * 0.18 };
      buildBraidStrand(registry, item, definition, node, start, Math.max(0.18, start.y - 0.01), headR * 0.2, {
        links: 8, driftX: side * headR * 0.22, driftZ: headR * 0.24
      });
    });
  } else if (tieStyle === 'twin_buns') {
    [-1, 1].forEach((side) => {
      const bunCenter = { x: side * headR * 0.88, y: cy + headR * 0.78, z: -headR * 0.1 };
      sphereComponent(registry, item, definition, 'hair', {
        diameter: headR * 0.84, segments: 18
      }, { position: bunCenter }, { parent: node });

      const ring = cylinderComponent(registry, item, definition, 'tie', {
        diameterTop: headR * 0.78, diameterBottom: headR * 0.78, height: 0.016, tessellation: 16
      }, {
        position: { x: side * headR * 0.74, y: cy + headR * 0.66, z: -headR * 0.1 },
        rotation: { x: 0, y: 0, z: -side * 0.72 }
      }, { parent: node });
      if (ring) ring.scaling.z = 1.0;
    });
  } else if (tieStyle === 'half_up') {
    const tiePos = { x: 0, y: cy + headR * 0.34, z: -headR * 0.98 };
    sphereComponent(registry, item, definition, 'tie', {
      diameterX: headR * 0.64, diameterY: headR * 0.32, diameterZ: headR * 0.28, segments: 12
    }, { position: tiePos }, { parent: node });
  }
}

function createWigDefinition({ type, name, size, hairColor, tieColor = '#e91e63', options }) {
  const def = {
    type,
    name,
    unit: 'm',
    isWig: true,
    defaultSize: size,
    getHeadAnchor: wigHeadAnchor,
    components: [
      { id: 'hair', label: '发丝主色', defaultColor: hairColor },
      { id: 'tie', label: '发绳饰色', defaultColor: tieColor }
    ],
    build(registry, item, node, resolvedSize) {
      buildWig(registry, item, def, node, resolvedSize, options);
    }
  };
  // 无发绳的纯披发款只声明 hair 组件，避免存在未构建组件
  const needsTie = ['high_ponytail', 'low_ponytail', 'curly_ponytail', 'twin_straight', 'twin_curly', 'twin_short', 'single_braid', 'twin_braids', 'twin_buns', 'half_up'].includes(options.tieStyle);
  if (!needsTie) {
    def.components = [{ id: 'hair', label: '发丝主色', defaultColor: hairColor }];
  }
  return def;
}

// ==================== 20 款假发定义 ====================

export const wig_long_straight_bangs = createWigDefinition({
  type: 'wig_long_straight_bangs', name: '齐刘海黑长直假发',
  size: { width: 0.24, depth: 0.24, height: 0.52 }, hairColor: '#231f20',
  options: { bangs: 'blunt', backStyle: 'straight', tieStyle: 'none' }
});

export const wig_long_straight_parted = createWigDefinition({
  type: 'wig_long_straight_parted', name: '中分长直发假发',
  size: { width: 0.24, depth: 0.24, height: 0.52 }, hairColor: '#4e342e',
  options: { bangs: 'parted', backStyle: 'straight', tieStyle: 'none' }
});

export const wig_long_wavy_air_bangs = createWigDefinition({
  type: 'wig_long_wavy_air_bangs', name: '空气刘海长卷发假发',
  size: { width: 0.26, depth: 0.26, height: 0.52 }, hairColor: '#8d5b3e',
  options: { bangs: 'air', backStyle: 'wavy', tieStyle: 'none' }
});

export const wig_long_curly_side_bangs = createWigDefinition({
  type: 'wig_long_curly_side_bangs', name: '斜刘海大波浪假发',
  size: { width: 0.28, depth: 0.26, height: 0.54 }, hairColor: '#6d2c36',
  options: { bangs: 'side', backStyle: 'curly', tieStyle: 'none' }
});

export const wig_short_bob_bangs = createWigDefinition({
  type: 'wig_short_bob_bangs', name: '齐刘海波波头假发',
  size: { width: 0.23, depth: 0.23, height: 0.26 }, hairColor: '#1f1d20',
  options: { bangs: 'blunt', backStyle: 'bob', tieStyle: 'none' }
});

export const wig_short_pixie = createWigDefinition({
  type: 'wig_short_pixie', name: '利落短发假发',
  size: { width: 0.22, depth: 0.23, height: 0.22 }, hairColor: '#607d8b',
  options: { bangs: 'side', backStyle: 'pixie', tieStyle: 'none' }
});

export const wig_short_curly_bob = createWigDefinition({
  type: 'wig_short_curly_bob', name: '蛋卷短发假发',
  size: { width: 0.25, depth: 0.24, height: 0.28 }, hairColor: '#d4b483',
  options: { bangs: 'air', backStyle: 'curly', tieStyle: 'none' }
});

export const wig_medium_layered = createWigDefinition({
  type: 'wig_medium_layered', name: '锁骨层次中长发假发',
  size: { width: 0.24, depth: 0.24, height: 0.36 }, hairColor: '#6d4c41',
  options: { bangs: 'parted', backStyle: 'wavy', tieStyle: 'none' }
});

export const wig_high_ponytail = createWigDefinition({
  type: 'wig_high_ponytail', name: '高马尾假发',
  size: { width: 0.23, depth: 0.32, height: 0.48 }, hairColor: '#212121', tieColor: '#e53935',
  options: { bangs: 'air', backStyle: 'updo', tieStyle: 'high_ponytail' }
});

export const wig_low_ponytail = createWigDefinition({
  type: 'wig_low_ponytail', name: '温柔低马尾假发',
  size: { width: 0.23, depth: 0.28, height: 0.46 }, hairColor: '#a1887f', tieColor: '#f8bbd0',
  options: { bangs: 'parted', backStyle: 'updo', tieStyle: 'low_ponytail' }
});

export const wig_curly_ponytail = createWigDefinition({
  type: 'wig_curly_ponytail', name: '卷发马尾假发',
  size: { width: 0.25, depth: 0.34, height: 0.5 }, hairColor: '#f3c68f', tieColor: '#ec407a',
  options: { bangs: 'side', backStyle: 'updo', tieStyle: 'curly_ponytail' }
});

export const wig_twin_tails_straight = createWigDefinition({
  type: 'wig_twin_tails_straight', name: '长直双马尾假发',
  size: { width: 0.36, depth: 0.24, height: 0.52 }, hairColor: '#f5d78e', tieColor: '#f06292',
  options: { bangs: 'blunt', backStyle: 'updo', tieStyle: 'twin_straight' }
});

export const wig_twin_tails_curly = createWigDefinition({
  type: 'wig_twin_tails_curly', name: '螺旋卷双马尾假发',
  size: { width: 0.38, depth: 0.26, height: 0.5 }, hairColor: '#f8bbd0', tieColor: '#ffffff',
  options: { bangs: 'air', backStyle: 'updo', tieStyle: 'twin_curly' }
});

export const wig_twin_tails_short = createWigDefinition({
  type: 'wig_twin_tails_short', name: '俏皮短双马尾假发',
  size: { width: 0.34, depth: 0.24, height: 0.3 }, hairColor: '#80cbc4', tieColor: '#ffd54f',
  options: { bangs: 'blunt', backStyle: 'updo', tieStyle: 'twin_short' }
});

export const wig_single_braid = createWigDefinition({
  type: 'wig_single_braid', name: '单侧麻花辫假发',
  size: { width: 0.26, depth: 0.25, height: 0.48 }, hairColor: '#5d4037', tieColor: '#ff7043',
  options: { bangs: 'side', backStyle: 'updo', tieStyle: 'single_braid' }
});

export const wig_twin_braids = createWigDefinition({
  type: 'wig_twin_braids', name: '双麻花辫假发',
  size: { width: 0.32, depth: 0.24, height: 0.46 }, hairColor: '#3e2723', tieColor: '#e53935',
  options: { bangs: 'blunt', backStyle: 'updo', tieStyle: 'twin_braids' }
});

export const wig_twin_buns = createWigDefinition({
  type: 'wig_twin_buns', name: '双丸子头假发',
  size: { width: 0.32, depth: 0.23, height: 0.28 }, hairColor: '#1f1f24', tieColor: '#d32f2f',
  options: { bangs: 'air', backStyle: 'updo', tieStyle: 'twin_buns' }
});

export const wig_half_up_wavy = createWigDefinition({
  type: 'wig_half_up_wavy', name: '半扎卷发假发',
  size: { width: 0.26, depth: 0.26, height: 0.5 }, hairColor: '#b39ddb', tieColor: '#ffffff',
  options: { bangs: 'parted', backStyle: 'wavy', tieStyle: 'half_up' }
});

export const wig_hime_cut = createWigDefinition({
  type: 'wig_hime_cut', name: '姬发式黑长直假发',
  size: { width: 0.25, depth: 0.24, height: 0.54 }, hairColor: '#16161a',
  options: { bangs: 'hime', backStyle: 'straight', tieStyle: 'none' }
});

export const wig_wolf_cut = createWigDefinition({
  type: 'wig_wolf_cut', name: '狼尾层次短发假发',
  size: { width: 0.25, depth: 0.25, height: 0.34 }, hairColor: '#455a64',
  options: { bangs: 'air', backStyle: 'wolf', tieStyle: 'none' }
});
