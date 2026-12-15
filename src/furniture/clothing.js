import { boxComponent, cylinderComponent, sphereComponent, latheComponent } from './_helpers.js';
import { buildCloth, buildPantsOrSkirt, buildHat, buildShoes } from './clothingBuilders.js';
export { buildCloth, buildPantsOrSkirt, buildHat, buildShoes };
// ==================== 7. 模特 (3个) ====================

export const clothing_mannequin_male = {
  type: 'clothing_mannequin_male',
  name: '男装模特',
  getHeadAnchor(size) {
    const headD = size.width * 0.4;
    const headCenterY = size.height * 0.92 + headD / 2;
    return { centerY: headCenterY, centerZ: 0, radiusX: headD * 0.5, radiusY: headD * 0.52, radiusZ: headD * 0.5 };
  },
  unit: 'm',
  defaultSize: { width: 0.4, depth: 0.2, height: 1.85 },
  components: [
    { id: 'body', label: '模特本体', defaultColor: '#e0d0c0' },
    { id: 'base', label: '支架底盘', defaultColor: '#8c6c50' }
  ],
  build(registry, item, node, size) {
    buildMannequin(registry, item, clothing_mannequin_male, node, size, 'male');
  }
};

export const clothing_mannequin_female = {
  type: 'clothing_mannequin_female',
  name: '女装模特',
  getHeadAnchor(size) {
    const headD = size.width * 0.4;
    const headCenterY = size.height * 0.92 + headD / 2;
    return { centerY: headCenterY, centerZ: 0, radiusX: headD * 0.5, radiusY: headD * 0.52, radiusZ: headD * 0.5 };
  },
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.18, height: 1.7 },
  components: [
    { id: 'body', label: '模特本体', defaultColor: '#e0d0c0' },
    { id: 'base', label: '支架底盘', defaultColor: '#8c6c50' }
  ],
  build(registry, item, node, size) {
    buildMannequin(registry, item, clothing_mannequin_female, node, size, 'female');
  }
};

export const clothing_mannequin_child = {
  type: 'clothing_mannequin_child',
  name: '童装模特',
  getHeadAnchor(size) {
    const headD = size.width * 0.5;
    const headCenterY = size.height * 0.92 + headD / 2;
    return { centerY: headCenterY, centerZ: 0, radiusX: headD * 0.5, radiusY: headD * 0.52, radiusZ: headD * 0.5 };
  },
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.15, height: 1.1 },
  components: [
    { id: 'body', label: '模特本体', defaultColor: '#e0d0c0' },
    { id: 'base', label: '支架底盘', defaultColor: '#8c6c50' }
  ],
  build(registry, item, node, size) {
    buildMannequin(registry, item, clothing_mannequin_child, node, size, 'child');
  }
};

/**
 * 5. 构建陈列模特 (男、女、小孩)
 */
export function buildMannequin(registry, item, definition, node, size, gender) {
  node.getChildMeshes().forEach(m => m.dispose());

  // 统一提取所有部件的高度、尺寸和Y轴坐标计算，防止局部引用死区
  const plateH = size.height * 0.03;
  const rodH = size.height * 0.48;
  const hipsY = plateH + rodH;
  const hipsH = size.height * 0.12;
  const chestY = hipsY + hipsH;
  const chestH = size.height * 0.24;
  const neckY = chestY + chestH;
  const neckH = size.height * 0.05;
  const headY = neckY + neckH;
  const headD = gender === 'child' ? size.width * 0.5 : size.width * 0.4;

  // 1. 底座圆盘
  cylinderComponent(registry, item, definition, 'base', {
    height: plateH,
    diameterTop: size.width,
    diameterBottom: size.width,
    tessellation: 20
  }, {
    position: { x: 0, y: plateH / 2, z: 0 }
  }, { parent: node });

  // 2. 底座撑杆
  cylinderComponent(registry, item, definition, 'base', {
    height: rodH,
    diameterTop: size.width * 0.05,
    diameterBottom: size.width * 0.05,
    tessellation: 8
  }, {
    position: { x: 0, y: plateH + rodH / 2, z: 0 }
  }, { parent: node });

  // 3. 臀部
  boxComponent(registry, item, definition, 'body', {
    width: size.width * 0.8,
    height: hipsH,
    depth: size.depth * 0.7
  }, {
    position: { x: 0, y: hipsY + hipsH / 2, z: 0 }
  }, { parent: node });

  // 4. 胸腹腔
  if (gender === 'female') {
    // 下腹部
    boxComponent(registry, item, definition, 'body', {
      width: size.width * 0.64,
      height: chestH * 0.5,
      depth: size.depth * 0.48
    }, {
      position: { x: 0, y: chestY + chestH * 0.25, z: 0 }
    }, { parent: node });

    // 上胸部
    boxComponent(registry, item, definition, 'body', {
      width: size.width * 0.74,
      height: chestH * 0.5,
      depth: size.depth * 0.52
    }, {
      position: { x: 0, y: chestY + chestH * 0.75, z: 0 }
    }, { parent: node });

    // 胸部曲线点缀
    [-1, 1].forEach(side => {
      sphereComponent(registry, item, definition, 'body', {
        diameter: size.width * 0.16
      }, {
        position: { x: side * size.width * 0.15, y: chestY + chestH * 0.68, z: size.depth * 0.22 }
      }, { parent: node });
    });
  } else if (gender === 'male') {
    // 下腹部
    boxComponent(registry, item, definition, 'body', {
      width: size.width * 0.72,
      height: chestH * 0.5,
      depth: size.depth * 0.54
    }, {
      position: { x: 0, y: chestY + chestH * 0.25, z: 0 }
    }, { parent: node });

    // 上胸部
    boxComponent(registry, item, definition, 'body', {
      width: size.width * 0.82,
      height: chestH * 0.5,
      depth: size.depth * 0.58
    }, {
      position: { x: 0, y: chestY + chestH * 0.75, z: 0 }
    }, { parent: node });
  } else {
    // 小孩
    boxComponent(registry, item, definition, 'body', {
      width: size.width * 0.68,
      height: chestH,
      depth: size.depth * 0.52
    }, {
      position: { x: 0, y: chestY + chestH / 2, z: 0 }
    }, { parent: node });
  }

  // 5. 脖颈
  cylinderComponent(registry, item, definition, 'body', {
    height: neckH,
    diameterTop: size.width * 0.2,
    diameterBottom: size.width * 0.2,
    tessellation: 12
  }, {
    position: { x: 0, y: neckY + neckH / 2, z: 0 }
  }, { parent: node });

  // 6. 头部
  sphereComponent(registry, item, definition, 'body', {
    diameter: headD
  }, {
    position: { x: 0, y: headY + headD / 2, z: 0 }
  }, { parent: node });
}

// ==================== 1. 衣服 (10件) ====================

export const clothing_t_shirt = {
  type: 'clothing_t_shirt',
  name: 'T恤',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.2, height: 0.6 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#4fc3f7' },
    { id: 'collar', label: '领口配饰', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_t_shirt, node, size, { sleeveType: 'short', hasCollar: true });
  }
};

export const clothing_shirt = {
  type: 'clothing_shirt',
  name: '衬衫',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.2, height: 0.6 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#e0f7fa' },
    { id: 'collar', label: '领口细节', defaultColor: '#b2ebf2' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_shirt, node, size, { sleeveType: 'long', hasCollar: true });
  }
};

export const clothing_sweater = {
  type: 'clothing_sweater',
  name: '毛衣',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.2, height: 0.6 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#ffe082' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_sweater, node, size, { sleeveType: 'long', hasCollar: false });
  }
};

export const clothing_coat = {
  type: 'clothing_coat',
  name: '大衣',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.23, height: 0.95 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#8d6e63' },
    { id: 'collar', label: '衣领细节', defaultColor: '#5d4037' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_coat, node, size, { sleeveType: 'long', hasCollar: true });
  }
};

export const clothing_jacket = {
  type: 'clothing_jacket',
  name: '夹克',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.23, height: 0.65 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#37474f' },
    { id: 'collar', label: '领口饰边', defaultColor: '#263238' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_jacket, node, size, { sleeveType: 'long', hasCollar: true });
  }
};

export const clothing_hoodie = {
  type: 'clothing_hoodie',
  name: '卫衣',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.23, height: 0.65 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#a1887f' },
    { id: 'collar', label: '帽兜衬里', defaultColor: '#d7ccc8' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_hoodie, node, size, { sleeveType: 'long', hasHood: true, hasCollar: false });
  }
};

export const clothing_vest = {
  type: 'clothing_vest',
  name: '无袖背心',
  unit: 'm',
  defaultSize: { width: 0.45, depth: 0.18, height: 0.55 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#e0e0e0' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_vest, node, size, { sleeveType: 'none', hasCollar: false });
  }
};

export const clothing_polo_shirt = {
  type: 'clothing_polo_shirt',
  name: 'Polo衫',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.2, height: 0.6 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#1a237e' },
    { id: 'collar', label: '翻领细节', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_polo_shirt, node, size, { sleeveType: 'short', hasCollar: true });
  }
};

export const clothing_cardigan = {
  type: 'clothing_cardigan',
  name: '开衫',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.2, height: 0.65 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#d1c4e9' },
    { id: 'collar', label: '门襟细节', defaultColor: '#b39ddb' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_cardigan, node, size, { sleeveType: 'long', hasCollar: true });
  }
};

export const clothing_tank_top = {
  type: 'clothing_tank_top',
  name: '吊带背心',
  unit: 'm',
  defaultSize: { width: 0.45, depth: 0.18, height: 0.5 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#ff8a80' },
    { id: 'collar', label: '细吊带色', defaultColor: '#ff5252' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_tank_top, node, size, { sleeveType: 'strap', hasCollar: false });
  }
};

// ==================== 2. 裤子 (5条) ====================

export const clothing_jeans = {
  type: 'clothing_jeans',
  name: '牛仔裤',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.15, height: 0.8 },
  components: [
    { id: 'fabric', label: '牛仔布面料', defaultColor: '#1565c0' },
    { id: 'detail', label: '皮牌腰头', defaultColor: '#8d6e63' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_jeans, node, size, { isSkirt: false, pantsLength: 'long' });
  }
};

export const clothing_trousers = {
  type: 'clothing_trousers',
  name: '西裤',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.15, height: 0.8 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#212121' },
    { id: 'detail', label: '腰头饰边', defaultColor: '#424242' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_trousers, node, size, { isSkirt: false, pantsLength: 'long' });
  }
};

export const clothing_sweatpants = {
  type: 'clothing_sweatpants',
  name: '运动裤',
  unit: 'm',
  defaultSize: { width: 0.4, depth: 0.18, height: 0.8 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#757575' },
    { id: 'detail', label: '抽绳细节', defaultColor: '#eeeeee' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_sweatpants, node, size, { isSkirt: false, pantsLength: 'long' });
  }
};

export const clothing_shorts = {
  type: 'clothing_shorts',
  name: '短裤',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.15, height: 0.45 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#81c784' },
    { id: 'detail', label: '腰部纽扣', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_shorts, node, size, { isSkirt: false, pantsLength: 'short' });
  }
};

export const clothing_cargo_pants = {
  type: 'clothing_cargo_pants',
  name: '工装裤',
  unit: 'm',
  defaultSize: { width: 0.4, depth: 0.18, height: 0.8 },
  components: [
    { id: 'fabric', label: '面料主色', defaultColor: '#5d4037' },
    { id: 'detail', label: '大侧袋色', defaultColor: '#4e342e' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_cargo_pants, node, size, { isSkirt: false, pantsLength: 'long', hasCargoPockets: true });
  }
};

// ==================== 3. 短裙 (5条) ====================

export const clothing_pleated_skirt = {
  type: 'clothing_pleated_skirt',
  name: '百褶裙',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.3, height: 0.4 },
  components: [
    { id: 'fabric', label: '褶皱面料', defaultColor: '#e91e63' },
    { id: 'detail', label: '裙勾配饰', defaultColor: '#c2185b' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_pleated_skirt, node, size, { isSkirt: true, skirtType: 'pleated' });
  }
};

export const clothing_denim_skirt = {
  type: 'clothing_denim_skirt',
  name: '牛仔短裙',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.25, height: 0.4 },
  components: [
    { id: 'fabric', label: '牛仔面料', defaultColor: '#1e88e5' },
    { id: 'detail', label: '前置铜扣', defaultColor: '#ffb300' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_denim_skirt, node, size, { isSkirt: true, skirtType: 'straight' });
  }
};

export const clothing_leather_skirt = {
  type: 'clothing_leather_skirt',
  name: '皮裙',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.25, height: 0.4 },
  components: [
    { id: 'fabric', label: '皮革面料', defaultColor: '#111111' },
    { id: 'detail', label: '金属拉链', defaultColor: '#eeeeee' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_leather_skirt, node, size, { isSkirt: true, skirtType: 'straight' });
  }
};

export const clothing_a_line_skirt = {
  type: 'clothing_a_line_skirt',
  name: 'A字裙',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.3, height: 0.45 },
  components: [
    { id: 'fabric', label: '裙身面料', defaultColor: '#795548' },
    { id: 'detail', label: '腰带配饰', defaultColor: '#3e2723' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_a_line_skirt, node, size, { isSkirt: true, skirtType: 'a_line' });
  }
};

export const clothing_pencil_skirt = {
  type: 'clothing_pencil_skirt',
  name: '一步裙',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.23, height: 0.45 },
  components: [
    { id: 'fabric', label: '裙身面料', defaultColor: '#37474f' },
    { id: 'detail', label: '装饰口袋', defaultColor: '#263238' }
  ],
  build(registry, item, node, size) {
    buildPantsOrSkirt(registry, item, clothing_pencil_skirt, node, size, { isSkirt: true, skirtType: 'straight' });
  }
};

// ==================== 4. 连衣裙/长裙 (10件) ====================

export const clothing_dress = {
  type: 'clothing_dress',
  name: '连衣裙',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.25, height: 1 },
  components: [
    { id: 'fabric', label: '裙面布料', defaultColor: '#f48fb1' },
    { id: 'collar', label: '领口束腰', defaultColor: '#f50057' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_dress, node, size, { sleeveType: 'short', skirtType: 'flare' });
  }
};

export const clothing_evening_gown = {
  type: 'clothing_evening_gown',
  name: '晚礼服',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.3, height: 1.15 },
  components: [
    { id: 'fabric', label: '丝绒礼服面料', defaultColor: '#311b92' },
    { id: 'collar', label: '肩带镶边', defaultColor: '#ea80fc' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_evening_gown, node, size, { sleeveType: 'none', skirtType: 'flare' });
  }
};

export const clothing_summer_dress = {
  type: 'clothing_summer_dress',
  name: '碎花裙',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.23, height: 0.9 },
  components: [
    { id: 'fabric', label: '夏日碎花布', defaultColor: '#fff59d' },
    { id: 'collar', label: '细吊带边', defaultColor: '#ff8f00' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_summer_dress, node, size, { sleeveType: 'strap', skirtType: 'flare' });
  }
};

export const clothing_slip_dress = {
  type: 'clothing_slip_dress',
  name: '丝绸裙',
  unit: 'm',
  defaultSize: { width: 0.45, depth: 0.2, height: 0.95 },
  components: [
    { id: 'fabric', label: '真丝缎面', defaultColor: '#b2dfdb' },
    { id: 'collar', label: '蕾丝领边', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_slip_dress, node, size, { sleeveType: 'strap', skirtType: 'straight' });
  }
};

export const clothing_cheongsam = {
  type: 'clothing_cheongsam',
  name: '旗袍',
  unit: 'm',
  defaultSize: { width: 0.45, depth: 0.18, height: 1.05 },
  components: [
    { id: 'fabric', label: '织锦缎面', defaultColor: '#b71c1c' },
    { id: 'collar', label: '盘扣立领', defaultColor: '#ffd700' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_cheongsam, node, size, { sleeveType: 'short', skirtType: 'straight', hasCollar: true });
  }
};

export const clothing_lolita_dress = {
  type: 'clothing_lolita_dress',
  name: '蓬蓬裙',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.35, height: 0.95 },
  components: [
    { id: 'fabric', label: '花边蓬蓬裙面', defaultColor: '#f8bbd0' },
    { id: 'collar', label: '荷叶蕾丝边', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_lolita_dress, node, size, { sleeveType: 'short', skirtType: 'flare', isLolita: true });
  }
};

export const clothing_lace_dress = {
  type: 'clothing_lace_dress',
  name: '蕾丝裙',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.25, height: 1 },
  components: [
    { id: 'fabric', label: '蕾丝外层', defaultColor: '#ffffff' },
    { id: 'collar', label: '内衬配饰', defaultColor: '#fce4ec' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_lace_dress, node, size, { sleeveType: 'short', skirtType: 'flare' });
  }
};

export const clothing_floral_dress = {
  type: 'clothing_floral_dress',
  name: '花卉长裙',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.25, height: 1.05 },
  components: [
    { id: 'fabric', label: '印花布料', defaultColor: '#c5e1a5' },
    { id: 'collar', label: '腰带蝴蝶结', defaultColor: '#7cb342' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_floral_dress, node, size, { sleeveType: 'long', skirtType: 'flare' });
  }
};

export const clothing_maxi_dress = {
  type: 'clothing_maxi_dress',
  name: '沙滩长裙',
  unit: 'm',
  defaultSize: { width: 0.55, depth: 0.3, height: 1.1 },
  components: [
    { id: 'fabric', label: '雪纺面料', defaultColor: '#ffb74d' },
    { id: 'collar', label: '领口流苏', defaultColor: '#f57c00' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_maxi_dress, node, size, { sleeveType: 'none', skirtType: 'flare' });
  }
};

export const clothing_knit_dress = {
  type: 'clothing_knit_dress',
  name: '紧身裙',
  unit: 'm',
  defaultSize: { width: 0.45, depth: 0.2, height: 0.95 },
  components: [
    { id: 'fabric', label: '针织布料', defaultColor: '#4e342e' },
    { id: 'collar', label: '罗纹袖口', defaultColor: '#3e2723' }
  ],
  build(registry, item, node, size) {
    buildCloth(registry, item, clothing_knit_dress, node, size, { sleeveType: 'long', skirtType: 'straight', hasCollar: true });
  }
};

// ==================== 5. 帽子 (10个) ====================

export const clothing_baseball_cap = {
  type: 'clothing_baseball_cap',
  name: '棒球帽',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.3, height: 0.15 },
  components: [
    { id: 'fabric', label: '帽顶面料', defaultColor: '#e53935' },
    { id: 'brim', label: '遮阳前檐', defaultColor: '#1e88e5' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_baseball_cap, node, size, { brimType: 'front', crownType: 'sphere' });
  }
};

export const clothing_beanie = {
  type: 'clothing_beanie',
  name: '毛线帽',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.25, height: 0.18 },
  components: [
    { id: 'fabric', label: '针织毛线', defaultColor: '#00bcd4' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_beanie, node, size, { brimType: 'none', crownType: 'sphere' });
  }
};

export const clothing_fedora = {
  type: 'clothing_fedora',
  name: '礼帽',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.35, height: 0.15 },
  components: [
    { id: 'fabric', label: '毛呢帽身', defaultColor: '#3e2723' },
    { id: 'brim', label: '平置帽檐', defaultColor: '#3e2723' },
    { id: 'detail', label: '真丝带扣', defaultColor: '#212121' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_fedora, node, size, { brimType: 'round', crownType: 'cylinder', hasBand: true });
  }
};

export const clothing_straw_hat = {
  type: 'clothing_straw_hat',
  name: '草帽',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.35, height: 0.13 },
  components: [
    { id: 'fabric', label: '编织麦秆', defaultColor: '#ffe0b2' },
    { id: 'brim', label: '大圆草檐', defaultColor: '#ffe0b2' },
    { id: 'detail', label: '环绕系带', defaultColor: '#e91e63' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_straw_hat, node, size, { brimType: 'round', crownType: 'cylinder', hasBand: true });
  }
};

export const clothing_bucket_hat = {
  type: 'clothing_bucket_hat',
  name: '渔夫帽',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.3, height: 0.15 },
  components: [
    { id: 'fabric', label: '纯棉帽顶', defaultColor: '#9e9d24' },
    { id: 'brim', label: '微斜帽檐', defaultColor: '#9e9d24' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_bucket_hat, node, size, { brimType: 'downward', crownType: 'flat' });
  }
};

export const clothing_beret = {
  type: 'clothing_beret',
  name: '贝雷帽',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.3, height: 0.1 },
  components: [
    { id: 'fabric', label: '毛呢绒面', defaultColor: '#880e4f' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_beret, node, size, { brimType: 'none', crownType: 'flat' });
  }
};

export const clothing_sun_hat = {
  type: 'clothing_sun_hat',
  name: '防晒帽',
  unit: 'm',
  defaultSize: { width: 0.4, depth: 0.4, height: 0.13 },
  components: [
    { id: 'fabric', label: '防晒帽顶', defaultColor: '#fff8e1' },
    { id: 'brim', label: '超大帽檐', defaultColor: '#fff8e1' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_sun_hat, node, size, { brimType: 'round', crownType: 'flat' });
  }
};

export const clothing_cowboy_hat = {
  type: 'clothing_cowboy_hat',
  name: '牛仔帽',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.35, height: 0.18 },
  components: [
    { id: 'fabric', label: '磨砂绒皮', defaultColor: '#a1887f' },
    { id: 'brim', label: '卷边帽檐', defaultColor: '#a1887f' },
    { id: 'detail', label: '编织皮带', defaultColor: '#4e342e' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_cowboy_hat, node, size, { brimType: 'cowboy', crownType: 'cylinder', hasBand: true });
  }
};

export const clothing_top_hat = {
  type: 'clothing_top_hat',
  name: '高帽',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.3, height: 0.23 },
  components: [
    { id: 'fabric', label: '丝绸高帽顶', defaultColor: '#212121' },
    { id: 'brim', label: '弧形帽檐', defaultColor: '#212121' },
    { id: 'detail', label: '红色饰带', defaultColor: '#b71c1c' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_top_hat, node, size, { brimType: 'round', crownType: 'cylinder', hasBand: true });
  }
};

export const clothing_flat_cap = {
  type: 'clothing_flat_cap',
  name: '鸭舌帽',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.3, height: 0.13 },
  components: [
    { id: 'fabric', label: '格子呢帽身', defaultColor: '#455a64' },
    { id: 'brim', label: '短小帽舌', defaultColor: '#37474f' }
  ],
  build(registry, item, node, size) {
    buildHat(registry, item, clothing_flat_cap, node, size, { brimType: 'front', crownType: 'flat' });
  }
};

// ==================== 6. 鞋子 (10双) ====================

export const clothing_sneakers = {
  type: 'clothing_sneakers',
  name: '运动鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.1 },
  components: [
    { id: 'fabric', label: '网面鞋面', defaultColor: '#ffffff' },
    { id: 'sole', label: '橡胶防滑底', defaultColor: '#f5f5f5' },
    { id: 'detail', label: '彩色鞋带', defaultColor: '#2196f3' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_sneakers, node, size, { heelType: 'flat', shaftType: 'low', hasLaces: true });
  }
};

export const clothing_leather_shoes = {
  type: 'clothing_leather_shoes',
  name: '皮鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.1 },
  components: [
    { id: 'fabric', label: '牛皮鞋面', defaultColor: '#4e342e' },
    { id: 'sole', label: '硬木叠底', defaultColor: '#2b1b17' },
    { id: 'detail', label: '打蜡鞋带', defaultColor: '#1a100c' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_leather_shoes, node, size, { heelType: 'mid', shaftType: 'low', hasLaces: true });
  }
};

export const clothing_boots = {
  type: 'clothing_boots',
  name: '马丁靴',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.35, height: 0.2 },
  components: [
    { id: 'fabric', label: '硬质皮革', defaultColor: '#212121' },
    { id: 'sole', label: '生胶厚底', defaultColor: '#3e2723' },
    { id: 'detail', label: '长金属鞋孔', defaultColor: '#eeeeee' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_boots, node, size, { heelType: 'mid', shaftType: 'mid', hasLaces: true });
  }
};

export const clothing_high_heels = {
  type: 'clothing_high_heels',
  name: '高跟鞋',
  unit: 'm',
  defaultSize: { width: 0.23, depth: 0.3, height: 0.15 },
  components: [
    { id: 'fabric', label: '亮漆皮鞋面', defaultColor: '#d81b60' },
    { id: 'sole', label: '防滑高跟', defaultColor: '#111111' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_high_heels, node, size, { heelType: 'heel', shaftType: 'low', isOpen: true });
  }
};

export const clothing_sandals = {
  type: 'clothing_sandals',
  name: '凉鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.08 },
  components: [
    { id: 'fabric', label: '系带布条', defaultColor: '#ffb300' },
    { id: 'sole', label: '软木凉鞋底', defaultColor: '#d7ccc8' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_sandals, node, size, { heelType: 'flat', shaftType: 'low', isOpen: true });
  }
};

export const clothing_slippers = {
  type: 'clothing_slippers',
  name: '拖鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.08 },
  components: [
    { id: 'fabric', label: '棉绒鞋面', defaultColor: '#e8f5e9' },
    { id: 'sole', label: 'EVA鞋底', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_slippers, node, size, { heelType: 'flat', shaftType: 'low', isOpen: true });
  }
};

export const clothing_running_shoes = {
  type: 'clothing_running_shoes',
  name: '跑鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.1 },
  components: [
    { id: 'fabric', label: '网织透气面', defaultColor: '#00e676' },
    { id: 'sole', label: '缓震中底', defaultColor: '#ffffff' },
    { id: 'detail', label: '炫彩反光条', defaultColor: '#ffeb3b' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_running_shoes, node, size, { heelType: 'flat', shaftType: 'low', hasLaces: true });
  }
};

export const clothing_loafers = {
  type: 'clothing_loafers',
  name: '乐福鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.09 },
  components: [
    { id: 'fabric', label: '反绒麂皮', defaultColor: '#37474f' },
    { id: 'sole', label: '牛筋鞋底', defaultColor: '#8d6e63' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_loafers, node, size, { heelType: 'flat', shaftType: 'low', hasLaces: false });
  }
};

export const clothing_canvas_shoes = {
  type: 'clothing_canvas_shoes',
  name: '帆布鞋',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.3, height: 0.11 },
  components: [
    { id: 'fabric', label: '帆布面料', defaultColor: '#e53935' },
    { id: 'sole', label: '硫化橡胶底', defaultColor: '#ffffff' },
    { id: 'detail', label: '经典白鞋带', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_canvas_shoes, node, size, { heelType: 'flat', shaftType: 'low', hasLaces: true });
  }
};

export const clothing_rain_boots = {
  type: 'clothing_rain_boots',
  name: '雨靴',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.3, height: 0.25 },
  components: [
    { id: 'fabric', label: '防水橡胶身', defaultColor: '#ffeb3b' },
    { id: 'sole', label: '防滑厚胶底', defaultColor: '#f57f17' }
  ],
  build(registry, item, node, size) {
    buildShoes(registry, item, clothing_rain_boots, node, size, { heelType: 'flat', shaftType: 'high', hasLaces: false });
  }
};


// ==================== 8. 晾衣与衣架设施 (3件) ====================

/**
 * 衣架 (Clothes Hanger)
 * 挂钩内顶位于高度约 0.88 处，吸附晾衣杆时挂钩自然搭在横杆上。
 */
export const clothesHangerFurniture = {
  type: 'clothes_hanger',
  name: '衣架',
  unit: 'm',
  isClothesHanger: true,
  hookContactRatio: 0.88,
  garmentAttachRatio: 0.44,
  defaultSize: { width: 0.42, depth: 0.03, height: 0.22 },
  components: [
    { id: 'body', label: '衣架架身', defaultColor: '#d7b48a' },
    { id: 'hook', label: '金属挂钩', defaultColor: '#cfd8dc' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const d = Math.max(0.012, Math.min(size.depth, 0.022));
    const barThickness = Math.max(0.01, Math.min(h * 0.06, 0.016));
    const bottomY = h * 0.14;
    const apexY = h * 0.56;
    const shoulderSpanX = w * 0.47;

    // 1. 底部水平裤杆
    boxComponent(registry, item, clothesHangerFurniture, 'body', {
      width: shoulderSpanX * 1.94,
      height: barThickness * 0.85,
      depth: d * 0.72
    }, {
      position: { x: 0, y: bottomY, z: 0 }
    }, { parent: node });

    // 2. 左右倾斜肩杆，拼合成稳固的三角形衣架主体
    const dx = shoulderSpanX;
    const dy = apexY - bottomY;
    const armLen = Math.hypot(dx, dy);
    const armAngle = Math.atan2(dy, dx);

    [-1, 1].forEach((side) => {
      boxComponent(registry, item, clothesHangerFurniture, 'body', {
        width: armLen,
        height: barThickness,
        depth: d
      }, {
        position: { x: side * (dx / 2), y: (bottomY + apexY) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: -side * armAngle }
      }, { parent: node });
    });

    // 中心肩部连接块
    boxComponent(registry, item, clothesHangerFurniture, 'body', {
      width: barThickness * 2.2,
      height: barThickness * 1.4,
      depth: d
    }, {
      position: { x: 0, y: apexY - barThickness * 0.15, z: 0 }
    }, { parent: node });

    // 3. 顶部金属弯钩（在 XY 平面内弯曲，旋转 90° 挂到沿 X 轴的横杆时正好垂直扣住横杆）
    const wireD = Math.max(0.005, Math.min(d * 0.45, 0.008));
    const neckBottomY = apexY + barThickness * 0.4;
    const neckTopY = h * 0.74;
    const neckH = Math.max(0.01, neckTopY - neckBottomY);

    // 挂钩直颈
    cylinderComponent(registry, item, clothesHangerFurniture, 'hook', {
      diameterTop: wireD,
      diameterBottom: wireD,
      height: neckH,
      tessellation: 10
    }, {
      position: { x: 0, y: neckBottomY + neckH / 2, z: 0 }
    }, { parent: node });

    // 挂钩弧形弯臂（分 4 段平滑弯折形成问号状挂钩，内顶位于 ~0.88 * h）
    const hookR = Math.max(0.018, h * 0.11);
    const hookCenterY = h * 0.87;
    const arcAngles = [
      Math.PI * 1.15,
      Math.PI * 0.72,
      Math.PI * 0.28,
      -Math.PI * 0.15
    ];
    for (let i = 0; i < arcAngles.length - 1; i++) {
      const a0 = arcAngles[i];
      const a1 = arcAngles[i + 1];
      const x0 = Math.cos(a0) * hookR + hookR * 0.18;
      const y0 = hookCenterY + Math.sin(a0) * hookR;
      const x1 = Math.cos(a1) * hookR + hookR * 0.18;
      const y1 = hookCenterY + Math.sin(a1) * hookR;
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const segAngle = Math.atan2(y1 - y0, x1 - x0);
      cylinderComponent(registry, item, clothesHangerFurniture, 'hook', {
        diameterTop: wireD,
        diameterBottom: wireD,
        height: segLen + wireD * 0.4,
        tessellation: 10
      }, {
        position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: segAngle - Math.PI / 2 }
      }, { parent: node });
    }
  }
};

/**
 * 晾衣杆 (Drying Rod)
 * 支持自动吸附衣服与衣架，吸附衣服时会自动生成衣架。
 */
export const dryingRodFurniture = {
  type: 'drying_rod',
  name: '晾衣杆',
  unit: 'm',
  defaultSize: { width: 1.2, depth: 0.45, height: 1.6 },
  getHangingRods(size) {
    const rodY = size.height * 0.93;
    const halfLength = Math.max(0.1, size.width / 2 - 0.08);
    return [{ y: rodY, z: 0, halfLength, radius: 0.014 }];
  },
  components: [
    { id: 'frame', label: '金属杆架', defaultColor: '#cfd8dc' },
    { id: 'accent', label: '脚垫与堵头', defaultColor: '#37474f' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const poleX = w / 2 - Math.min(0.08, w * 0.07);
    const tubeD = 0.028;
    const baseY = 0.024;
    const rodY = h * 0.93;

    // 1. 左右底座横脚管与前后防滑脚垫
    [-1, 1].forEach((side) => {
      const x = side * poleX;
      // 前后底脚横管
      cylinderComponent(registry, item, dryingRodFurniture, 'frame', {
        diameterTop: tubeD,
        diameterBottom: tubeD,
        height: d * 0.92,
        tessellation: 14
      }, {
        position: { x, y: baseY, z: 0 },
        rotation: { x: Math.PI / 2, y: 0, z: 0 }
      }, { parent: node });

      // 前后防滑脚垫
      [-1, 1].forEach((zSide) => {
        cylinderComponent(registry, item, dryingRodFurniture, 'accent', {
          diameterTop: tubeD * 1.28,
          diameterBottom: tubeD * 1.38,
          height: baseY * 1.2,
          tessellation: 14
        }, {
          position: { x, y: baseY * 0.6, z: zSide * (d * 0.44) }
        }, { parent: node });
      });

      // 垂直立柱（下粗外管 + 上细伸缩内管 + 锁紧套环）
      const lowerH = (rodY - baseY) * 0.56;
      const upperH = (rodY - baseY) * 0.44;
      cylinderComponent(registry, item, dryingRodFurniture, 'frame', {
        diameterTop: tubeD * 1.05,
        diameterBottom: tubeD * 1.05,
        height: lowerH,
        tessellation: 14
      }, {
        position: { x, y: baseY + lowerH / 2, z: 0 }
      }, { parent: node });

      cylinderComponent(registry, item, dryingRodFurniture, 'accent', {
        diameterTop: tubeD * 1.35,
        diameterBottom: tubeD * 1.35,
        height: 0.04,
        tessellation: 14
      }, {
        position: { x, y: baseY + lowerH, z: 0 }
      }, { parent: node });

      cylinderComponent(registry, item, dryingRodFurniture, 'frame', {
        diameterTop: tubeD * 0.86,
        diameterBottom: tubeD * 0.86,
        height: upperH,
        tessellation: 14
      }, {
        position: { x, y: baseY + lowerH + upperH / 2, z: 0 }
      }, { parent: node });

      // 顶部三通连接件
      sphereComponent(registry, item, dryingRodFurniture, 'accent', {
        diameter: tubeD * 1.45,
        segments: 12
      }, {
        position: { x, y: rodY, z: 0 }
      }, { parent: node });
    });

    // 2. 底部双横撑加固杆（可用于稳固底座或搁置鞋盒）
    const braceSpan = poleX * 2;
    const braceY = baseY + 0.08;
    [-d * 0.22, d * 0.22].forEach((zOff) => {
      cylinderComponent(registry, item, dryingRodFurniture, 'frame', {
        diameterTop: 0.018,
        diameterBottom: 0.018,
        height: braceSpan,
        tessellation: 12
      }, {
        position: { x: 0, y: braceY, z: zOff },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });

    // 3. 顶部水平主挂衣横杆 + 两端防滑圆珠堵头
    cylinderComponent(registry, item, dryingRodFurniture, 'frame', {
      diameterTop: tubeD,
      diameterBottom: tubeD,
      height: w,
      tessellation: 16
    }, {
      position: { x: 0, y: rodY, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    [-1, 1].forEach((side) => {
      sphereComponent(registry, item, dryingRodFurniture, 'accent', {
        diameter: tubeD * 1.42,
        segments: 12
      }, {
        position: { x: side * (w / 2), y: rodY, z: 0 }
      }, { parent: node });
    });
  }
};

/**
 * X形晾衣架 (X-Shaped Drying Rack)
 * 折叠 X 交叉金属管架，顶部双平行挂衣横杆，同样支持吸附衣服与衣架。
 */
export const xDryingRackFurniture = {
  type: 'x_drying_rack',
  name: 'X形晾衣架',
  unit: 'm',
  defaultSize: { width: 1.35, depth: 0.58, height: 1.35 },
  getHangingRods(size) {
    const rodY = size.height * 0.96;
    const topHalfD = size.depth * 0.44;
    const halfLength = Math.max(0.1, size.width / 2 - 0.12);
    return [
      { y: rodY, z: -topHalfD, halfLength, radius: 0.013 },
      { y: rodY, z: topHalfD, halfLength, radius: 0.013 }
    ];
  },
  components: [
    { id: 'frame', label: '不锈钢管架', defaultColor: '#dce2e8' },
    { id: 'accent', label: '铰链与脚套', defaultColor: '#455a64' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const sideX = w / 2 - Math.min(0.12, w * 0.1);
    const tubeD = 0.024;
    const footH = 0.025;
    const topY = h * 0.96;
    const bottomHalfD = d * 0.46;
    const topHalfD = d * 0.44;

    // 计算 X 交叉斜杆在 YZ 平面内的长度与倾角
    const legSpanY = topY - footH;
    const legSpanZ = bottomHalfD + topHalfD;
    const legLength = Math.hypot(legSpanY, legSpanZ);
    const legTiltX = Math.atan2(legSpanZ, legSpanY);
    const crossY = footH + legSpanY * (bottomHalfD / legSpanZ);

    // 1. 左右两侧 X 形交叉支撑架
    [-1, 1].forEach((side) => {
      const x = side * sideX;

      // 斜杆 A：前下 -> 后上
      cylinderComponent(registry, item, xDryingRackFurniture, 'frame', {
        diameterTop: tubeD,
        diameterBottom: tubeD,
        height: legLength,
        tessellation: 14
      }, {
        position: { x: x - side * 0.012, y: (footH + topY) / 2, z: (bottomHalfD - topHalfD) / 2 },
        rotation: { x: -legTiltX, y: 0, z: 0 }
      }, { parent: node });

      // 斜杆 B：后下 -> 前上
      cylinderComponent(registry, item, xDryingRackFurniture, 'frame', {
        diameterTop: tubeD,
        diameterBottom: tubeD,
        height: legLength,
        tessellation: 14
      }, {
        position: { x: x + side * 0.012, y: (footH + topY) / 2, z: (topHalfD - bottomHalfD) / 2 },
        rotation: { x: legTiltX, y: 0, z: 0 }
      }, { parent: node });

      // X 交叉中轴转轴铰链
      cylinderComponent(registry, item, xDryingRackFurniture, 'accent', {
        diameterTop: tubeD * 1.5,
        diameterBottom: tubeD * 1.5,
        height: 0.055,
        tessellation: 14
      }, {
        position: { x, y: crossY, z: 0 },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });

      // 底部防滑橡胶脚套
      [-bottomHalfD, bottomHalfD].forEach((zFoot) => {
        cylinderComponent(registry, item, xDryingRackFurniture, 'accent', {
          diameterTop: tubeD * 1.25,
          diameterBottom: tubeD * 1.4,
          height: footH * 1.4,
          tessellation: 12
        }, {
          position: { x, y: footH * 0.7, z: zFoot }
        }, { parent: node });
      });

      // 顶部两端支撑连接套
      [-topHalfD, topHalfD].forEach((zTop) => {
        sphereComponent(registry, item, xDryingRackFurniture, 'accent', {
          diameter: tubeD * 1.45,
          segments: 12
        }, {
          position: { x, y: topY, z: zTop }
        }, { parent: node });
      });
    });

    // 2. 顶部前后两根水平晾衣主杆 + 两端防滑帽
    [-topHalfD, topHalfD].forEach((zTop) => {
      cylinderComponent(registry, item, xDryingRackFurniture, 'frame', {
        diameterTop: tubeD * 1.05,
        diameterBottom: tubeD * 1.05,
        height: w,
        tessellation: 16
      }, {
        position: { x: 0, y: topY, z: zTop },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });

      [-1, 1].forEach((side) => {
        sphereComponent(registry, item, xDryingRackFurniture, 'accent', {
          diameter: tubeD * 1.38,
          segments: 12
        }, {
          position: { x: side * (w / 2), y: topY, z: zTop }
        }, { parent: node });
      });
    });

    // 3. 中部贯穿 X 轴心的横向加固撑杆（可晾晒毛巾/小件）
    cylinderComponent(registry, item, xDryingRackFurniture, 'frame', {
      diameterTop: tubeD * 0.82,
      diameterBottom: tubeD * 0.82,
      height: sideX * 2,
      tessellation: 14
    }, {
      position: { x: 0, y: crossY, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    // 4. 下部前后横向加固细杆（防止支架外撇）
    const lowerBraceY = footH + legSpanY * 0.24;
    const lowerBraceZ = bottomHalfD * 0.52;
    [-lowerBraceZ, lowerBraceZ].forEach((zOff) => {
      cylinderComponent(registry, item, xDryingRackFurniture, 'frame', {
        diameterTop: tubeD * 0.65,
        diameterBottom: tubeD * 0.65,
        height: sideX * 2,
        tessellation: 12
      }, {
        position: { x: 0, y: lowerBraceY, z: zOff },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });
  }
};

/**
 * 挂顶晾衣杆 (Ceiling Drying Rod)
 * 吸顶式双杆升降晾衣架，支持自动吸附衣服（自动生衣架）、衣架、裤架、袜夹与挂钩。
 */
export const ceilingDryingRodFurniture = {
  type: 'ceiling_drying_rod',
  name: '挂顶晾衣杆',
  unit: 'm',
  placeType: 'ceiling',
  defaultSize: { width: 1.5, depth: 0.48, height: 0.85 },
  getHangingRods(size) {
    const rodY = size.height * 0.08;
    const rodHalfZ = size.depth * 0.36;
    const halfLength = Math.max(0.12, size.width / 2 - 0.1);
    return [
      { y: rodY, z: -rodHalfZ, halfLength, radius: 0.014 },
      { y: rodY, z: rodHalfZ, halfLength, radius: 0.014 }
    ];
  },
  components: [
    { id: 'host', label: '吸顶机箱', defaultColor: '#f5f6f8' },
    { id: 'frame', label: '伸缩臂与晾杆', defaultColor: '#cfd8dc' },
    { id: 'accent', label: '端头与滑轮', defaultColor: '#455a64' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const hostH = Math.min(0.08, h * 0.12);
    const hostY = h - hostH / 2;
    const rodY = h * 0.08;
    const rodHalfZ = d * 0.36;
    const armX = w * 0.32;
    const tubeD = 0.026;

    // 1. 顶部吸顶机箱与底部微发光装饰条
    boxComponent(registry, item, ceilingDryingRodFurniture, 'host', {
      width: w * 0.72, height: hostH, depth: d * 0.56
    }, { position: { x: 0, y: hostY, z: 0 } }, { parent: node });

    boxComponent(registry, item, ceilingDryingRodFurniture, 'accent', {
      width: w * 0.68, height: 0.01, depth: d * 0.5
    }, { position: { x: 0, y: h - hostH - 0.005, z: 0 } }, { parent: node });

    // 2. 左右两组 X 折叠伸缩剪刀架 + 垂直钢丝吊绳
    const spanY = Math.max(0.2, h - hostH - rodY);
    const crossCount = 2;
    const segH = spanY / crossCount;
    const armSpanZ = rodHalfZ * 1.4;
    const segLen = Math.hypot(segH, armSpanZ);
    const segTilt = Math.atan2(armSpanZ, segH);

    [-1, 1].forEach((side) => {
      const x = side * armX;
      for (let i = 0; i < crossCount; i++) {
        const cy = rodY + segH * (i + 0.5);
        boxComponent(registry, item, ceilingDryingRodFurniture, 'frame', {
          width: 0.012, height: segLen, depth: 0.016
        }, { position: { x: x - 0.008, y: cy, z: 0 }, rotation: { x: segTilt, y: 0, z: 0 } }, { parent: node });

        boxComponent(registry, item, ceilingDryingRodFurniture, 'frame', {
          width: 0.012, height: segLen, depth: 0.016
        }, { position: { x: x + 0.008, y: cy, z: 0 }, rotation: { x: -segTilt, y: 0, z: 0 } }, { parent: node });
      }

      // 横向连接桥（连接前后两根主杆）
      boxComponent(registry, item, ceilingDryingRodFurniture, 'accent', {
        width: 0.028, height: 0.022, depth: rodHalfZ * 2 + 0.04
      }, { position: { x, y: rodY + 0.012, z: 0 } }, { parent: node });
    });

    // 3. 前后两根水平主晾衣杆 + 防滑端头
    [-rodHalfZ, rodHalfZ].forEach((zOff) => {
      cylinderComponent(registry, item, ceilingDryingRodFurniture, 'frame', {
        diameterTop: tubeD, diameterBottom: tubeD, height: w, tessellation: 16
      }, {
        position: { x: 0, y: rodY, z: zOff },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });

      [-1, 1].forEach((side) => {
        sphereComponent(registry, item, ceilingDryingRodFurniture, 'accent', {
          diameter: tubeD * 1.38, segments: 12
        }, { position: { x: side * (w / 2), y: rodY, z: zOff } }, { parent: node });
      });
    });
  }
};

/**
 * 单棍晾衣杆 (Single-Bar Tension Drying Rod)
 * 简约免打孔撑杆/单根横杆，可灵活调节高程并支持自动吸附衣物与衣架。
 */
export const singleBarDryingRodFurniture = {
  type: 'single_bar_drying_rod',
  name: '单棍晾衣杆',
  unit: 'm',
  defaultElevation: 1.65,
  defaultSize: { width: 1.4, depth: 0.06, height: 0.06 },
  getHangingRods(size) {
    return [{
      y: size.height / 2,
      z: 0,
      halfLength: Math.max(0.1, size.width / 2 - 0.05),
      radius: Math.max(0.012, size.height * 0.25)
    }];
  },
  components: [
    { id: 'rod', label: '金属晾衣杆', defaultColor: '#dce2e8' },
    { id: 'cap', label: '防滑端头与锁环', defaultColor: '#37474f' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const cy = h / 2;
    const tubeD = Math.min(0.032, h * 0.56);
    const padD = Math.min(0.06, h * 0.96);

    // 1. 伸缩双段横杆（左粗外管 + 右细内管 + 锁紧环）
    const leftLen = w * 0.54;
    const rightLen = w * 0.42;
    cylinderComponent(registry, item, singleBarDryingRodFurniture, 'rod', {
      diameterTop: tubeD, diameterBottom: tubeD, height: leftLen, tessellation: 18
    }, {
      position: { x: -w / 2 + 0.02 + leftLen / 2, y: cy, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    cylinderComponent(registry, item, singleBarDryingRodFurniture, 'rod', {
      diameterTop: tubeD * 0.86, diameterBottom: tubeD * 0.86, height: rightLen, tessellation: 18
    }, {
      position: { x: w / 2 - 0.02 - rightLen / 2, y: cy, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    cylinderComponent(registry, item, singleBarDryingRodFurniture, 'cap', {
      diameterTop: tubeD * 1.24, diameterBottom: tubeD * 1.24, height: 0.035, tessellation: 16
    }, {
      position: { x: -w / 2 + 0.02 + leftLen, y: cy, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    // 2. 两端大型防滑橡胶顶墙吸盘端头
    [-1, 1].forEach((side) => {
      cylinderComponent(registry, item, singleBarDryingRodFurniture, 'cap', {
        diameterTop: padD, diameterBottom: padD * 0.92, height: 0.024, tessellation: 20
      }, {
        position: { x: side * (w / 2 - 0.012), y: cy, z: 0 },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });
  }
};

/**
 * 晾衣绳 (Clothesline)
 * 带两端固定墙扣与自然微垂弧线的防风晾衣绳，支持自动吸附衣物与衣架。
 */
export const clotheslineFurniture = {
  type: 'clothesline',
  name: '晾衣绳',
  unit: 'm',
  defaultElevation: 1.65,
  defaultSize: { width: 1.8, depth: 0.06, height: 0.14 },
  getHangingRods(size) {
    return [{
      y: size.height * 0.45,
      z: 0,
      halfLength: Math.max(0.12, size.width / 2 - 0.08),
      radius: 0.006
    }];
  },
  components: [
    { id: 'rope', label: '尼龙晾衣绳', defaultColor: '#4fc3f7' },
    { id: 'anchor', label: '两端固定扣', defaultColor: '#455a64' },
    { id: 'bead', label: '防风分隔珠', defaultColor: '#ffffff' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const anchorY = h * 0.78;
    const sag = Math.min(0.065, h * 0.46);
    const segments = 12;

    // 1. 两端固定座与挂环
    [-1, 1].forEach((side) => {
      const ax = side * (w / 2 - 0.015);
      boxComponent(registry, item, clotheslineFurniture, 'anchor', {
        width: 0.03, height: 0.055, depth: 0.045
      }, { position: { x: ax, y: anchorY, z: 0 } }, { parent: node });

      cylinderComponent(registry, item, clotheslineFurniture, 'anchor', {
        diameterTop: 0.018, diameterBottom: 0.018, height: 0.025, tessellation: 12
      }, {
        position: { x: ax - side * 0.02, y: anchorY, z: 0 },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });

    // 2. 分段微垂抛物线晾衣绳与防风定位分隔珠
    const span = w - 0.06;
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const x0 = -span / 2 + t0 * span;
      const x1 = -span / 2 + t1 * span;
      const y0 = anchorY - 4 * sag * t0 * (1 - t0);
      const y1 = anchorY - 4 * sag * t1 * (1 - t1);
      const len = Math.hypot(x1 - x0, y1 - y0);
      const ang = Math.atan2(y1 - y0, x1 - x0);

      cylinderComponent(registry, item, clotheslineFurniture, 'rope', {
        diameterTop: 0.008, diameterBottom: 0.008, height: len + 0.004, tessellation: 10
      }, {
        position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: ang - Math.PI / 2 }
      }, { parent: node });

      if (i > 0 && i % 2 === 0) {
        sphereComponent(registry, item, clotheslineFurniture, 'bead', {
          diameter: 0.016, segments: 10
        }, { position: { x: x0, y: y0, z: 0 } }, { parent: node });
      }
    }
  }
};

/**
 * S形金属挂钩 (S-Shaped Clothing Hook)
 * 可自动吸附挂在晾衣杆、挂顶晾衣杆、晾衣绳上。
 */
export const clothingHookFurniture = {
  type: 'clothing_hook',
  name: '挂钩',
  unit: 'm',
  isClothesHanger: true,
  hookContactRatio: 0.82,
  garmentAttachRatio: 0.24,
  defaultSize: { width: 0.06, depth: 0.02, height: 0.14 },
  components: [
    { id: 'metal', label: '不锈钢钩身', defaultColor: '#cfd8dc' },
    { id: 'tip', label: '防滑圆珠端头', defaultColor: '#37474f' }
  ],
  build(registry, item, node, size) {
    const h = size.height;
    const wireD = Math.max(0.006, Math.min(size.depth * 0.45, 0.009));
    const hookR = Math.min(size.width * 0.36, h * 0.2);

    // 1. 中段直腰
    cylinderComponent(registry, item, clothingHookFurniture, 'metal', {
      diameterTop: wireD, diameterBottom: wireD, height: h * 0.36, tessellation: 12
    }, { position: { x: 0, y: h * 0.5, z: 0 } }, { parent: node });

    // 2. 上弯钩弧（向右开口，内顶位于 ~0.82*h）
    const topCenterY = h * 0.72;
    const topAngles = [Math.PI, Math.PI * 0.65, Math.PI * 0.25, -Math.PI * 0.15];
    for (let i = 0; i < topAngles.length - 1; i++) {
      const a0 = topAngles[i], a1 = topAngles[i + 1];
      const x0 = hookR + Math.cos(a0) * hookR, y0 = topCenterY + Math.sin(a0) * hookR;
      const x1 = hookR + Math.cos(a1) * hookR, y1 = topCenterY + Math.sin(a1) * hookR;
      cylinderComponent(registry, item, clothingHookFurniture, 'metal', {
        diameterTop: wireD, diameterBottom: wireD, height: Math.hypot(x1 - x0, y1 - y0) + wireD * 0.3, tessellation: 10
      }, {
        position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2 }
      }, { parent: node });
    }
    sphereComponent(registry, item, clothingHookFurniture, 'tip', {
      diameter: wireD * 1.8, segments: 10
    }, { position: { x: hookR + Math.cos(-Math.PI * 0.15) * hookR, y: topCenterY + Math.sin(-Math.PI * 0.15) * hookR, z: 0 } }, { parent: node });

    // 3. 下弯承重钩弧（向左开口，组成经典 S 形）
    const botCenterY = h * 0.28;
    const botAngles = [0, -Math.PI * 0.35, -Math.PI * 0.75, -Math.PI * 1.15];
    for (let i = 0; i < botAngles.length - 1; i++) {
      const a0 = botAngles[i], a1 = botAngles[i + 1];
      const x0 = -hookR + Math.cos(a0) * hookR, y0 = botCenterY + Math.sin(a0) * hookR;
      const x1 = -hookR + Math.cos(a1) * hookR, y1 = botCenterY + Math.sin(a1) * hookR;
      cylinderComponent(registry, item, clothingHookFurniture, 'metal', {
        diameterTop: wireD, diameterBottom: wireD, height: Math.hypot(x1 - x0, y1 - y0) + wireD * 0.3, tessellation: 10
      }, {
        position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2 }
      }, { parent: node });
    }
    sphereComponent(registry, item, clothingHookFurniture, 'tip', {
      diameter: wireD * 1.8, segments: 10
    }, { position: { x: -hookR + Math.cos(-Math.PI * 1.15) * hookR, y: botCenterY + Math.sin(-Math.PI * 1.15) * hookR, z: 0 } }, { parent: node });
  }
};

/**
 * 裤架 (Pants & Skirt Clip Hanger)
 * 带顶部金属弯钩、水平横梁与左右双滑夹，支持自动吸附挂在晾衣杆上。
 */
export const pantsHangerFurniture = {
  type: 'pants_hanger',
  name: '裤架',
  unit: 'm',
  isClothesHanger: true,
  hookContactRatio: 0.86,
  garmentAttachRatio: 0.2,
  defaultSize: { width: 0.34, depth: 0.035, height: 0.18 },
  components: [
    { id: 'bar', label: '实木/金属横梁', defaultColor: '#c8a97e' },
    { id: 'hook', label: '金属弯钩与滑轨', defaultColor: '#cfd8dc' },
    { id: 'clip', label: '防滑裤夹', defaultColor: '#37474f' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const barY = h * 0.44;
    const wireD = 0.006;

    // 1. 水平主横梁
    boxComponent(registry, item, pantsHangerFurniture, 'bar', {
      width: w, height: 0.02, depth: 0.018
    }, { position: { x: 0, y: barY, z: 0 } }, { parent: node });

    // 2. 顶部挂钩直颈与弯钩
    cylinderComponent(registry, item, pantsHangerFurniture, 'hook', {
      diameterTop: wireD, diameterBottom: wireD, height: h * 0.24, tessellation: 10
    }, { position: { x: 0, y: barY + h * 0.14, z: 0 } }, { parent: node });

    const hookR = h * 0.12;
    const hookCy = h * 0.82;
    const arcAngles = [Math.PI * 1.15, Math.PI * 0.7, Math.PI * 0.25, -Math.PI * 0.15];
    for (let i = 0; i < arcAngles.length - 1; i++) {
      const a0 = arcAngles[i], a1 = arcAngles[i + 1];
      const x0 = Math.cos(a0) * hookR + hookR * 0.18, y0 = hookCy + Math.sin(a0) * hookR;
      const x1 = Math.cos(a1) * hookR + hookR * 0.18, y1 = hookCy + Math.sin(a1) * hookR;
      cylinderComponent(registry, item, pantsHangerFurniture, 'hook', {
        diameterTop: wireD, diameterBottom: wireD, height: Math.hypot(x1 - x0, y1 - y0) + wireD * 0.3, tessellation: 10
      }, {
        position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2 }
      }, { parent: node });
    }

    // 3. 左右两个防滑滑动裤夹（夹头 + 弹簧杆 + 胶垫夹嘴）
    [-w * 0.34, w * 0.34].forEach((cx) => {
      boxComponent(registry, item, pantsHangerFurniture, 'hook', {
        width: 0.024, height: 0.028, depth: 0.024
      }, { position: { x: cx, y: barY, z: 0 } }, { parent: node });

      [-1, 1].forEach((zSide) => {
        boxComponent(registry, item, pantsHangerFurniture, 'clip', {
          width: 0.022, height: h * 0.36, depth: 0.008
        }, {
          position: { x: cx, y: barY - h * 0.22, z: zSide * 0.007 },
          rotation: { x: zSide * 0.08, y: 0, z: 0 }
        }, { parent: node });
      });
    });
  }
};

/**
 * 多夹晾袜盘 / 袜夹 (Multi-Clip Sock Drying Rack)
 * 顶部大防风钩 + 4条吊链 + 圆形环架 + 12个环绕小夹子，支持自动吸附挂在晾衣杆上。
 */
export const sockClipRackFurniture = {
  type: 'sock_clip_rack',
  name: '袜夹',
  unit: 'm',
  isClothesHanger: true,
  hookContactRatio: 0.9,
  garmentAttachRatio: 0.15,
  defaultSize: { width: 0.34, depth: 0.34, height: 0.32 },
  components: [
    { id: 'frame', label: '圆环骨架与吊链', defaultColor: '#cfd8dc' },
    { id: 'clip', label: '防风夹子', defaultColor: '#4fc3f7' }
  ],
  build(registry, item, node, size) {
    const r = Math.min(size.width, size.depth) * 0.46;
    const h = size.height;
    const ringY = h * 0.28;
    const hubY = h * 0.72;
    const wireD = 0.007;

    // 1. 顶部大挂钩
    cylinderComponent(registry, item, sockClipRackFurniture, 'frame', {
      diameterTop: wireD * 1.2, diameterBottom: wireD * 1.2, height: h * 0.14, tessellation: 10
    }, { position: { x: 0, y: hubY + h * 0.06, z: 0 } }, { parent: node });

    const hookR = h * 0.095;
    const hookCy = h * 0.88;
    const arcAngles = [Math.PI * 1.15, Math.PI * 0.68, Math.PI * 0.22, -Math.PI * 0.18];
    for (let i = 0; i < arcAngles.length - 1; i++) {
      const a0 = arcAngles[i], a1 = arcAngles[i + 1];
      const x0 = Math.cos(a0) * hookR + hookR * 0.15, y0 = hookCy + Math.sin(a0) * hookR;
      const x1 = Math.cos(a1) * hookR + hookR * 0.15, y1 = hookCy + Math.sin(a1) * hookR;
      cylinderComponent(registry, item, sockClipRackFurniture, 'frame', {
        diameterTop: wireD * 1.15, diameterBottom: wireD * 1.15, height: Math.hypot(x1 - x0, y1 - y0) + wireD * 0.3, tessellation: 10
      }, {
        position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0 },
        rotation: { x: 0, y: 0, z: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2 }
      }, { parent: node });
    }

    // 2. 四条倾斜放射吊链（从中心集线环连到圆形骨架）
    const chainLen = Math.hypot(r, hubY - ringY);
    const chainTilt = Math.atan2(r, hubY - ringY);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      cylinderComponent(registry, item, sockClipRackFurniture, 'frame', {
        diameterTop: wireD * 0.85, diameterBottom: wireD * 0.85, height: chainLen, tessellation: 8
      }, {
        position: { x: Math.cos(ang) * r * 0.5, y: (hubY + ringY) / 2, z: Math.sin(ang) * r * 0.5 },
        rotation: { x: -chainTilt, y: Math.PI / 2 - ang, z: 0 }
      }, { parent: node });
    }

    // 3. 圆形主骨架（Lathe 空心圆环）+ 内十字撑条
    const ringProfile = [
      { x: r - 0.008, y: ringY - 0.008 },
      { x: r + 0.008, y: ringY - 0.008 },
      { x: r + 0.008, y: ringY + 0.008 },
      { x: r - 0.008, y: ringY + 0.008 },
      { x: r - 0.008, y: ringY - 0.008 }
    ];
    latheComponent(registry, item, sockClipRackFurniture, 'frame', {
      shape: ringProfile,
      tessellation: 28
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

    // 4. 12 个环绕下垂的彩色小夹子
    const clipCount = 12;
    const clipH = h * 0.22;
    for (let i = 0; i < clipCount; i++) {
      const ang = (i / clipCount) * Math.PI * 2;
      const cx = Math.cos(ang) * r;
      const cz = Math.sin(ang) * r;
      boxComponent(registry, item, sockClipRackFurniture, 'clip', {
        width: 0.014, height: clipH, depth: 0.018
      }, {
        position: { x: cx, y: ringY - clipH * 0.56, z: cz },
        rotation: { x: 0, y: -ang, z: 0 }
      }, { parent: node });
    }
  }
};

/**
 * 假发展示头模 (Wig Head Stand)
 * 支持自动吸附假发与发饰，移动/旋转时同步带动上方假发与发饰。
 */
export const wigHeadStandFurniture = {
  type: 'wig_head_stand',
  name: '头模',
  unit: 'm',
  isHeadStand: true,
  defaultSize: { width: 0.2, depth: 0.22, height: 0.42 },
  getHeadAnchor(size) {
    const headCenterY = size.height * 0.72;
    const radiusX = size.width * 0.44;
    const radiusY = size.height * 0.26;
    const radiusZ = size.depth * 0.45;
    return { centerY: headCenterY, centerZ: 0, radiusX, radiusY, radiusZ };
  },
  components: [
    { id: 'head', label: '头模本体', defaultColor: '#f3e5d8' },
    { id: 'base', label: '底座支架', defaultColor: '#5d4037' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const baseH = h * 0.06;
    const rodH = h * 0.26;
    const neckH = h * 0.2;
    const neckY = baseH + rodH;
    const headCenterY = h * 0.72;

    // 1. 圆盘稳固底座与金属/木质立柱
    cylinderComponent(registry, item, wigHeadStandFurniture, 'base', {
      diameterTop: w * 0.84, diameterBottom: w * 0.94, height: baseH, tessellation: 26
    }, { position: { x: 0, y: baseH / 2, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, wigHeadStandFurniture, 'base', {
      diameterTop: w * 0.14, diameterBottom: w * 0.18, height: rodH, tessellation: 16
    }, { position: { x: 0, y: baseH + rodH / 2, z: 0 } }, { parent: node });

    // 2. 仿真优雅脖颈与锁骨过渡
    const neckProfile = [
      { x: 0, y: neckY },
      { x: w * 0.34, y: neckY },
      { x: w * 0.24, y: neckY + neckH * 0.45 },
      { x: w * 0.22, y: neckY + neckH }
    ];
    latheComponent(registry, item, wigHeadStandFurniture, 'head', {
      shape: neckProfile,
      tessellation: 24
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: node });

    // 3. 仿真比例椭圆头颅（含下颌收束与微凸鼻梁轮廓）
    sphereComponent(registry, item, wigHeadStandFurniture, 'head', {
      diameterX: w * 0.86,
      diameterY: h * 0.52,
      diameterZ: d * 0.9,
      segments: 24
    }, { position: { x: 0, y: headCenterY, z: 0 } }, { parent: node });

    // 微雕鼻梁轮廓（明确朝向 +Z 正面，方便佩戴刘海假发与发饰对齐方向）
    boxComponent(registry, item, wigHeadStandFurniture, 'head', {
      width: w * 0.09, height: h * 0.11, depth: d * 0.12
    }, {
      position: { x: 0, y: headCenterY - h * 0.02, z: d * 0.43 },
      rotation: { x: -0.22, y: 0, z: 0 }
    }, { parent: node });
  }
};

export * from './clothingWigs.js';
export * from './clothingAccessories.js';
