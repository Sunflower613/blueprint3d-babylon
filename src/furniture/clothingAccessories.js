import { boxComponent, cylinderComponent, sphereComponent, latheComponent, coneComponent } from './_helpers.js';

/**
 * 辅助：构建弧形半圆发箍基底（沿 XY 平面拱起，套在头顶）
 */
function buildHeadbandArc(registry, item, def, parent, componentId, radius, bandW, bandT, segments = 14) {
  const startAng = Math.PI * 0.08;
  const endAng = Math.PI * 0.92;
  for (let i = 0; i < segments; i++) {
    const a0 = startAng + ((endAng - startAng) * i) / segments;
    const a1 = startAng + ((endAng - startAng) * (i + 1)) / segments;
    const am = (a0 + a1) / 2;
    const segLen = Math.hypot(
      (Math.cos(a1) - Math.cos(a0)) * radius,
      (Math.sin(a1) - Math.sin(a0)) * radius
    );
    boxComponent(registry, item, def, componentId, {
      width: segLen + 0.004,
      height: bandT,
      depth: bandW
    }, {
      position: { x: Math.cos(am) * radius, y: Math.sin(am) * radius, z: 0 },
      rotation: { x: 0, y: 0, z: am - Math.PI / 2 }
    }, { parent });
  }
}

/**
 * 辅助：构建立体双翼蝴蝶结
 */
function buildBowShape(registry, item, def, parent, mainId, accentId, w, h, d, center, withTails = true) {
  // 左右蓬松蝴蝶结翼片
  [-1, 1].forEach((side) => {
    sphereComponent(registry, item, def, mainId, {
      diameterX: w * 0.46, diameterY: h * 0.64, diameterZ: d * 0.9, segments: 12
    }, {
      position: { x: center.x + side * w * 0.25, y: center.y, z: center.z },
      rotation: { x: 0, y: 0, z: side * 0.22 }
    }, { parent });

    if (withTails) {
      boxComponent(registry, item, def, mainId, {
        width: w * 0.16, height: h * 0.72, depth: d * 0.22
      }, {
        position: { x: center.x + side * w * 0.16, y: center.y - h * 0.42, z: center.z - d * 0.12 },
        rotation: { x: 0.06, y: 0, z: side * 0.28 }
      }, { parent });
    }
  });

  // 中心结扣
  sphereComponent(registry, item, def, accentId, {
    diameterX: w * 0.18, diameterY: h * 0.34, diameterZ: d * 0.85, segments: 10
  }, { position: center }, { parent });
}

// ==================== 20 款发饰定义 ====================

// 1. 丝带蝴蝶结
export const hair_acc_bow_ribbon = {
  type: 'hair_acc_bow_ribbon',
  name: '丝带蝴蝶结',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.14, depth: 0.04, height: 0.12 },
  components: [
    { id: 'ribbon', label: '丝带主色', defaultColor: '#e91e63' },
    { id: 'knot', label: '中心结扣', defaultColor: '#f8bbd0' }
  ],
  build(registry, item, node, size) {
    buildBowShape(registry, item, hair_acc_bow_ribbon, node, 'ribbon', 'knot', size.width, size.height, size.depth, { x: 0, y: size.height * 0.62, z: 0 }, true);
  }
};

// 2. 丝绒大蝴蝶结
export const hair_acc_velvet_bow = {
  type: 'hair_acc_velvet_bow',
  name: '丝绒大蝴蝶结',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.18, depth: 0.05, height: 0.14 },
  components: [
    { id: 'ribbon', label: '丝绒缎带', defaultColor: '#880e4f' },
    { id: 'pearl', label: '珍珠中心扣', defaultColor: '#fffde7' }
  ],
  build(registry, item, node, size) {
    buildBowShape(registry, item, hair_acc_velvet_bow, node, 'ribbon', 'ribbon', size.width, size.height, size.depth, { x: 0, y: size.height * 0.62, z: 0 }, true);
    sphereComponent(registry, item, hair_acc_velvet_bow, 'pearl', {
      diameter: Math.min(size.width * 0.14, 0.024), segments: 12
    }, { position: { x: 0, y: size.height * 0.62, z: size.depth * 0.44 } }, { parent: node });
  }
};

// 3. 绢花发饰
export const hair_acc_silk_flower = {
  type: 'hair_acc_silk_flower',
  name: '绢花发饰',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'side',
  defaultSize: { width: 0.1, depth: 0.045, height: 0.1 },
  components: [
    { id: 'petal', label: '绢花花瓣', defaultColor: '#f48fb1' },
    { id: 'center', label: '金色花蕊', defaultColor: '#ffd54f' },
    { id: 'leaf', label: '绿叶托饰', defaultColor: '#66bb6a' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.3;
    const cy = size.height * 0.5;
    // 外层 6 瓣 + 内层 5 瓣立体花瓣
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      sphereComponent(registry, item, hair_acc_silk_flower, 'petal', {
        diameterX: r * 1.15, diameterY: r * 1.15, diameterZ: size.depth * 0.55, segments: 10
      }, { position: { x: Math.cos(a) * r * 0.72, y: cy + Math.sin(a) * r * 0.72, z: 0 } }, { parent: node });
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      sphereComponent(registry, item, hair_acc_silk_flower, 'petal', {
        diameterX: r * 0.75, diameterY: r * 0.75, diameterZ: size.depth * 0.52, segments: 10
      }, { position: { x: Math.cos(a) * r * 0.38, y: cy + Math.sin(a) * r * 0.38, z: size.depth * 0.18 } }, { parent: node });
    }
    // 花蕊
    sphereComponent(registry, item, hair_acc_silk_flower, 'center', {
      diameter: r * 0.65, segments: 12
    }, { position: { x: 0, y: cy, z: size.depth * 0.28 } }, { parent: node });
    // 两片绿叶
    [-1, 1].forEach((side) => {
      sphereComponent(registry, item, hair_acc_silk_flower, 'leaf', {
        diameterX: r * 1.1, diameterY: r * 0.45, diameterZ: size.depth * 0.28, segments: 10
      }, {
        position: { x: side * r * 1.1, y: cy - r * 0.75, z: -size.depth * 0.18 },
        rotation: { x: 0, y: 0, z: -side * 0.55 }
      }, { parent: node });
    });
  }
};

// 4. 山茶花发饰
export const hair_acc_camellia = {
  type: 'hair_acc_camellia',
  name: '山茶花发饰',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'side',
  defaultSize: { width: 0.09, depth: 0.04, height: 0.09 },
  components: [
    { id: 'petal', label: '纯白山茶花瓣', defaultColor: '#fafafa' },
    { id: 'trim', label: '香槟金花托', defaultColor: '#d4af37' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.3;
    const cy = size.height * 0.5;
    for (let layer = 0; layer < 2; layer++) {
      const n = layer === 0 ? 7 : 5;
      const lr = r * (layer === 0 ? 0.76 : 0.4);
      const pd = r * (layer === 0 ? 1.05 : 0.72);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + layer * 0.4;
        sphereComponent(registry, item, hair_acc_camellia, 'petal', {
          diameterX: pd, diameterY: pd, diameterZ: size.depth * 0.42, segments: 10
        }, { position: { x: Math.cos(a) * lr, y: cy + Math.sin(a) * lr, z: layer * size.depth * 0.22 } }, { parent: node });
      }
    }
    sphereComponent(registry, item, hair_acc_camellia, 'trim', {
      diameter: r * 0.55, segments: 12
    }, { position: { x: 0, y: cy, z: size.depth * 0.35 } }, { parent: node });
  }
};

// 5. 步摇发簪
export const hair_acc_hairpin_jade = {
  type: 'hair_acc_hairpin_jade',
  name: '步摇发簪',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.18, depth: 0.03, height: 0.1 },
  components: [
    { id: 'rod', label: '金丝簪杆', defaultColor: '#d4af37' },
    { id: 'jade', label: '玉雕簪头', defaultColor: '#80cbc4' },
    { id: 'pearl', label: '步摇珠流苏', defaultColor: '#fffde7' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const rodY = h * 0.76;
    // 细长斜插簪杆
    cylinderComponent(registry, item, hair_acc_hairpin_jade, 'rod', {
      diameterTop: 0.005, diameterBottom: 0.008, height: w * 0.92, tessellation: 10
    }, {
      position: { x: 0, y: rodY, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 - 0.14 }
    }, { parent: node });

    // 玉雕莲花簪头
    const headX = w * 0.36;
    const headY = rodY + 0.012;
    sphereComponent(registry, item, hair_acc_hairpin_jade, 'jade', {
      diameter: 0.026, segments: 12
    }, { position: { x: headX, y: headY, z: 0 } }, { parent: node });

    // 两串垂坠步摇珠流苏
    [0, -0.022].forEach((dx, idx) => {
      const chainH = h * (0.58 - idx * 0.12);
      cylinderComponent(registry, item, hair_acc_hairpin_jade, 'rod', {
        diameterTop: 0.0025, diameterBottom: 0.0025, height: chainH, tessellation: 8
      }, { position: { x: headX + dx, y: headY - chainH / 2, z: 0.006 } }, { parent: node });

      sphereComponent(registry, item, hair_acc_hairpin_jade, 'pearl', {
        diameter: 0.012, segments: 10
      }, { position: { x: headX + dx, y: headY - chainH, z: 0.006 } }, { parent: node });
    });
  }
};

// 6. 雕花木簪
export const hair_acc_hairpin_wood = {
  type: 'hair_acc_hairpin_wood',
  name: '雕花木簪',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.17, depth: 0.024, height: 0.05 },
  components: [
    { id: 'wood', label: '檀木簪身', defaultColor: '#5d4037' },
    { id: 'gem', label: '祥云珠饰', defaultColor: '#c62828' }
  ],
  build(registry, item, node, size) {
    const cy = size.height * 0.5;
    cylinderComponent(registry, item, hair_acc_hairpin_wood, 'wood', {
      diameterTop: 0.005, diameterBottom: 0.011, height: size.width * 0.9, tessellation: 12
    }, {
      position: { x: 0, y: cy, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 - 0.1 }
    }, { parent: node });

    sphereComponent(registry, item, hair_acc_hairpin_wood, 'gem', {
      diameter: 0.022, segments: 12
    }, { position: { x: size.width * 0.38, y: cy + 0.008, z: 0 } }, { parent: node });
  }
};

// 7. 流苏发钗
export const hair_acc_hairpin_tassel = {
  type: 'hair_acc_hairpin_tassel',
  name: '流苏发钗',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.12, depth: 0.03, height: 0.13 },
  components: [
    { id: 'metal', label: '双股发钗', defaultColor: '#d4af37' },
    { id: 'tassel', label: '红色流苏', defaultColor: '#c62828' }
  ],
  build(registry, item, node, size) {
    const topY = size.height * 0.85;
    // 双股 U 形钗脚
    [-0.012, 0.012].forEach((dx) => {
      cylinderComponent(registry, item, hair_acc_hairpin_tassel, 'metal', {
        diameterTop: 0.005, diameterBottom: 0.004, height: size.height * 0.72, tessellation: 8
      }, { position: { x: dx, y: topY - size.height * 0.36, z: 0 } }, { parent: node });
    });
    // 顶部祥云横梁与玉花装饰
    boxComponent(registry, item, hair_acc_hairpin_tassel, 'metal', {
      width: size.width * 0.55, height: 0.016, depth: 0.012
    }, { position: { x: 0, y: topY, z: 0 } }, { parent: node });

    // 左右双流苏穗
    [-size.width * 0.24, size.width * 0.24].forEach((tx) => {
      cylinderComponent(registry, item, hair_acc_hairpin_tassel, 'metal', {
        diameterTop: 0.0025, diameterBottom: 0.0025, height: size.height * 0.35, tessellation: 6
      }, { position: { x: tx, y: topY - size.height * 0.18, z: 0.005 } }, { parent: node });

      coneComponent(registry, item, hair_acc_hairpin_tassel, 'tassel', {
        width: 0.018, height: size.height * 0.34, depth: 0.018
      }, { position: { x: tx, y: topY - size.height * 0.48, z: 0.005 } }, { parent: node });
    });
  }
};

// 8. 糖果色BB夹
export const hair_acc_bb_clip = {
  type: 'hair_acc_bb_clip',
  name: '糖果色BB夹',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'side',
  defaultSize: { width: 0.065, depth: 0.016, height: 0.045 },
  components: [
    { id: 'clip1', label: '上排彩夹', defaultColor: '#ff8a80' },
    { id: 'clip2', label: '下排彩夹', defaultColor: '#ffd54f' }
  ],
  build(registry, item, node, size) {
    [
      { id: 'clip1', y: size.height * 0.68, rot: 0.08 },
      { id: 'clip2', y: size.height * 0.32, rot: -0.06 }
    ].forEach((c) => {
      sphereComponent(registry, item, hair_acc_bb_clip, c.id, {
        diameterX: size.width * 0.92, diameterY: size.height * 0.28, diameterZ: size.depth * 0.6, segments: 12
      }, { position: { x: 0, y: c.y, z: 0 }, rotation: { x: 0, y: 0, z: c.rot } }, { parent: node });
    });
  }
};

// 9. 珍珠一字夹
export const hair_acc_pearl_clip = {
  type: 'hair_acc_pearl_clip',
  name: '珍珠一字夹',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'side',
  defaultSize: { width: 0.075, depth: 0.018, height: 0.025 },
  components: [
    { id: 'base', label: '金色夹托', defaultColor: '#d4af37' },
    { id: 'pearl', label: '光泽珍珠', defaultColor: '#fffdf7' }
  ],
  build(registry, item, node, size) {
    const cy = size.height * 0.5;
    boxComponent(registry, item, hair_acc_pearl_clip, 'base', {
      width: size.width, height: 0.006, depth: 0.008
    }, { position: { x: 0, y: cy, z: -0.003 } }, { parent: node });

    const count = 6;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const px = -size.width * 0.4 + t * size.width * 0.8;
      const pSize = 0.01 + Math.sin(t * Math.PI) * 0.005;
      sphereComponent(registry, item, hair_acc_pearl_clip, 'pearl', {
        diameter: pSize, segments: 12
      }, { position: { x: px, y: cy, z: 0.004 } }, { parent: node });
    }
  }
};

// 10. 鲨鱼抓夹
export const hair_acc_claw_clip = {
  type: 'hair_acc_claw_clip',
  name: '鲨鱼抓夹',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.11, depth: 0.055, height: 0.055 },
  components: [
    { id: 'body', label: '磨砂夹体', defaultColor: '#d7b48a' },
    { id: 'spring', label: '金属转轴弹簧', defaultColor: '#d4af37' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const d = size.depth;
    // 中心金属弹簧轴
    cylinderComponent(registry, item, hair_acc_claw_clip, 'spring', {
      diameterTop: 0.012, diameterBottom: 0.012, height: w * 0.34, tessellation: 12
    }, { position: { x: 0, y: h * 0.52, z: 0 }, rotation: { x: 0, y: 0, z: Math.PI / 2 } }, { parent: node });

    // 上下对称弧形夹片 + 夹齿
    [-1, 1].forEach((zSide) => {
      boxComponent(registry, item, hair_acc_claw_clip, 'body', {
        width: w, height: h * 0.65, depth: 0.01
      }, {
        position: { x: 0, y: h * 0.56, z: zSide * d * 0.28 },
        rotation: { x: -zSide * 0.34, y: 0, z: 0 }
      }, { parent: node });

      for (let i = -2; i <= 2; i++) {
        boxComponent(registry, item, hair_acc_claw_clip, 'body', {
          width: 0.008, height: h * 0.42, depth: 0.012
        }, { position: { x: i * w * 0.19, y: h * 0.24, z: zSide * d * 0.14 } }, { parent: node });
      }
    });
  }
};

// 11. 简约宽发箍
export const hair_acc_headband_plain = {
  type: 'hair_acc_headband_plain',
  name: '简约宽发箍',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'band',
  defaultSize: { width: 0.2, depth: 0.05, height: 0.14 },
  components: [
    { id: 'band', label: '绒布宽发箍', defaultColor: '#5c6bc0' }
  ],
  build(registry, item, node, size) {
    buildHeadbandArc(registry, item, hair_acc_headband_plain, node, 'band', size.width * 0.48, size.depth * 0.72, 0.018, 16);
  }
};

// 12. 珍珠发箍
export const hair_acc_headband_pearl = {
  type: 'hair_acc_headband_pearl',
  name: '珍珠发箍',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'band',
  defaultSize: { width: 0.2, depth: 0.04, height: 0.14 },
  components: [
    { id: 'band', label: '金属细箍', defaultColor: '#d4af37' },
    { id: 'pearl', label: '镶嵌珍珠', defaultColor: '#fffdf7' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.48;
    buildHeadbandArc(registry, item, hair_acc_headband_pearl, node, 'band', r, 0.012, 0.008, 16);
    const count = 11;
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.14 + (0.72 * i) / (count - 1));
      const pD = 0.012 + Math.sin(((i + 0.5) / count) * Math.PI) * 0.008;
      sphereComponent(registry, item, hair_acc_headband_pearl, 'pearl', {
        diameter: pD, segments: 12
      }, { position: { x: Math.cos(a) * (r + 0.009), y: Math.sin(a) * (r + 0.009), z: 0 } }, { parent: node });
    }
  }
};

// 13. 猫耳发箍
export const hair_acc_cat_ears = {
  type: 'hair_acc_cat_ears',
  name: '猫耳发箍',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'band',
  defaultSize: { width: 0.21, depth: 0.05, height: 0.19 },
  components: [
    { id: 'band', label: '发箍与外耳', defaultColor: '#263238' },
    { id: 'inner', label: '粉色内耳绒', defaultColor: '#f8bbd0' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.46;
    buildHeadbandArc(registry, item, hair_acc_cat_ears, node, 'band', r, 0.016, 0.01, 16);

    [-1, 1].forEach((side) => {
      const earA = Math.PI * 0.5 - side * 0.56;
      const ex = Math.cos(earA) * (r + 0.025);
      const ey = Math.sin(earA) * (r + 0.025);
      const ear = coneComponent(registry, item, hair_acc_cat_ears, 'band', {
        width: 0.055, height: 0.068, depth: 0.028
      }, {
        position: { x: ex, y: ey, z: 0 },
        rotation: { x: 0, y: 0, z: -side * 0.48 }
      }, { parent: node });
      if (ear) ear.scaling.z = 0.48;

      const innerEar = coneComponent(registry, item, hair_acc_cat_ears, 'inner', {
        width: 0.032, height: 0.044, depth: 0.016
      }, {
        position: { x: ex, y: ey - 0.003, z: 0.008 },
        rotation: { x: 0, y: 0, z: -side * 0.48 }
      }, { parent: node });
      if (innerEar) innerEar.scaling.z = 0.48;
    });
  }
};

// 14. Lolita蝴蝶结发带 (KC)
export const hair_acc_lolita_kc = {
  type: 'hair_acc_lolita_kc',
  name: 'Lolita发带',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'band',
  defaultSize: { width: 0.24, depth: 0.08, height: 0.2 },
  components: [
    { id: 'band', label: '缎面发带与大蝴蝶结', defaultColor: '#f48fb1' },
    { id: 'lace', label: '白色蕾丝花边', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.42;
    buildHeadbandArc(registry, item, hair_acc_lolita_kc, node, 'band', r, 0.028, 0.012, 16);
    buildHeadbandArc(registry, item, hair_acc_lolita_kc, node, 'lace', r + 0.008, 0.036, 0.006, 16);

    // 偏侧大号 Lolita 双层蝴蝶结
    buildBowShape(registry, item, hair_acc_lolita_kc, node, 'band', 'lace', 0.13, 0.095, 0.042, {
      x: r * 0.42, y: r + 0.036, z: 0.008
    }, true);
  }
};

// 15. Lolita矩形头饰 (Headdress)
export const hair_acc_lolita_headdress = {
  type: 'hair_acc_lolita_headdress',
  name: 'Lolita矩形头饰',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'top',
  defaultSize: { width: 0.24, depth: 0.09, height: 0.06 },
  components: [
    { id: 'body', label: '缎面主底', defaultColor: '#c2185b' },
    { id: 'lace', label: '荷叶蕾丝花边', defaultColor: '#ffffff' },
    { id: 'ribbon', label: '两侧蝴蝶结', defaultColor: '#f8bbd0' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    // 贴合头顶微弧的三段矩形底托 + 周边蕾丝荷叶边
    [-1, 0, 1].forEach((pos) => {
      const segW = w * 0.34;
      boxComponent(registry, item, hair_acc_lolita_headdress, 'body', {
        width: segW, height: 0.014, depth: d * 0.65
      }, {
        position: { x: pos * segW * 0.88, y: 0.028 - Math.abs(pos) * 0.012, z: 0 },
        rotation: { x: 0, y: 0, z: -pos * 0.28 }
      }, { parent: node });

      boxComponent(registry, item, hair_acc_lolita_headdress, 'lace', {
        width: segW * 1.06, height: 0.008, depth: d * 0.96
      }, {
        position: { x: pos * segW * 0.88, y: 0.022 - Math.abs(pos) * 0.012, z: 0 },
        rotation: { x: 0, y: 0, z: -pos * 0.28 }
      }, { parent: node });
    });

    // 左右两端精致蝴蝶结
    [-1, 1].forEach((side) => {
      buildBowShape(registry, item, hair_acc_lolita_headdress, node, 'ribbon', 'lace', 0.055, 0.042, 0.022, {
        x: side * w * 0.38, y: 0.026, z: 0.008
      }, false);
    });
  }
};

// 16. 波奈特 (Lolita Bonnet)
export const hair_acc_bonnet = {
  type: 'hair_acc_bonnet',
  name: '波奈特',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'top',
  defaultSize: { width: 0.26, depth: 0.22, height: 0.16 },
  components: [
    { id: 'body', label: '波奈特帽罩', defaultColor: '#f8bbd0' },
    { id: 'lace', label: '宽檐蕾丝花边', defaultColor: '#ffffff' },
    { id: 'ribbon', label: '丝带蝴蝶结', defaultColor: '#ec407a' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.44;
    // 拱形宽帽檐与后脑帽罩（沿头顶前后展开）
    buildHeadbandArc(registry, item, hair_acc_bonnet, node, 'body', r, size.depth * 0.72, 0.016, 18);
    // 前沿加宽荷叶蕾丝圆弧檐
    buildHeadbandArc(registry, item, hair_acc_bonnet, node, 'lace', r + 0.012, size.depth * 0.26, 0.012, 18);

    // 帽罩后盖
    sphereComponent(registry, item, hair_acc_bonnet, 'body', {
      diameterX: r * 1.72, diameterY: r * 1.4, diameterZ: size.depth * 0.62, segments: 16
    }, { position: { x: 0, y: r * 0.56, z: -size.depth * 0.28 } }, { parent: node });

    // 顶部大丝带装饰与两侧垂落绑带蝴蝶结
    buildBowShape(registry, item, hair_acc_bonnet, node, 'ribbon', 'lace', 0.11, 0.075, 0.036, {
      x: 0, y: r + 0.028, z: size.depth * 0.16
    }, false);

    [-1, 1].forEach((side) => {
      boxComponent(registry, item, hair_acc_bonnet, 'ribbon', {
        width: 0.024, height: size.height * 0.65, depth: 0.008
      }, {
        position: { x: side * r * 0.96, y: 0.01, z: size.depth * 0.12 },
        rotation: { x: 0, y: 0, z: side * 0.08 }
      }, { parent: node });
    });
  }
};

// 17. 迷你小礼帽
export const hair_acc_mini_top_hat = {
  type: 'hair_acc_mini_top_hat',
  name: '迷你小礼帽',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'top',
  defaultSize: { width: 0.15, depth: 0.15, height: 0.11 },
  components: [
    { id: 'hat', label: '丝绒小帽身', defaultColor: '#212121' },
    { id: 'ribbon', label: '缎带与玫瑰', defaultColor: '#c62828' },
    { id: 'lace', label: '帽檐蕾丝', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    const outerR = size.width * 0.48;
    const crownR = outerR * 0.62;
    const h = size.height;

    // 优雅微翘圆形帽檐
    const brimProfile = [
      { x: outerR, y: 0.018 },
      { x: outerR * 0.8, y: 0.008 },
      { x: crownR, y: 0.008 },
      { x: crownR, y: 0 },
      { x: outerR * 0.8, y: 0 },
      { x: outerR, y: 0.01 }
    ];
    latheComponent(registry, item, hair_acc_mini_top_hat, 'hat', {
      shape: brimProfile, tessellation: 26
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

    // 蕾丝衬边
    cylinderComponent(registry, item, hair_acc_mini_top_hat, 'lace', {
      diameterTop: outerR * 2.08, diameterBottom: outerR * 2.12, height: 0.004, tessellation: 24
    }, { position: { x: 0, y: 0.004, z: 0 } }, { parent: node });

    // 微微上扩的复古小礼帽冠
    cylinderComponent(registry, item, hair_acc_mini_top_hat, 'hat', {
      diameterTop: crownR * 2.12, diameterBottom: crownR * 1.94, height: h * 0.88, tessellation: 24
    }, { position: { x: 0, y: h * 0.48, z: 0 } }, { parent: node });

    // 红色缎带与侧边玫瑰花饰
    cylinderComponent(registry, item, hair_acc_mini_top_hat, 'ribbon', {
      diameterTop: crownR * 2.02, diameterBottom: crownR * 2.0, height: h * 0.22, tessellation: 24
    }, { position: { x: 0, y: h * 0.18, z: 0 } }, { parent: node });

    sphereComponent(registry, item, hair_acc_mini_top_hat, 'ribbon', {
      diameter: 0.032, segments: 12
    }, { position: { x: crownR * 1.05, y: h * 0.26, z: 0.016 } }, { parent: node });
  }
};

// 18. 迷你皇冠
export const hair_acc_mini_crown = {
  type: 'hair_acc_mini_crown',
  name: '迷你皇冠',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'top',
  defaultSize: { width: 0.11, depth: 0.11, height: 0.07 },
  components: [
    { id: 'gold', label: '鎏金冠身', defaultColor: '#ffd54f' },
    { id: 'gem', label: '镶嵌宝石', defaultColor: '#e91e63' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.42;
    const h = size.height;
    // 底部中空金属冠环
    const ringProfile = [
      { x: r - 0.006, y: 0 },
      { x: r + 0.005, y: 0 },
      { x: r + 0.005, y: h * 0.24 },
      { x: r - 0.006, y: h * 0.24 },
      { x: r - 0.006, y: 0 }
    ];
    latheComponent(registry, item, hair_acc_mini_crown, 'gold', {
      shape: ringProfile, tessellation: 24
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

    // 8 枚环绕皇冠尖顶与圆珠宝石
    const spikes = 8;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * Math.PI * 2;
      const isFront = i === 2;
      const sh = h * (isFront ? 0.8 : (i % 2 === 0 ? 0.68 : 0.5));
      coneComponent(registry, item, hair_acc_mini_crown, 'gold', {
        width: r * 0.42, height: sh, depth: 0.008
      }, {
        position: { x: Math.cos(a) * r, y: h * 0.2 + sh / 2, z: Math.sin(a) * r },
        rotation: { x: 0, y: -a + Math.PI / 2, z: 0 }
      }, { parent: node });

      sphereComponent(registry, item, hair_acc_mini_crown, isFront || i % 2 === 0 ? 'gem' : 'gold', {
        diameter: isFront ? 0.014 : 0.009, segments: 10
      }, { position: { x: Math.cos(a) * r, y: h * 0.22 + sh, z: Math.sin(a) * r } }, { parent: node });
    }
  }
};

// 19. 丝绸大肠发圈
export const hair_acc_scrunchie = {
  type: 'hair_acc_scrunchie',
  name: '丝绸大肠发圈',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.1, depth: 0.1, height: 0.045 },
  components: [
    { id: 'fabric', label: '丝绸褶皱面', defaultColor: '#ce93d8' }
  ],
  build(registry, item, node, size) {
    const r = size.width * 0.34;
    const cy = size.height * 0.5;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      sphereComponent(registry, item, hair_acc_scrunchie, 'fabric', {
        diameterX: size.width * 0.34,
        diameterY: size.height * (0.86 + (i % 2) * 0.16),
        diameterZ: size.width * 0.32,
        segments: 10
      }, { position: { x: Math.cos(a) * r, y: cy, z: Math.sin(a) * r } }, { parent: node });
    }
  }
};

// 20. 蕾丝头纱发饰
export const hair_acc_veil_clip = {
  type: 'hair_acc_veil_clip',
  name: '蕾丝头纱发饰',
  unit: 'm',
  isHairAccessory: true,
  accessoryMount: 'back',
  defaultSize: { width: 0.22, depth: 0.14, height: 0.32 },
  components: [
    { id: 'bow', label: '缎面蝴蝶结发梳', defaultColor: '#ffffff' },
    { id: 'veil_glass', label: '轻盈薄纱头纱', defaultColor: '#f8fafc' }
  ],
  build(registry, item, node, size) {
    const topY = size.height * 0.88;
    // 顶部缎面蝴蝶结发梳
    buildBowShape(registry, item, hair_acc_veil_clip, node, 'bow', 'bow', size.width * 0.62, 0.075, 0.036, {
      x: 0, y: topY, z: size.depth * 0.14
    }, false);

    // 双层微蓬半透薄纱（组件名包含 glass 自动启用半透明玻璃/轻纱质感！）
    [
      { h: size.height * 0.84, rBot: size.width * 0.54, z: -size.depth * 0.12 },
      { h: size.height * 0.62, rBot: size.width * 0.44, z: -size.depth * 0.22 }
    ].forEach((layer) => {
      const veil = cylinderComponent(registry, item, hair_acc_veil_clip, 'veil_glass', {
        diameterTop: size.width * 0.32,
        diameterBottom: layer.rBot * 2,
        height: layer.h,
        tessellation: 18
      }, {
        position: { x: 0, y: topY - layer.h / 2 - 0.01, z: layer.z },
        rotation: { x: -0.14, y: 0, z: 0 }
      }, { parent: node });
      if (veil) veil.scaling.z = 0.46;
    });
  }
};
