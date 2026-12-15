import { boxComponent, cylinderComponent, sphereComponent, latheComponent, coneComponent } from './_helpers.js';

function hasComponent(definition, id) {
  return Array.isArray(definition?.components) && definition.components.some((c) => c.id === id);
}

function resolveCompId(definition, preferredId, fallbackId = 'fabric') {
  if (hasComponent(definition, preferredId)) return preferredId;
  if (hasComponent(definition, fallbackId)) return fallbackId;
  return definition?.components?.[0]?.id || fallbackId;
}

/**
 * 1. 精修版：构建上衣 / 连衣裙（流线肩腰轮廓、精致领口/连帽/盘扣、立体褶皱裙摆与自然垂坠袖管）
 */
export function buildCloth(registry, item, definition, node, size, options = {}) {
  const sleeveType = options.sleeveType || 'short'; // 'none', 'short', 'long', 'strap'
  const hasCollar = options.hasCollar !== false;
  const hasHood = !!options.hasHood;
  const skirtType = options.skirtType || 'none'; // 'none', 'straight', 'flare'
  const isLolita = !!options.isLolita;
  const type = definition?.type || '';
  const isCheongsam = type.includes('cheongsam');
  const isCardiganOrCoat = type.includes('cardigan') || type.includes('coat') || type.includes('jacket');

  node.getChildMeshes().forEach((m) => m.dispose());
  node.getChildTransformNodes().forEach((n) => n.dispose());

  const w = size.width;
  const d = size.depth;
  const h = size.height;
  const collarId = resolveCompId(definition, 'collar', 'fabric');

  const isShortCloth = skirtType === 'none';
  const bottomY = isShortCloth ? h * 0.06 : h * 0.02;
  const topY = h * 0.96;
  const totalH = topY - bottomY;

  const bodiceH = isShortCloth ? totalH : totalH * 0.42;
  const waistY = topY - bodiceH;
  const chestW = w * 0.72;
  const waistW = isShortCloth ? w * 0.68 : w * 0.56;
  const depthScale = Math.max(0.26, Math.min(0.55, d / Math.max(0.1, chestW)));

  // 1. 立体躯干大身（使用 Lathe 沿 Z 方向压扁，呈现自然溜肩、圆润胸腰线与下摆）
  const bodiceProfile = [
    { x: 0, y: waistY },
    { x: waistW * 0.5, y: waistY },
    { x: waistW * 0.48, y: waistY + bodiceH * 0.28 },
    { x: chestW * 0.5, y: waistY + bodiceH * 0.72 },
    { x: chestW * 0.48, y: topY - bodiceH * 0.08 },
    { x: chestW * 0.24, y: topY },
    { x: 0, y: topY - 0.004 }
  ];
  const bodice = latheComponent(registry, item, definition, 'fabric', {
    shape: bodiceProfile,
    tessellation: 20
  }, {
    position: { x: 0, y: 0, z: 0 }
  }, { parent: node });
  if (bodice) bodice.scaling.z = depthScale;

  // 门襟/收腰装饰线条（开衫/大衣/夹克/旗袍）
  if (isCardiganOrCoat) {
    boxComponent(registry, item, definition, collarId, {
      width: w * 0.055,
      height: bodiceH * 0.92,
      depth: d * 0.14
    }, {
      position: { x: 0, y: waistY + bodiceH * 0.47, z: chestW * 0.5 * depthScale }
    }, { parent: node });

    // 前置小纽扣
    for (let i = 0; i < 3; i++) {
      sphereComponent(registry, item, definition, collarId, {
        diameter: Math.min(0.024, w * 0.045),
        segments: 8
      }, {
        position: { x: 0, y: waistY + bodiceH * (0.28 + i * 0.22), z: chestW * 0.5 * depthScale + d * 0.06 }
      }, { parent: node });
    }
  } else if (isCheongsam) {
    // 旗袍斜襟盘扣装饰
    for (let i = 0; i < 4; i++) {
      boxComponent(registry, item, definition, collarId, {
        width: w * 0.07,
        height: 0.012,
        depth: 0.012
      }, {
        position: {
          x: w * 0.05 + i * w * 0.04,
          y: topY - bodiceH * (0.14 + i * 0.13),
          z: chestW * 0.5 * depthScale + 0.005
        },
        rotation: { x: 0, y: 0, z: -0.25 }
      }, { parent: node });
    }
  }

  // 2. 连衣裙裙摆
  if (skirtType === 'straight') {
    const skirtH = waistY - bottomY;
    const skirtProfile = [
      { x: 0, y: bottomY },
      { x: w * 0.42, y: bottomY },
      { x: w * 0.44, y: bottomY + skirtH * 0.55 },
      { x: waistW * 0.5, y: waistY + 0.01 }
    ];
    const skirt = latheComponent(registry, item, definition, 'fabric', {
      shape: skirtProfile,
      tessellation: 22
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });
    if (skirt) skirt.scaling.z = Math.min(0.75, depthScale * 1.25);

    // 束腰饰带
    const belt = cylinderComponent(registry, item, definition, collarId, {
      diameterTop: waistW * 1.03,
      diameterBottom: waistW * 1.03,
      height: h * 0.036,
      tessellation: 20
    }, { position: { x: 0, y: waistY + 0.005, z: 0 } }, { parent: node });
    if (belt) belt.scaling.z = Math.min(0.75, depthScale * 1.22);
  } else if (skirtType === 'flare') {
    const skirtH = waistY - bottomY;
    const hemR = isLolita ? w * 0.68 : w * 0.54;
    const skirtZScale = isLolita ? 0.88 : Math.min(0.82, Math.max(0.55, d / Math.max(0.1, hemR * 2)));

    // 流畅 A 字/伞裙外摆主体
    const flareProfile = [
      { x: 0, y: bottomY },
      { x: hemR, y: bottomY },
      { x: hemR * 0.92, y: bottomY + skirtH * 0.34 },
      { x: waistW * 0.68, y: bottomY + skirtH * 0.72 },
      { x: waistW * 0.5, y: waistY + 0.01 }
    ];
    const skirt = latheComponent(registry, item, definition, 'fabric', {
      shape: flareProfile,
      tessellation: 26
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });
    if (skirt) skirt.scaling.z = skirtZScale;

    // 立体波浪褶皱条（沿裙身向心斜贴，赋予蓬蓬裙层次光影）
    const pleatCount = isLolita ? 14 : 10;
    const midR = (waistW * 0.5 + hemR) * 0.49;
    const tilt = Math.atan2(hemR - waistW * 0.5, skirtH);
    for (let i = 0; i < pleatCount; i++) {
      const ang = (i / pleatCount) * Math.PI * 2;
      const px = Math.cos(ang) * midR;
      const pz = Math.sin(ang) * midR * skirtZScale;
      const localTilt = Math.atan2((hemR - waistW * 0.5) * Math.hypot(Math.cos(ang), Math.sin(ang) * skirtZScale), skirtH);
      cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: w * 0.036,
        diameterBottom: w * 0.095,
        height: Math.hypot(skirtH, (hemR - waistW * 0.5) * 0.9) * 0.94,
        tessellation: 8
      }, {
        position: { x: px, y: bottomY + skirtH * 0.49, z: pz },
        rotation: { x: -localTilt, y: Math.PI / 2 - ang, z: 0 }
      }, { parent: node });
    }

    // Lolita 蓬蓬裙双层蕾丝荷叶裙边 + 腰部大蝴蝶结
    if (isLolita) {
      [0.06, 0.34].forEach((ratio, idx) => {
        const tierR = hemR * (1.03 - idx * 0.16);
        const tier = cylinderComponent(registry, item, definition, collarId, {
          diameterTop: tierR * 1.92,
          diameterBottom: tierR * 2.04,
          height: skirtH * 0.12,
          tessellation: 24
        }, { position: { x: 0, y: bottomY + skirtH * ratio, z: 0 } }, { parent: node });
        if (tier) tier.scaling.z = skirtZScale;
      });
    }

    // 束腰丝带与腰间蝴蝶结
    const belt = cylinderComponent(registry, item, definition, collarId, {
      diameterTop: waistW * 1.04,
      diameterBottom: waistW * 1.04,
      height: h * 0.04,
      tessellation: 20
    }, { position: { x: 0, y: waistY + 0.008, z: 0 } }, { parent: node });
    if (belt) belt.scaling.z = Math.min(0.8, depthScale * 1.25);

    const bowZ = waistW * 0.5 * Math.min(0.8, depthScale * 1.25) + 0.015;
    [-1, 1].forEach((side) => {
      sphereComponent(registry, item, definition, collarId, {
        diameterX: w * 0.12, diameterY: h * 0.048, diameterZ: 0.025, segments: 10
      }, {
        position: { x: side * w * 0.06, y: waistY + 0.008, z: bowZ },
        rotation: { x: 0, y: 0, z: side * 0.2 }
      }, { parent: node });
    });
  }

  // 3. 自然圆润袖管
  const shoulderY = topY - bodiceH * 0.12;
  if (sleeveType === 'short') {
    const sleeveLen = Math.min(h * 0.24, w * 0.34);
    [-1, 1].forEach((side) => {
      const sleeve = cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: w * 0.18,
        diameterBottom: w * 0.21,
        height: sleeveLen,
        tessellation: 14
      }, {
        position: { x: side * (chestW * 0.52), y: shoulderY - sleeveLen * 0.34, z: 0 },
        rotation: { x: 0, y: 0, z: side * 0.52 }
      }, { parent: node });
      if (sleeve) sleeve.scaling.z = 0.72;
    });
  } else if (sleeveType === 'long') {
    const sleeveLen = Math.min(h * 0.56, bodiceH * 0.88);
    [-1, 1].forEach((side) => {
      const sleeve = cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: w * 0.17,
        diameterBottom: w * 0.125,
        height: sleeveLen,
        tessellation: 14
      }, {
        position: { x: side * (chestW * 0.51), y: shoulderY - sleeveLen * 0.44, z: 0 },
        rotation: { x: 0, y: 0, z: side * 0.22 }
      }, { parent: node });
      if (sleeve) sleeve.scaling.z = 0.76;

      // 精致罗纹袖口
      const cuff = cylinderComponent(registry, item, definition, collarId, {
        diameterTop: w * 0.128,
        diameterBottom: w * 0.12,
        height: sleeveLen * 0.11,
        tessellation: 14
      }, {
        position: {
          x: side * (chestW * 0.51 + Math.sin(0.22) * sleeveLen * 0.48),
          y: shoulderY - sleeveLen * 0.44 - Math.cos(0.22) * sleeveLen * 0.48,
          z: 0
        },
        rotation: { x: 0, y: 0, z: side * 0.22 }
      }, { parent: node });
      if (cuff) cuff.scaling.z = 0.76;
    });
  } else if (sleeveType === 'strap') {
    [-1, 1].forEach((side) => {
      boxComponent(registry, item, definition, collarId, {
        width: w * 0.035,
        height: h * 0.12,
        depth: d * 0.22
      }, {
        position: { x: side * w * 0.19, y: topY - h * 0.02, z: 0 }
      }, { parent: node });
    });
  }

  // 4. 立体领口（翻领 / 立领 / 圆领）
  if (hasCollar) {
    const collarRing = cylinderComponent(registry, item, definition, collarId, {
      diameterTop: w * 0.28,
      diameterBottom: w * 0.31,
      height: h * 0.055,
      tessellation: 18
    }, {
      position: { x: 0, y: topY + h * 0.008, z: 0 }
    }, { parent: node });
    if (collarRing) collarRing.scaling.z = 0.65;

    if (!isCheongsam) {
      // 双侧优雅小翻领片
      [-1, 1].forEach((side) => {
        boxComponent(registry, item, definition, collarId, {
          width: w * 0.12,
          height: h * 0.052,
          depth: 0.016
        }, {
          position: { x: side * w * 0.08, y: topY - h * 0.015, z: chestW * 0.34 * depthScale + 0.014 },
          rotation: { x: -0.15, y: side * 0.25, z: -side * 0.35 }
        }, { parent: node });
      });
    }
  }

  // 5. 卫衣立体连帽与双抽绳
  if (hasHood) {
    const hood = sphereComponent(registry, item, definition, collarId, {
      diameterX: w * 0.36,
      diameterY: h * 0.22,
      diameterZ: d * 0.78,
      segments: 14
    }, {
      position: { x: 0, y: topY + h * 0.01, z: -d * 0.24 }
    }, { parent: node });
    if (hood) hood.rotation.x = -0.22;

    // 胸前两条帽兜抽绳
    [-1, 1].forEach((side) => {
      cylinderComponent(registry, item, definition, collarId, {
        diameterTop: 0.008,
        diameterBottom: 0.008,
        height: bodiceH * 0.28,
        tessellation: 8
      }, {
        position: { x: side * w * 0.06, y: topY - bodiceH * 0.18, z: chestW * 0.48 * depthScale + 0.012 }
      }, { parent: node });
    });
  }
}

/**
 * 2. 精修版：构建裤子 / 短裙（真实立体百褶裙、A字裙、自然剪裁微锥裤腿、腰头与工装侧袋）
 */
export function buildPantsOrSkirt(registry, item, definition, node, size, options = {}) {
  const isSkirt = !!options.isSkirt;
  const pantsLength = options.pantsLength || 'long';
  const skirtType = options.skirtType || 'straight';
  const detailId = resolveCompId(definition, 'detail', 'fabric');

  node.getChildMeshes().forEach((m) => m.dispose());
  node.getChildTransformNodes().forEach((n) => n.dispose());

  const w = size.width;
  const d = size.depth;
  const h = size.height;
  const topY = h * 0.98;
  const bottomY = h * 0.02;
  const garmentH = topY - bottomY;

  if (isSkirt) {
    const waistH = Math.min(0.055, garmentH * 0.16);
    const skirtBodyH = garmentH - waistH;
    const zScale = Math.max(0.55, Math.min(0.92, d / Math.max(0.1, w)));

    // 1. 立体高腰束腰带与侧边饰扣
    const waistBand = cylinderComponent(registry, item, definition, detailId, {
      diameterTop: w * 0.66,
      diameterBottom: w * 0.68,
      height: waistH,
      tessellation: 24
    }, { position: { x: 0, y: topY - waistH / 2, z: 0 } }, { parent: node });
    if (waistBand) waistBand.scaling.z = zScale;

    boxComponent(registry, item, definition, detailId, {
      width: w * 0.09,
      height: waistH * 0.6,
      depth: 0.014
    }, { position: { x: 0, y: topY - waistH / 2, z: w * 0.34 * zScale + 0.006 } }, { parent: node });

    if (skirtType === 'pleated') {
      // 百褶裙：贴合内衬裙筒 + 18 道放射状清晰立体百褶裙片！
      const innerRTop = w * 0.32;
      const innerRBot = w * 0.44;
      const innerSkirt = cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: innerRTop * 2,
        diameterBottom: innerRBot * 2,
        height: skirtBodyH * 0.96,
        tessellation: 24
      }, { position: { x: 0, y: bottomY + skirtBodyH * 0.5, z: 0 } }, { parent: node });
      if (innerSkirt) innerSkirt.scaling.z = zScale;

      const pleatCount = 18;
      const outerRTop = w * 0.34;
      const outerRBot = w * 0.52;
      const midR = (outerRTop + outerRBot) / 2;
      const pleatTilt = Math.atan2(outerRBot - outerRTop, skirtBodyH);
      const pleatLen = Math.hypot(skirtBodyH, outerRBot - outerRTop);
      const pleatWidth = (Math.PI * 2 * midR) / pleatCount * 0.92;

      for (let i = 0; i < pleatCount; i++) {
        const ang = (i / pleatCount) * Math.PI * 2;
        const px = Math.cos(ang) * midR;
        const pz = Math.sin(ang) * midR * zScale;
        const localTilt = Math.atan2((outerRBot - outerRTop) * Math.hypot(Math.cos(ang), Math.sin(ang) * zScale), skirtBodyH);
        boxComponent(registry, item, definition, 'fabric', {
          width: pleatWidth,
          height: pleatLen * 0.98,
          depth: Math.max(0.012, w * 0.046)
        }, {
          position: { x: px, y: bottomY + skirtBodyH * 0.5, z: pz },
          rotation: { x: -localTilt, y: Math.PI / 2 - ang + 0.16, z: 0 }
        }, { parent: node });
      }

      // 裙摆下沿细校服装饰条（贴合下摆宽度，提升 JK 百褶裙辨识度）
      const hemStripe = cylinderComponent(registry, item, definition, detailId, {
        diameterTop: outerRBot * 1.94,
        diameterBottom: outerRBot * 2.0,
        height: Math.max(0.012, skirtBodyH * 0.055),
        tessellation: 24
      }, { position: { x: 0, y: bottomY + skirtBodyH * 0.08, z: 0 } }, { parent: node });
      if (hemStripe) hemStripe.scaling.z = zScale;
    } else if (skirtType === 'a_line') {
      // A字裙：流畅 Lathe 外扩弧面 + 前置排扣
      const aProfile = [
        { x: 0, y: bottomY },
        { x: w * 0.5, y: bottomY },
        { x: w * 0.45, y: bottomY + skirtBodyH * 0.45 },
        { x: w * 0.34, y: topY - waistH + 0.008 }
      ];
      const aSkirt = latheComponent(registry, item, definition, 'fabric', {
        shape: aProfile,
        tessellation: 26
      }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });
      if (aSkirt) aSkirt.scaling.z = zScale;

      for (let i = 0; i < 3; i++) {
        const ratio = 0.25 + i * 0.25;
        const rAtY = w * (0.5 - ratio * 0.15);
        sphereComponent(registry, item, definition, detailId, {
          diameter: Math.min(0.02, w * 0.055),
          segments: 8
        }, { position: { x: 0, y: bottomY + skirtBodyH * ratio, z: rAtY * zScale + 0.006 } }, { parent: node });
      }
    } else {
      // 直筒牛仔短裙 / 皮裙 / 一步裙：合身微弧裙身 + 前置金属拉链/纽扣饰条
      const sProfile = [
        { x: 0, y: bottomY },
        { x: w * 0.36, y: bottomY },
        { x: w * 0.41, y: bottomY + skirtBodyH * 0.58 },
        { x: w * 0.34, y: topY - waistH + 0.008 }
      ];
      const sSkirt = latheComponent(registry, item, definition, 'fabric', {
        shape: sProfile,
        tessellation: 24
      }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });
      if (sSkirt) sSkirt.scaling.z = zScale;

      // 前置拉链/门襟饰条
      boxComponent(registry, item, definition, detailId, {
        width: Math.max(0.012, w * 0.045),
        height: skirtBodyH * 0.52,
        depth: 0.012
      }, {
        position: { x: 0, y: topY - waistH - skirtBodyH * 0.26, z: w * 0.38 * zScale + 0.004 }
      }, { parent: node });
    }
    return;
  }

  // ===== 裤子类（牛仔裤 / 西裤 / 运动裤 / 短裤 / 工装裤） =====
  const waistH = Math.min(0.065, garmentH * 0.1);
  const hipH = Math.min(0.14, garmentH * 0.22);
  const legBottomY = pantsLength === 'short' ? h * 0.48 : (pantsLength === 'medium' ? h * 0.28 : bottomY);
  const legTopY = topY - waistH - hipH * 0.65;
  const legH = Math.max(0.1, legTopY - legBottomY);
  const zScale = Math.max(0.45, Math.min(0.8, d / Math.max(0.1, w * 0.8)));

  // 1. 圆润腰头
  const waist = cylinderComponent(registry, item, definition, detailId, {
    diameterTop: w * 0.78,
    diameterBottom: w * 0.8,
    height: waistH,
    tessellation: 20
  }, { position: { x: 0, y: topY - waistH / 2, z: 0 } }, { parent: node });
  if (waist) waist.scaling.z = zScale;

  // 腰部纽扣或运动裤双抽绳
  if (definition?.type === 'clothing_sweatpants') {
    [-1, 1].forEach((side) => {
      cylinderComponent(registry, item, definition, detailId, {
        diameterTop: 0.008, diameterBottom: 0.008, height: hipH * 0.85, tessellation: 8
      }, { position: { x: side * w * 0.06, y: topY - waistH - hipH * 0.36, z: w * 0.4 * zScale + 0.01 } }, { parent: node });
    });
  } else {
    sphereComponent(registry, item, definition, detailId, {
      diameter: Math.min(0.022, w * 0.06), segments: 8
    }, { position: { x: 0, y: topY - waistH * 0.5, z: w * 0.4 * zScale + 0.008 } }, { parent: node });
  }

  // 2. 臀裆衔接部
  const hip = cylinderComponent(registry, item, definition, 'fabric', {
    diameterTop: w * 0.8,
    diameterBottom: w * 0.84,
    height: hipH,
    tessellation: 20
  }, { position: { x: 0, y: topY - waistH - hipH / 2, z: 0 } }, { parent: node });
  if (hip) hip.scaling.z = zScale;

  // 3. 自然微锥双裤腿 + 裤脚包边
  const legTopD = w * 0.4;
  const legBotD = pantsLength === 'short' ? w * 0.38 : w * 0.31;
  [-1, 1].forEach((side) => {
    const lx = side * w * 0.205;
    const leg = cylinderComponent(registry, item, definition, 'fabric', {
      diameterTop: legTopD,
      diameterBottom: legBotD,
      height: legH,
      tessellation: 16
    }, {
      position: { x: lx, y: legBottomY + legH / 2, z: 0 },
      rotation: { x: 0, y: 0, z: side * 0.03 }
    }, { parent: node });
    if (leg) leg.scaling.z = Math.min(0.95, d / Math.max(0.08, legTopD));

    // 裤脚微卷边
    const cuff = cylinderComponent(registry, item, definition, detailId, {
      diameterTop: legBotD * 1.04,
      diameterBottom: legBotD * 1.04,
      height: Math.min(0.024, legH * 0.05),
      tessellation: 16
    }, {
      position: { x: lx + side * Math.sin(0.03) * (legH / 2), y: legBottomY + 0.012, z: 0 }
    }, { parent: node });
    if (cuff) cuff.scaling.z = Math.min(0.95, d / Math.max(0.08, legTopD));
  });

  // 4. 工装裤立体风琴大侧袋与袋盖
  if (options.hasCargoPockets) {
    [-1, 1].forEach((side) => {
      const pocketY = legBottomY + legH * 0.56;
      const pocketX = side * (w * 0.41);
      boxComponent(registry, item, definition, detailId, {
        width: w * 0.08,
        height: legH * 0.26,
        depth: d * 0.56
      }, { position: { x: pocketX, y: pocketY, z: 0 } }, { parent: node });

      boxComponent(registry, item, definition, 'fabric', {
        width: w * 0.095,
        height: legH * 0.06,
        depth: d * 0.6
      }, { position: { x: pocketX, y: pocketY + legH * 0.11, z: 0 } }, { parent: node });
    });
  }
}

/**
 * 3. 精修版：构建帽子（弧形鸭舌棒球帽、翻边毛球毛线帽、法式斜戴贝雷帽、马鞍卷檐牛仔帽、优雅渔夫帽与礼帽）
 */
export function buildHat(registry, item, definition, node, size, options = {}) {
  const brimType = options.brimType || 'round'; // 'round', 'front', 'none', 'downward', 'cowboy'
  const crownType = options.crownType || 'sphere'; // 'sphere', 'cylinder', 'flat'
  const brimId = resolveCompId(definition, 'brim', 'fabric');
  const detailId = resolveCompId(definition, 'detail', brimId);

  node.getChildMeshes().forEach((m) => m.dispose());
  node.getChildTransformNodes().forEach((n) => n.dispose());

  const w = size.width;
  const d = size.depth;
  const h = size.height;

  // === A. 棒球帽 / 鸭舌帽 (brimType === 'front') ===
  if (brimType === 'front') {
    const isFlatCap = crownType === 'flat';
    const crownR = Math.min(w, d) * 0.37;
    const crownH = isFlatCap ? h * 0.78 : h * 0.88;
    const crownZ = -d * 0.1;

    // 1. 流畅半球/扁冠帽身（Lathe 曲面）
    const profile = isFlatCap
      ? [
          { x: crownR * 0.94, y: 0 },
          { x: crownR * 1.05, y: crownH * 0.42 },
          { x: crownR * 0.92, y: crownH * 0.85 },
          { x: crownR * 0.45, y: crownH },
          { x: 0, y: crownH }
        ]
      : [
          { x: crownR, y: 0 },
          { x: crownR * 0.99, y: crownH * 0.34 },
          { x: crownR * 0.86, y: crownH * 0.68 },
          { x: crownR * 0.56, y: crownH * 0.92 },
          { x: 0, y: crownH }
        ];
    const crown = latheComponent(registry, item, definition, 'fabric', {
      shape: profile,
      tessellation: 28
    }, {
      position: { x: 0, y: 0, z: crownZ },
      rotation: { x: isFlatCap ? 0.12 : 0, y: 0, z: 0 }
    }, { parent: node });
    if (crown) crown.scaling.z = 1.08;

    // 顶部经典小纽扣（棒球帽）
    sphereComponent(registry, item, definition, brimId, {
      diameter: Math.min(0.022, w * 0.08), segments: 10
    }, { position: { x: 0, y: crownH + 0.004, z: crownZ } }, { parent: node });

    // 2. 立体弧形鸭舌前檐（中央主舌 + 左右微斜弧面翼片 + 前端圆弧檐头，告别僵硬方砖！）
    const billZ = crownZ + crownR * 1.02;
    const billD = d * 0.42;
    const billT = Math.max(0.008, h * 0.06);

    // 扁圆盘前伸形成流畅圆弧舌尖 + 内嵌弧形压线层（无突兀方角）
    const billDisc = cylinderComponent(registry, item, definition, brimId, {
      diameterTop: crownR * 1.82,
      diameterBottom: crownR * 1.86,
      height: billT,
      tessellation: 28
    }, {
      position: { x: 0, y: billT * 1.05, z: billZ + billD * 0.16 },
      rotation: { x: 0.14, y: 0, z: 0 }
    }, { parent: node });
    if (billDisc) billDisc.scaling.z = 0.84;

    const billStitch = cylinderComponent(registry, item, definition, brimId, {
      diameterTop: crownR * 1.56,
      diameterBottom: crownR * 1.6,
      height: billT * 0.45,
      tessellation: 24
    }, {
      position: { x: 0, y: billT * 1.38, z: billZ + billD * 0.16 },
      rotation: { x: 0.14, y: 0, z: 0 }
    }, { parent: node });
    if (billStitch) billStitch.scaling.z = 0.82;

    // 后部帽扣调节带
    boxComponent(registry, item, definition, brimId, {
      width: crownR * 0.52,
      height: h * 0.14,
      depth: 0.012
    }, { position: { x: 0, y: h * 0.12, z: crownZ - crownR * 1.06 } }, { parent: node });
    return;
  }

  // === B. 毛线帽 / 贝雷帽 (brimType === 'none') ===
  if (brimType === 'none') {
    if (crownType === 'flat') {
      // 法式贝雷帽：贴合帽口 + 蓬松微斜大圆冠 + 顶部小蒂
      const rimR = Math.min(w, d) * 0.34;
      const topR = Math.min(w, d) * 0.49;
      const profile = [
        { x: rimR, y: 0 },
        { x: rimR * 0.96, y: h * 0.18 },
        { x: topR, y: h * 0.56 },
        { x: topR * 0.9, y: h * 0.86 },
        { x: topR * 0.45, y: h * 0.98 },
        { x: 0, y: h * 0.94 }
      ];
      latheComponent(registry, item, definition, 'fabric', {
        shape: profile,
        tessellation: 30
      }, {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0.08, y: 0, z: -0.14 }
      }, { parent: node });

      // 贝雷帽顶小蒂
      cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: 0.008, diameterBottom: 0.012, height: h * 0.24, tessellation: 10
      }, {
        position: { x: h * 0.08, y: h * 1.02, z: 0 },
        rotation: { x: 0.08, y: 0, z: -0.2 }
      }, { parent: node });
    } else {
      // 针织毛线帽：厚实翻边罗纹折檐 + 微尖针织帽身 + 顶部毛绒球！
      const baseR = Math.min(w, d) * 0.42;
      const cuffH = h * 0.28;
      const crownTopY = h * 0.84;

      // 1. 针织帽身主体（Lathe 微尖圆顶）
      const bodyProfile = [
        { x: baseR * 0.94, y: cuffH * 0.4 },
        { x: baseR * 0.96, y: cuffH * 1.15 },
        { x: baseR * 0.84, y: h * 0.56 },
        { x: baseR * 0.52, y: h * 0.76 },
        { x: 0, y: crownTopY }
      ];
      latheComponent(registry, item, definition, 'fabric', {
        shape: bodyProfile,
        tessellation: 28
      }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

      // 2. 底部厚实翻边罗纹折檐
      const cuffProfile = [
        { x: baseR * 0.92, y: 0 },
        { x: baseR * 1.05, y: 0.006 },
        { x: baseR * 1.06, y: cuffH * 0.86 },
        { x: baseR * 0.95, y: cuffH }
      ];
      latheComponent(registry, item, definition, 'fabric', {
        shape: cuffProfile,
        tessellation: 28
      }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

      // 折檐一圈立体针织罗纹棱条（14条细竖棱，毛线质感瞬间拉满！）
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        cylinderComponent(registry, item, definition, 'fabric', {
          diameterTop: baseR * 0.085,
          diameterBottom: baseR * 0.085,
          height: cuffH * 0.78,
          tessellation: 8
        }, {
          position: { x: Math.cos(ang) * baseR * 1.02, y: cuffH * 0.48, z: Math.sin(ang) * baseR * 1.02 }
        }, { parent: node });
      }

      // 3. 顶部毛绒绒球 (Pom-pom)
      const pomD = Math.min(w * 0.28, h * 0.34);
      sphereComponent(registry, item, definition, 'fabric', {
        diameter: pomD, segments: 14
      }, { position: { x: 0, y: crownTopY + pomD * 0.36, z: 0 } }, { parent: node });
    }
    return;
  }

  // === C. 渔夫帽 (brimType === 'downward') ===
  if (brimType === 'downward') {
    const outerR = Math.min(w, d) * 0.5;
    const crownR = outerR * 0.66;
    const brimTopY = h * 0.32;
    const brimProfile = [
      { x: outerR, y: 0 },
      { x: outerR * 0.98, y: 0.008 },
      { x: crownR * 1.02, y: brimTopY },
      { x: crownR * 0.95, y: brimTopY - 0.006 },
      { x: outerR * 0.94, y: 0 }
    ];
    latheComponent(registry, item, definition, brimId, {
      shape: brimProfile,
      tessellation: 30
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

    const crownProfile = [
      { x: crownR, y: brimTopY - 0.005 },
      { x: crownR * 0.94, y: h * 0.68 },
      { x: crownR * 0.84, y: h * 0.96 },
      { x: crownR * 0.68, y: h },
      { x: 0, y: h }
    ];
    latheComponent(registry, item, definition, 'fabric', {
      shape: crownProfile,
      tessellation: 28
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });
    return;
  }

  // === D. 牛仔帽 (brimType === 'cowboy') ===
  if (brimType === 'cowboy') {
    const outerR = Math.min(w, d) * 0.5;
    const crownR = outerR * 0.58;
    const brimY = h * 0.14;

    // 中心椭圆帽檐底 + 左右上翘卷边翼片
    const baseBrim = cylinderComponent(registry, item, definition, brimId, {
      diameterTop: outerR * 1.65, diameterBottom: outerR * 1.65, height: 0.01, tessellation: 26
    }, { position: { x: 0, y: brimY, z: 0 } }, { parent: node });
    if (baseBrim) baseBrim.scaling.z = 1.15;

    [-1, 1].forEach((side) => {
      boxComponent(registry, item, definition, brimId, {
        width: outerR * 0.45, height: 0.012, depth: outerR * 1.45
      }, {
        position: { x: side * outerR * 0.78, y: brimY + h * 0.1, z: 0 },
        rotation: { x: 0, y: 0, z: side * 0.48 }
      }, { parent: node });
    });

    // 经典双峰微凹牛仔帽冠
    const crownProfile = [
      { x: crownR, y: brimY },
      { x: crownR * 0.92, y: h * 0.66 },
      { x: crownR * 0.72, y: h },
      { x: crownR * 0.3, y: h * 0.88 },
      { x: 0, y: h * 0.86 }
    ];
    const crown = latheComponent(registry, item, definition, 'fabric', {
      shape: crownProfile,
      tessellation: 26
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });
    if (crown) crown.scaling.z = 1.14;

    if (options.hasBand) {
      const band = cylinderComponent(registry, item, definition, detailId, {
        diameterTop: crownR * 1.98, diameterBottom: crownR * 2.02, height: h * 0.14, tessellation: 24
      }, { position: { x: 0, y: brimY + h * 0.08, z: 0 } }, { parent: node });
      if (band) band.scaling.z = 1.14;
    }
    return;
  }

  // === E. 礼帽 / 草帽 / 防晒帽 / 高帽 (brimType === 'round') ===
  const outerR = Math.min(w, d) * 0.5;
  const isSunHat = definition?.type === 'clothing_sun_hat';
  const isTopHat = definition?.type === 'clothing_top_hat';
  const crownR = outerR * (isSunHat ? 0.52 : 0.62);
  const brimY = h * 0.08;

  // 优雅微弧帽檐（Lathe 曲面，外缘柔和下垂或微翘）
  const brimProfile = [
    { x: outerR, y: isTopHat ? brimY * 1.4 : brimY * 0.35 },
    { x: outerR * 0.82, y: brimY * 0.85 },
    { x: crownR, y: brimY },
    { x: crownR, y: brimY - 0.01 },
    { x: outerR * 0.82, y: brimY * 0.72 },
    { x: outerR, y: isTopHat ? brimY * 1.25 : brimY * 0.22 }
  ];
  latheComponent(registry, item, definition, brimId, {
    shape: brimProfile,
    tessellation: 32
  }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

  // 立体帽冠
  const crownProfile = isTopHat
    ? [
        { x: crownR * 0.96, y: brimY },
        { x: crownR * 0.92, y: h * 0.45 },
        { x: crownR * 1.04, y: h * 0.96 },
        { x: crownR * 0.96, y: h },
        { x: 0, y: h }
      ]
    : [
        { x: crownR, y: brimY },
        { x: crownR * 0.95, y: h * 0.65 },
        { x: crownR * 0.82, y: h * 0.94 },
        { x: crownR * 0.56, y: h },
        { x: 0, y: h * (crownType === 'flat' ? 1.0 : 0.96) }
      ];
  latheComponent(registry, item, definition, 'fabric', {
    shape: crownProfile,
    tessellation: 28
  }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

  if (options.hasBand) {
    const bandH = (h - brimY) * 0.22;
    cylinderComponent(registry, item, definition, detailId, {
      diameterTop: crownR * 1.99,
      diameterBottom: crownR * 2.02,
      height: bandH,
      tessellation: 28
    }, { position: { x: 0, y: brimY + bandH / 2, z: 0 } }, { parent: node });

    // 丝带侧边精致蝴蝶结
    [-1, 1].forEach((side) => {
      boxComponent(registry, item, definition, detailId, {
        width: 0.012, height: bandH * 0.72, depth: crownR * 0.34
      }, {
        position: { x: crownR * 1.02, y: brimY + bandH * 0.5, z: side * crownR * 0.16 },
        rotation: { x: side * 0.24, y: 0, z: 0 }
      }, { parent: node });
    });
  }
}

/**
 * 4. 精修版：构建鞋子（圆润流线鞋头、立体鞋底、鞋口凹槽、多道交叉鞋带、高跟优雅弧底与圆润靴筒）
 */
export function buildShoes(registry, item, definition, node, size, options = {}) {
  const heelType = options.heelType || 'flat';
  const shaftType = options.shaftType || 'low';
  const isOpen = !!options.isOpen;
  const detailId = resolveCompId(definition, 'detail', 'sole');

  node.getChildMeshes().forEach((m) => m.dispose());
  node.getChildTransformNodes().forEach((n) => n.dispose());

  const shoeWidth = size.width * 0.38;
  const shoeDepth = size.depth * 0.94;
  const h = size.height;

  [-1, 1].forEach((side) => {
    const xOffset = side * size.width * 0.26;
    const soleH = Math.max(0.014, h * 0.16);
    const heelH = heelType === 'heel' ? h * 0.46 : (heelType === 'mid' ? soleH * 0.55 : 0);

    if (heelType === 'heel') {
      // === 高跟鞋精修造型 ===
      // 1. 前掌圆润鞋底
      cylinderComponent(registry, item, definition, 'sole', {
        diameterTop: shoeWidth * 0.96, diameterBottom: shoeWidth * 0.92, height: soleH * 0.7, tessellation: 18
      }, { position: { x: xOffset, y: soleH * 0.35, z: shoeDepth * 0.24 } }, { parent: node });

      // 2. 倾斜优雅足弓鞋床（前低后高，贴合前掌与细跟）
      const archLen = shoeDepth * 0.62;
      boxComponent(registry, item, definition, 'sole', {
        width: shoeWidth * 0.72, height: soleH * 0.6, depth: archLen
      }, {
        position: { x: xOffset, y: heelH * 0.52 + soleH * 0.25, z: -shoeDepth * 0.05 },
        rotation: { x: Math.atan2(heelH * 0.92, archLen * 0.92), y: 0, z: 0 }
      }, { parent: node });

      // 3. 优雅细高跟（上粗下细圆锥柱）
      cylinderComponent(registry, item, definition, 'sole', {
        diameterTop: shoeWidth * 0.26, diameterBottom: shoeWidth * 0.14, height: heelH, tessellation: 12
      }, { position: { x: xOffset, y: heelH / 2, z: -shoeDepth * 0.34 } }, { parent: node });

      // 4. 尖圆亮漆鞋头 + 优雅浅口侧帮
      const toe = sphereComponent(registry, item, definition, 'fabric', {
        diameterX: shoeWidth * 0.96, diameterY: h * 0.34, diameterZ: shoeDepth * 0.54, segments: 16
      }, { position: { x: xOffset, y: soleH * 0.55 + h * 0.12, z: shoeDepth * 0.24 } }, { parent: node });
      if (toe) toe.rotation.x = 0.06;

      // 5. 后跟包覆圆弧帮与优雅鞋垫
      cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: shoeWidth * 0.76, diameterBottom: shoeWidth * 0.8, height: h * 0.32, tessellation: 16
      }, { position: { x: xOffset, y: heelH + h * 0.14, z: -shoeDepth * 0.31 } }, { parent: node });
      return;
    }

    // === 常规鞋 / 运动鞋 / 皮鞋 / 凉鞋 / 拖鞋 / 马丁靴 / 雨靴 ===
    // 1. 圆润流线鞋底（前后半圆 + 中段平滑衔接）
    const midSoleD = shoeDepth - shoeWidth;
    boxComponent(registry, item, definition, 'sole', {
      width: shoeWidth, height: soleH, depth: Math.max(0.02, midSoleD)
    }, { position: { x: xOffset, y: soleH / 2, z: 0 } }, { parent: node });

    [-1, 1].forEach((zDir) => {
      cylinderComponent(registry, item, definition, 'sole', {
        diameterTop: shoeWidth, diameterBottom: shoeWidth * 1.02, height: soleH, tessellation: 16
      }, { position: { x: xOffset, y: soleH / 2, z: zDir * (midSoleD / 2) } }, { parent: node });
    });

    if (heelH > 0) {
      cylinderComponent(registry, item, definition, 'sole', {
        diameterTop: shoeWidth * 0.96, diameterBottom: shoeWidth * 0.96, height: heelH, tessellation: 14
      }, { position: { x: xOffset, y: heelH / 2, z: -shoeDepth * 0.32 } }, { parent: node });
    }

    if (isOpen) {
      // 凉鞋 / 拖鞋：拱形宽织面鞋带（前中两道弧带）
      const strapH = h * 0.45;
      const arch = cylinderComponent(registry, item, definition, 'fabric', {
        diameterTop: shoeWidth * 0.98, diameterBottom: shoeWidth * 0.98, height: shoeDepth * 0.34, tessellation: 16
      }, {
        position: { x: xOffset, y: soleH + strapH * 0.22, z: shoeDepth * 0.12 },
        rotation: { x: Math.PI / 2, y: 0, z: 0 }
      }, { parent: node });
      if (arch) arch.scaling.y = 0.56;
      return;
    }

    // 2. 圆润流线鞋头与前鞋面
    const frontH = Math.min(h * 0.48, shoeWidth * 0.72);
    sphereComponent(registry, item, definition, 'fabric', {
      diameterX: shoeWidth * 0.95, diameterY: frontH * 1.25, diameterZ: shoeDepth * 0.58, segments: 16
    }, { position: { x: xOffset, y: soleH + frontH * 0.34, z: shoeDepth * 0.16 } }, { parent: node });

    // 3. 圆润后帮 / 靴筒（中筒马丁靴 / 高筒雨靴）
    let shaftH = h * 0.46;
    if (shaftType === 'high') shaftH = h * 0.82;
    else if (shaftType === 'mid') shaftH = h * 0.64;

    const shaft = cylinderComponent(registry, item, definition, 'fabric', {
      diameterTop: shoeWidth * (shaftType === 'high' ? 1.02 : 0.92),
      diameterBottom: shoeWidth * 0.94,
      height: shaftH,
      tessellation: 18
    }, { position: { x: xOffset, y: soleH + shaftH / 2, z: -shoeDepth * 0.2 } }, { parent: node });
    if (shaft) shaft.scaling.z = 1.15;

    // 筒口包边 / 鞋口深色内腔暗示
    const collar = cylinderComponent(registry, item, definition, detailId, {
      diameterTop: shoeWidth * 0.76, diameterBottom: shoeWidth * 0.76, height: 0.012, tessellation: 14
    }, { position: { x: xOffset, y: soleH + shaftH + 0.002, z: -shoeDepth * 0.2 } }, { parent: node });
    if (collar) collar.scaling.z = 1.12;

    // 4. 多道立体横向鞋带细节
    if (options.hasLaces) {
      const laceCount = shaftType === 'mid' ? 4 : 3;
      for (let i = 0; i < laceCount; i++) {
        const t = i / Math.max(1, laceCount - 1);
        const ly = soleH + frontH * 0.84 + t * (shaftH * 0.32);
        const lz = shoeDepth * (0.22 - t * 0.24);
        boxComponent(registry, item, definition, detailId, {
          width: shoeWidth * 0.52,
          height: 0.009,
          depth: 0.014
        }, {
          position: { x: xOffset, y: ly, z: lz },
          rotation: { x: -0.32, y: 0, z: 0 }
        }, { parent: node });
      }
    }
  });
}
