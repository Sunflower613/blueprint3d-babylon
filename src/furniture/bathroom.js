import { boxComponent, cylinderComponent, sphereComponent } from './_helpers.js';

export const toiletFurniture = {
  type: 'toilet',
  name: '马桶',
  lidControllable: true,
  unit: 'm',
  defaultSize: { width: 0.45, depth: 0.7, height: 0.75 },
  components: [
    { id: 'bowl', label: '马桶底座', defaultColor: '#f7f9fa' },
    { id: 'tank', label: '冲水箱', defaultColor: '#f0f2f5' },
    { id: 'lid', label: '盖板', defaultColor: '#ffffff' },
    { id: 'water', label: '马桶蓄水', defaultColor: '#aae3ff' }
  ],
  interaction: {
    type: 'sit',
    getInteractionPoints(size) {
      const bowlHeight = size.height * 0.54;
      const lidHeight = 0.025;
      return [
        { x: 0, y: bowlHeight + lidHeight, z: size.depth * 0.12, rot: 0 }
      ];
    }
  },
  build(registry, item, node, size) {
    const bowlHeight = size.height * 0.54;
    const tankHeight = size.height * 0.46;
    const tankDepth = size.depth * 0.28;

    // 1. 马桶底座拆分为实心下半部和四圈壁，形成内部蓄水凹槽
    const solidH = bowlHeight * 0.7;
    const rimH = bowlHeight * 0.3;
    const t = size.width * 0.12; // 圈壁厚度

    // 实心底座下部
    boxComponent(registry, item, toiletFurniture, 'bowl', {
      width: size.width * 0.88, height: solidH, depth: size.depth * 0.72
    }, { position: { x: 0, y: solidH / 2, z: size.depth * 0.12 } }, { parent: node });

    // 四周圈壁
    // 左圈壁
    boxComponent(registry, item, toiletFurniture, 'bowl', {
      width: t, height: rimH, depth: size.depth * 0.72
    }, { position: { x: -size.width * 0.88 / 2 + t / 2, y: solidH + rimH / 2, z: size.depth * 0.12 } }, { parent: node });

    // 右圈壁
    boxComponent(registry, item, toiletFurniture, 'bowl', {
      width: t, height: rimH, depth: size.depth * 0.72
    }, { position: { x: size.width * 0.88 / 2 - t / 2, y: solidH + rimH / 2, z: size.depth * 0.12 } }, { parent: node });

    // 前圈壁
    boxComponent(registry, item, toiletFurniture, 'bowl', {
      width: size.width * 0.88 - 2 * t, height: rimH, depth: t
    }, { position: { x: 0, y: solidH + rimH / 2, z: size.depth * 0.12 + size.depth * 0.72 / 2 - t / 2 } }, { parent: node });

    // 后圈壁
    boxComponent(registry, item, toiletFurniture, 'bowl', {
      width: size.width * 0.88 - 2 * t, height: rimH, depth: t
    }, { position: { x: 0, y: solidH + rimH / 2, z: size.depth * 0.12 - size.depth * 0.72 / 2 + t / 2 } }, { parent: node });

    // 2. 马桶底部蓄水层
    boxComponent(registry, item, toiletFurniture, 'water', {
      width: size.width * 0.88 - 2 * t - 0.002, height: 0.001, depth: size.depth * 0.72 - 2 * t - 0.002
    }, { position: { x: 0, y: solidH + 0.001, z: size.depth * 0.12 } }, { parent: node });

    // 3. 冲水箱
    boxComponent(registry, item, toiletFurniture, 'tank', {
      width: size.width, height: tankHeight, depth: tankDepth
    }, { position: { x: 0, y: bowlHeight + tankHeight / 2, z: -size.depth / 2 + tankDepth / 2 } }, { parent: node });

    // 4. 盖板部分（依据 lidOpen 属性判断是立起还是盖上）
    const lidHeight = 0.025;
    const isLidOpen = item.lidOpen === true;

    if (isLidOpen) {
      // 竖起放置，贴靠在水箱前面
      const lidD = size.depth * 0.68;
      boxComponent(registry, item, toiletFurniture, 'lid', {
        width: size.width * 0.84, height: lidHeight, depth: lidD
      }, {
        position: {
          x: 0,
          y: bowlHeight + (lidD / 2) * 0.985,
          z: -size.depth / 2 + tankDepth + 0.01 + (lidD / 2) * 0.17
        },
        rotation: { x: -Math.PI * 0.45, y: 0, z: 0 }
      }, { parent: node });
    } else {
      // 平铺合上
      boxComponent(registry, item, toiletFurniture, 'lid', {
        width: size.width * 0.84, height: lidHeight, depth: size.depth * 0.68
      }, { position: { x: 0, y: bowlHeight + lidHeight / 2, z: size.depth * 0.12 } }, { parent: node });
    }

    // 5. 顶冲水键
    cylinderComponent(registry, item, toiletFurniture, 'lid', {
      diameterTop: 0.038, diameterBottom: 0.038, height: 0.008, tessellation: 12
    }, { position: { x: 0, y: size.height + 0.004, z: -size.depth / 2 + tankDepth / 2 } }, { parent: node });
  }
};

export const bathtubFurniture = {
  type: 'bathtub',
  waterControllable: true,
  name: '浴缸',
  unit: 'm',
  defaultSize: { width: 0.8, depth: 1.65, height: 0.6 },
  components: [
    { id: 'body', label: '外壁', defaultColor: '#f0f7fa' },
    { id: 'water', label: '缸内蓄水', defaultColor: '#aae3ff' }
  ],
  build(registry, item, node, size) {
    // 动态计算壁厚和底厚（以米为单位，例如宽度 32 英寸对应 1.33 米）
    const t = Math.max(0.04, Math.min(size.width * 0.08, 0.1)); // 浴缸壁厚约 0.08米 (8厘米)
    const bottomH = Math.max(0.06, size.height * 0.15);         // 底部厚度约 0.15米 (15厘米)
    const wallH = size.height - bottomH;

    // 1. 浴缸底座 (Body)
    boxComponent(registry, item, bathtubFurniture, 'body', {
      width: size.width, height: bottomH, depth: size.depth
    }, { position: { x: 0, y: bottomH / 2, z: 0 } }, { parent: node });

    // 2. 浴缸四周墙壁 (Body)
    // 左侧壁
    boxComponent(registry, item, bathtubFurniture, 'body', {
      width: t, height: wallH, depth: size.depth
    }, { position: { x: -size.width / 2 + t / 2, y: bottomH + wallH / 2, z: 0 } }, { parent: node });

    // 右侧壁
    boxComponent(registry, item, bathtubFurniture, 'body', {
      width: t, height: wallH, depth: size.depth
    }, { position: { x: size.width / 2 - t / 2, y: bottomH + wallH / 2, z: 0 } }, { parent: node });

    // 前侧壁
    boxComponent(registry, item, bathtubFurniture, 'body', {
      width: size.width - 2 * t, height: wallH, depth: t
    }, { position: { x: 0, y: bottomH + wallH / 2, z: size.depth / 2 - t / 2 } }, { parent: node });

    // 后侧壁
    boxComponent(registry, item, bathtubFurniture, 'body', {
      width: size.width - 2 * t, height: wallH, depth: t
    }, { position: { x: 0, y: bottomH + wallH / 2, z: -size.depth / 2 + t / 2 } }, { parent: node });

    // 3. 缸内蓄水面 (Water Surface) - 浅蓝色稍微嵌入到内凹槽中
    if (item.waterEnabled !== false) {
      boxComponent(registry, item, bathtubFurniture, 'water', {
        width: size.width - 2 * t - 0.01, height: 0.002, depth: size.depth - 2 * t - 0.01
      }, { position: { x: 0, y: bottomH + wallH * 0.7, z: 0 } }, { parent: node });
    }
  }
};

export const sinkBathroomFurniture = {
  type: 'sink_bathroom',
  waterControllable: true,
  name: '洗手台',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.45, height: 0.85 },
  components: [
    { id: 'basin', label: '洗手盆', defaultColor: '#f2f6f7' },
    { id: 'pillar', label: '洗手台柱', defaultColor: '#e1e6e8' },
    { id: 'faucet', label: '水龙头', defaultColor: '#b3bdc4' },
    { id: 'water', label: '内蓄水', defaultColor: '#aae3ff' }
  ],
  build(registry, item, node, size) {
    const basinH = size.height * 0.24;
    const pillarH = size.height - basinH;

    // 立柱
    cylinderComponent(registry, item, sinkBathroomFurniture, 'pillar', {
      diameterTop: size.width * 0.28, diameterBottom: size.width * 0.44, height: pillarH, tessellation: 16
    }, { position: { x: 0, y: pillarH / 2, z: 0 } }, { parent: node });

    // 台盆 (拆分为底板与四周侧壁，以创建凹槽)
    const bottomH = basinH * 0.35; // 底面厚度
    const wallH = basinH - bottomH; // 侧壁高度
    const t = Math.max(0.02, size.width * 0.08); // 壁厚

    // 1. 台盆底座 (basin)
    boxComponent(registry, item, sinkBathroomFurniture, 'basin', {
      width: size.width, height: bottomH, depth: size.depth
    }, { position: { x: 0, y: pillarH + bottomH / 2, z: 0 } }, { parent: node });

    // 2. 台盆四周侧壁 (basin)
    // 左侧壁
    boxComponent(registry, item, sinkBathroomFurniture, 'basin', {
      width: t, height: wallH, depth: size.depth
    }, { position: { x: -size.width / 2 + t / 2, y: pillarH + bottomH + wallH / 2, z: 0 } }, { parent: node });

    // 右侧壁
    boxComponent(registry, item, sinkBathroomFurniture, 'basin', {
      width: t, height: wallH, depth: size.depth
    }, { position: { x: size.width / 2 - t / 2, y: pillarH + bottomH + wallH / 2, z: 0 } }, { parent: node });

    // 前侧壁
    boxComponent(registry, item, sinkBathroomFurniture, 'basin', {
      width: size.width - 2 * t, height: wallH, depth: t
    }, { position: { x: 0, y: pillarH + bottomH + wallH / 2, z: size.depth / 2 - t / 2 } }, { parent: node });

    // 后侧壁
    boxComponent(registry, item, sinkBathroomFurniture, 'basin', {
      width: size.width - 2 * t, height: wallH, depth: t
    }, { position: { x: 0, y: pillarH + bottomH + wallH / 2, z: -size.depth / 2 + t / 2 } }, { parent: node });

    // 3. 台盆排水阀 (faucet材质) - 直径为盆尺寸的15%，高0.002
    cylinderComponent(registry, item, sinkBathroomFurniture, 'faucet', {
      diameterTop: size.width * 0.15, diameterBottom: size.width * 0.15, height: 0.002, tessellation: 12
    }, { position: { x: 0, y: pillarH + bottomH + 0.001, z: 0 } }, { parent: node });

    // 4. 台盆内蓄水面 (Water Surface) - 浅蓝色稍微嵌入
    if (item.waterEnabled !== false) {
      boxComponent(registry, item, sinkBathroomFurniture, 'water', {
        width: size.width - 2 * t - 0.002, height: 0.001, depth: size.depth - 2 * t - 0.002
      }, { position: { x: 0, y: pillarH + bottomH + wallH * 0.7, z: 0 } }, { parent: node });
    }

    // 金属水龙头
    boxComponent(registry, item, sinkBathroomFurniture, 'faucet', {
      width: 0.03, height: 0.06, depth: 0.08
    }, { position: { x: 0, y: size.height + 0.03, z: -size.depth / 2 + 0.04 } }, { parent: node });
  }
};

export const showerCabinFurniture = {
  type: 'shower_cabin',
  name: '淋浴房',
  unit: 'm',
  defaultSize: { width: 0.9, depth: 0.9, height: 2.05 },
  components: [
    { id: 'tray', label: '底盘基座', defaultColor: '#ffffff' },
    { id: 'glass', label: '钢化玻璃', defaultColor: '#d6efff' },
    { id: 'shower', label: '冷热花洒', defaultColor: '#cccccc' }
  ],
  build(registry, item, node, size) {
    const trayH = 0.08;
    // 1. 底盘
    boxComponent(registry, item, showerCabinFurniture, 'tray', {
      width: size.width, height: trayH, depth: size.depth
    }, { position: { x: 0, y: trayH / 2, z: 0 } }, { parent: node });

    // 2. 钢化玻璃屏 (两面贴墙，两面玻璃围合)
    const glassT = 0.01;
    const glassH = size.height - trayH;
    // 侧挡玻璃门
    boxComponent(registry, item, showerCabinFurniture, 'glass', {
      width: size.width, height: glassH, depth: glassT
    }, { position: { x: 0, y: trayH + glassH / 2, z: size.depth / 2 - glassT / 2 } }, { parent: node });

    boxComponent(registry, item, showerCabinFurniture, 'glass', {
      width: glassT, height: glassH, depth: size.depth
    }, { position: { x: size.width / 2 - glassT / 2, y: trayH + glassH / 2, z: 0 } }, { parent: node });

    // 3. 悬挂水管和喷头 (Shower Rod)
    cylinderComponent(registry, item, showerCabinFurniture, 'shower', {
      diameterTop: 0.016, diameterBottom: 0.016, height: size.height * 0.72, tessellation: 8
    }, { position: { x: -size.width / 2 + 0.06, y: trayH + (size.height * 0.72) / 2, z: -size.depth / 2 + 0.06 } }, { parent: node });
  }
};

export const mirrorBathroomFurniture = {
  type: 'mirror_bathroom',
  name: '卫浴镜',
  unit: 'm',
  defaultSize: { width: 0.6, depth: 0.05, height: 0.6 },
  placeType: 'wall',
  isMirror: true,
  components: [
    { id: 'mirror', label: '镜面', defaultColor: '#edf3f7' },
    { id: 'frame', label: '防雾发光环', defaultColor: '#fffae6' }
  ],
  build(registry, item, node, size) {
    const frameD = size.width;
    cylinderComponent(registry, item, mirrorBathroomFurniture, 'frame', {
      diameterTop: frameD, diameterBottom: frameD, height: 0.016, tessellation: 32
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });

    const mirrorD = size.width * 0.90;
    cylinderComponent(registry, item, mirrorBathroomFurniture, 'mirror', {
      diameterTop: mirrorD, diameterBottom: mirrorD, height: 0.01, tessellation: 32
    }, { position: { x: 0, y: size.height / 2, z: 0.005 } }, { parent: node });

    // 将圆盘立起来挂在墙上
    const meshes = node.getChildren();
    meshes.forEach(m => {
      m.rotation.x = Math.PI * 0.5;
    });
  }
};

export const towelRackFurniture = {
  type: 'towel_rack',
  name: '毛巾架',
  unit: 'm',
  defaultSize: { width: 0.6, depth: 0.15, height: 0.1 },
  placeType: 'wall',
  components: [
    { id: 'holder', label: '支架', defaultColor: '#b0bec5' },
    { id: 'bar', label: '毛巾杆', defaultColor: '#eceff1' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, towelRackFurniture, 'holder', {
      width: 0.02, height: size.height, depth: size.depth
    }, { position: { x: -size.width / 2 + 0.01, y: size.height / 2, z: size.depth / 2 } }, { parent: node });

    boxComponent(registry, item, towelRackFurniture, 'holder', {
      width: 0.02, height: size.height, depth: size.depth
    }, { position: { x: size.width / 2 - 0.01, y: size.height / 2, z: size.depth / 2 } }, { parent: node });

    cylinderComponent(registry, item, towelRackFurniture, 'bar', {
      diameterTop: 0.016, diameterBottom: 0.016, height: size.width - 0.04
    }, { position: { x: 0, y: size.height * 0.8, z: size.depth * 0.8 } }, { parent: node });

    cylinderComponent(registry, item, towelRackFurniture, 'bar', {
      diameterTop: 0.016, diameterBottom: 0.016, height: size.width - 0.04
    }, { position: { x: 0, y: size.height * 0.4, z: size.depth * 0.3 } }, { parent: node });

    const meshes = node.getChildren();
    meshes.forEach(m => {
      if (m.name.includes('bar')) {
        m.rotation.z = Math.PI * 0.5;
      }
    });
  }
};

export const toiletriesFurniture = {
  type: 'toiletries',
  name: '洗浴用品',
  unit: 'm',
  defaultSize: { width: 0.2, depth: 0.15, height: 0.25 },
  components: [
    { id: 'basket', label: '置物篮', defaultColor: '#90a4ae' },
    { id: 'bottles', label: '洗发水沐浴露', defaultColor: '#80cbc4' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, toiletriesFurniture, 'basket', {
      width: size.width, height: size.height * 0.25, depth: size.depth
    }, { position: { x: 0, y: size.height * 0.125, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, toiletriesFurniture, 'bottles', {
      diameterTop: size.width * 0.35, diameterBottom: size.width * 0.35, height: size.height * 0.75
    }, { position: { x: -size.width * 0.22, y: size.height * 0.5, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, toiletriesFurniture, 'bottles', {
      diameterTop: size.width * 0.3, diameterBottom: size.width * 0.3, height: size.height * 0.85
    }, { position: { x: size.width * 0.22, y: size.height * 0.55, z: 0 } }, { parent: node });
  }
};

export const soapDispenserFurniture = {
  type: 'soap_dispenser',
  name: '洗手液',
  unit: 'm',
  defaultSize: { width: 0.1, depth: 0.1, height: 0.2 },
  components: [
    { id: 'body', label: '瓶身', defaultColor: '#eceff1' },
    { id: 'nozzle', label: '出液嘴', defaultColor: '#455a64' }
  ],
  build(registry, item, node, size) {
    cylinderComponent(registry, item, soapDispenserFurniture, 'body', {
      diameterTop: size.width, diameterBottom: size.width, height: size.height * 0.85
    }, { position: { x: 0, y: size.height * 0.425, z: 0 } }, { parent: node });

    boxComponent(registry, item, soapDispenserFurniture, 'nozzle', {
      width: size.width * 0.7, height: size.height * 0.1, depth: size.depth * 0.2
    }, { position: { x: size.width * 0.2, y: size.height * 0.9, z: 0 } }, { parent: node });
  }
};

export const bathroomShelfFurniture = {
  type: 'bathroom_shelf',
  name: '置物架',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.3, height: 1.65 },
  components: [
    { id: 'frame', label: '铁艺外框', defaultColor: '#212121' },
    { id: 'shelves', label: '置物板', defaultColor: '#8d6e63' }
  ],
  build(registry, item, node, size) {
    const poleD = 0.02;
    boxComponent(registry, item, bathroomShelfFurniture, 'frame', {
      width: poleD, height: size.height, depth: poleD
    }, { position: { x: -size.width / 2 + poleD / 2, y: size.height / 2, z: -size.depth / 2 + poleD / 2 } }, { parent: node });

    boxComponent(registry, item, bathroomShelfFurniture, 'frame', {
      width: poleD, height: size.height, depth: poleD
    }, { position: { x: size.width / 2 - poleD / 2, y: size.height / 2, z: -size.depth / 2 + poleD / 2 } }, { parent: node });

    boxComponent(registry, item, bathroomShelfFurniture, 'frame', {
      width: poleD, height: size.height, depth: poleD
    }, { position: { x: -size.width / 2 + poleD / 2, y: size.height / 2, z: size.depth / 2 - poleD / 2 } }, { parent: node });

    boxComponent(registry, item, bathroomShelfFurniture, 'frame', {
      width: poleD, height: size.height, depth: poleD
    }, { position: { x: size.width / 2 - poleD / 2, y: size.height / 2, z: size.depth / 2 - poleD / 2 } }, { parent: node });

    const shelfH = 0.02;
    [0.2, 0.45, 0.7, 0.95].forEach(ratio => {
      boxComponent(registry, item, bathroomShelfFurniture, 'shelves', {
        width: size.width - 0.01, height: shelfH, depth: size.depth - 0.01
      }, { position: { x: 0, y: size.height * ratio, z: 0 } }, { parent: node });
    });
  }
};

export const bathroomMirrorCabinetFurniture = {
  type: 'bathroom_mirror_cabinet',
  name: '浴室柜',
  unit: 'm',
  defaultSize: { width: 0.6, depth: 0.15, height: 0.75 },
  placeType: 'wall',
  components: [
    { id: 'cabinet', label: '柜体', defaultColor: '#f5f5f5' },
    { id: 'mirror', label: '镜面柜门', defaultColor: '#e0f7fa' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, bathroomMirrorCabinetFurniture, 'cabinet', {
      width: size.width, height: size.height, depth: size.depth
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });

    boxComponent(registry, item, bathroomMirrorCabinetFurniture, 'mirror', {
      width: size.width * 0.98, height: size.height * 0.98, depth: 0.01
    }, { position: { x: 0, y: size.height / 2, z: size.depth / 2 + 0.005 } }, { parent: node });
  }
};


/**
 * 淋浴花洒 (Shower Head Set)
 */
export const showerHeadFurniture = {
  type: 'shower_head',
  name: '花洒',
  unit: 'm',
  placeType: 'wall',
  defaultElevation: 0.95,
  defaultSize: { width: 0.32, depth: 0.38, height: 1.25 },
  components: [
    { id: 'pipe', label: '花洒管体与阀体', defaultColor: '#cfd8dc' },
    { id: 'head', label: '顶喷与手持花洒', defaultColor: '#eceff1' },
    { id: 'nozzle', label: '出水面板与开关', defaultColor: '#455a64' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const wallZ = -d / 2;
    const valveY = h * 0.14;
    const pipeZ = wallZ + 0.065;
    const pipeD = 0.022;

    // 1. 恒温混水阀主体（横向阀体 + 两个贴墙装饰法兰 + 左右旋钮 + 下出水嘴）
    const valveW = Math.min(w * 0.88, 0.28);
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: 0.044, diameterBottom: 0.044, height: valveW, tessellation: 18
    }, {
      position: { x: 0, y: valveY, z: pipeZ + 0.025 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    [-1, 1].forEach((side) => {
      // 贴墙装饰盖
      cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
        diameterTop: 0.056, diameterBottom: 0.056, height: 0.016, tessellation: 18
      }, {
        position: { x: side * (valveW * 0.3), y: valveY, z: wallZ + 0.008 },
        rotation: { x: Math.PI / 2, y: 0, z: 0 }
      }, { parent: node });

      // 墙体连接进水短管
      cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
        diameterTop: 0.024, diameterBottom: 0.024, height: 0.075, tessellation: 14
      }, {
        position: { x: side * (valveW * 0.3), y: valveY, z: wallZ + 0.045 },
        rotation: { x: Math.PI / 2, y: 0, z: 0 }
      }, { parent: node });

      // 左右冷热旋钮
      cylinderComponent(registry, item, showerHeadFurniture, 'nozzle', {
        diameterTop: 0.036, diameterBottom: 0.038, height: 0.024, tessellation: 16
      }, {
        position: { x: side * (valveW / 2 + 0.012), y: valveY, z: pipeZ + 0.025 },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });

    // 下出水嘴
    boxComponent(registry, item, showerHeadFurniture, 'pipe', {
      width: 0.036, height: 0.022, depth: 0.095
    }, { position: { x: 0, y: valveY - 0.03, z: pipeZ + 0.06 } }, { parent: node });

    // 2. 垂直淋浴主立管与墙面固定座
    const topPipeY = h * 0.96;
    const mainPipeH = topPipeY - valveY;
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: pipeD, diameterBottom: pipeD, height: mainPipeH, tessellation: 16
    }, { position: { x: 0, y: valveY + mainPipeH / 2, z: pipeZ } }, { parent: node });

    // 上部墙面固定支架
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: 0.02, diameterBottom: 0.02, height: 0.065, tessellation: 12
    }, {
      position: { x: 0, y: h * 0.84, z: wallZ + 0.035 },
      rotation: { x: Math.PI / 2, y: 0, z: 0 }
    }, { parent: node });

    // 3. 顶部弯臂与大顶喷花洒头
    const armLen = Math.max(0.18, d * 0.68);
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: pipeD, diameterBottom: pipeD, height: armLen, tessellation: 16
    }, {
      position: { x: 0, y: topPipeY, z: pipeZ + armLen / 2 },
      rotation: { x: Math.PI / 2, y: 0, z: 0 }
    }, { parent: node });

    const headZ = pipeZ + armLen;
    const rainD = Math.min(w * 0.72, 0.24);
    // 顶喷连接小竖管
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: 0.018, diameterBottom: 0.024, height: 0.045, tessellation: 14
    }, { position: { x: 0, y: topPipeY - 0.022, z: headZ } }, { parent: node });

    // 顶喷外壳
    cylinderComponent(registry, item, showerHeadFurniture, 'head', {
      diameterTop: rainD * 0.92, diameterBottom: rainD, height: 0.018, tessellation: 28
    }, { position: { x: 0, y: topPipeY - 0.05, z: headZ } }, { parent: node });

    // 顶喷出水孔面板
    cylinderComponent(registry, item, showerHeadFurniture, 'nozzle', {
      diameterTop: rainD * 0.88, diameterBottom: rainD * 0.88, height: 0.006, tessellation: 28
    }, { position: { x: 0, y: topPipeY - 0.061, z: headZ } }, { parent: node });

    // 4. 立管滑座与手持小花洒 + 垂挂软管
    const holderY = h * 0.56;
    const handX = Math.min(0.085, w * 0.28);
    boxComponent(registry, item, showerHeadFurniture, 'nozzle', {
      width: 0.038, height: 0.042, depth: 0.045
    }, { position: { x: handX * 0.45, y: holderY, z: pipeZ + 0.01 } }, { parent: node });

    // 手持花洒手柄
    cylinderComponent(registry, item, showerHeadFurniture, 'head', {
      diameterTop: 0.02, diameterBottom: 0.016, height: 0.16, tessellation: 14
    }, {
      position: { x: handX, y: holderY + 0.04, z: pipeZ + 0.045 },
      rotation: { x: 0.32, y: 0, z: -0.15 }
    }, { parent: node });

    // 手持花洒喷头
    cylinderComponent(registry, item, showerHeadFurniture, 'head', {
      diameterTop: 0.088, diameterBottom: 0.072, height: 0.02, tessellation: 20
    }, {
      position: { x: handX + 0.018, y: holderY + 0.125, z: pipeZ + 0.08 },
      rotation: { x: Math.PI * 0.34, y: 0, z: -0.15 }
    }, { parent: node });

    cylinderComponent(registry, item, showerHeadFurniture, 'nozzle', {
      diameterTop: 0.072, diameterBottom: 0.072, height: 0.006, tessellation: 20
    }, {
      position: { x: handX + 0.02, y: holderY + 0.118, z: pipeZ + 0.089 },
      rotation: { x: Math.PI * 0.34, y: 0, z: -0.15 }
    }, { parent: node });

    // 垂挂 U 形金属软管（三段平滑连接混水阀底与手持花洒尾端）
    const hoseD = 0.011;
    const hoseLowY = Math.max(0.03, valveY - 0.11);
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: hoseD, diameterBottom: hoseD, height: valveY - hoseLowY, tessellation: 10
    }, { position: { x: handX * 0.25, y: (valveY + hoseLowY) / 2, z: pipeZ + 0.02 } }, { parent: node });

    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: hoseD, diameterBottom: hoseD, height: Math.max(0.05, handX * 0.78), tessellation: 10
    }, {
      position: { x: handX * 0.62, y: hoseLowY, z: pipeZ + 0.02 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    const rightHoseTopY = holderY - 0.03;
    cylinderComponent(registry, item, showerHeadFurniture, 'pipe', {
      diameterTop: hoseD, diameterBottom: hoseD, height: Math.max(0.08, rightHoseTopY - hoseLowY), tessellation: 10
    }, { position: { x: handX * 0.96, y: (rightHoseTopY + hoseLowY) / 2, z: pipeZ + 0.022 } }, { parent: node });
  }
};

/**
 * 储水式电热水器 (Water Heater)
 */
export const waterHeaterFurniture = {
  type: 'water_heater',
  name: '热水器',
  unit: 'm',
  placeType: 'wall',
  defaultElevation: 1.85,
  defaultSize: { width: 0.78, depth: 0.38, height: 0.42 },
  components: [
    { id: 'body', label: '机身外壳', defaultColor: '#f5f7fa' },
    { id: 'trim', label: '两端装饰盖', defaultColor: '#cfd8dc' },
    { id: 'display', label: '数显控制屏', defaultColor: '#263238' },
    { id: 'pipes', label: '冷热水管接口', defaultColor: '#78909c' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const tankD = Math.min(d * 0.88, h * 0.8);
    const tankY = h - tankD / 2;
    const tankZ = -d / 2 + tankD / 2 + 0.025;
    const bodyLen = w * 0.84;

    // 1. 横向储水圆筒主机身
    cylinderComponent(registry, item, waterHeaterFurniture, 'body', {
      diameterTop: tankD, diameterBottom: tankD, height: bodyLen, tessellation: 28
    }, {
      position: { x: 0, y: tankY, z: tankZ },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    // 2. 左右收口装饰端盖（rotation.z = PI/2 后，Top 指向 -X 左侧，Bottom 指向 +X 右侧）
    const capLen = (w - bodyLen) / 2;
    [-1, 1].forEach((side) => {
      cylinderComponent(registry, item, waterHeaterFurniture, 'trim', {
        diameterTop: side === -1 ? tankD * 0.86 : tankD,
        diameterBottom: side === -1 ? tankD : tankD * 0.86,
        height: capLen,
        tessellation: 28
      }, {
        position: { x: side * (bodyLen / 2 + capLen / 2), y: tankY, z: tankZ },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });

    // 3. 背部两条挂墙支架
    [-w * 0.28, w * 0.28].forEach((xOff) => {
      boxComponent(registry, item, waterHeaterFurniture, 'pipes', {
        width: 0.036, height: tankD * 0.52, depth: 0.026
      }, { position: { x: xOff, y: tankY + tankD * 0.14, z: -d / 2 + 0.013 } }, { parent: node });
    });

    // 4. 正面黑色数显温控面板（支持通电亮屏）
    boxComponent(registry, item, waterHeaterFurniture, 'display', {
      width: w * 0.24, height: tankD * 0.34, depth: 0.016
    }, { position: { x: w * 0.14, y: tankY - tankD * 0.04, z: tankZ + tankD / 2 + 0.004 } }, { parent: node });

    // 5. 底部进水/出水双阀管与安全泄压阀
    const pipeH = Math.max(0.05, tankY - tankD / 2);
    [-w * 0.14, w * 0.14].forEach((xOff) => {
      cylinderComponent(registry, item, waterHeaterFurniture, 'pipes', {
        diameterTop: 0.022, diameterBottom: 0.022, height: pipeH + 0.02, tessellation: 12
      }, { position: { x: xOff, y: (pipeH + 0.02) / 2, z: tankZ } }, { parent: node });

      cylinderComponent(registry, item, waterHeaterFurniture, 'trim', {
        diameterTop: 0.036, diameterBottom: 0.036, height: 0.018, tessellation: 14
      }, { position: { x: xOff, y: pipeH * 0.45, z: tankZ } }, { parent: node });
    });
  }
};


/**
 * 扫把 (Broom)
 */
export const broomFurniture = {
  type: 'broom',
  name: '扫把',
  unit: 'm',
  defaultSize: { width: 0.28, depth: 0.08, height: 1.05 },
  components: [
    { id: 'handle', label: '扫把杆', defaultColor: '#cfd8dc' },
    { id: 'head', label: '刷头壳体', defaultColor: '#546e7a' },
    { id: 'bristles', label: '斜切刷毛', defaultColor: '#eceff1' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = Math.max(0.032, size.depth);
    const h = size.height;
    const bristleH = Math.min(0.11, h * 0.12);
    const headH = Math.min(0.055, h * 0.06);
    const poleD = 0.022;

    // 1. 底部斜切层次刷毛（中间主刷毛 + 左右微外展刷毛束）
    boxComponent(registry, item, broomFurniture, 'bristles', {
      width: w * 0.82, height: bristleH, depth: d * 0.56
    }, { position: { x: 0, y: bristleH / 2, z: 0 } }, { parent: node });

    [-1, 1].forEach((side) => {
      boxComponent(registry, item, broomFurniture, 'bristles', {
        width: w * 0.14, height: bristleH * 0.96, depth: d * 0.52
      }, {
        position: { x: side * (w * 0.43), y: bristleH * 0.48, z: 0 },
        rotation: { x: 0, y: 0, z: side * 0.16 }
      }, { parent: node });
    });

    // 2. 扫把刷头外壳（梯形过渡卡座）
    boxComponent(registry, item, broomFurniture, 'head', {
      width: w * 0.86, height: headH * 0.72, depth: d * 0.68
    }, { position: { x: 0, y: bristleH + headH * 0.34, z: 0 } }, { parent: node });

    boxComponent(registry, item, broomFurniture, 'head', {
      width: w * 0.42, height: headH * 0.6, depth: d * 0.6
    }, { position: { x: 0, y: bristleH + headH * 0.85, z: 0 } }, { parent: node });

    // 3. 长杆与顶部防滑握把
    const poleStart = bristleH + headH;
    const gripH = Math.min(0.12, h * 0.12);
    const poleH = Math.max(0.2, h - poleStart - gripH);
    cylinderComponent(registry, item, broomFurniture, 'handle', {
      diameterTop: poleD, diameterBottom: poleD, height: poleH, tessellation: 14
    }, { position: { x: 0, y: poleStart + poleH / 2, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, broomFurniture, 'head', {
      diameterTop: poleD * 1.28, diameterBottom: poleD * 1.22, height: gripH, tessellation: 14
    }, { position: { x: 0, y: poleStart + poleH + gripH / 2, z: 0 } }, { parent: node });
  }
};

/**
 * 拖把 (Mop)
 */
export const mopFurniture = {
  type: 'mop',
  name: '拖把',
  unit: 'm',
  defaultSize: { width: 0.34, depth: 0.14, height: 1.18 },
  components: [
    { id: 'handle', label: '伸缩长杆', defaultColor: '#cfd8dc' },
    { id: 'head', label: '平板夹头与握把', defaultColor: '#37474f' },
    { id: 'cloth', label: '超细纤维拖布', defaultColor: '#e0f2f1' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const clothH = 0.026;
    const plateH = 0.018;
    const poleD = 0.024;

    // 1. 底部厚实超细纤维拖布块
    boxComponent(registry, item, mopFurniture, 'cloth', {
      width: w, height: clothH, depth: d
    }, { position: { x: 0, y: clothH / 2, z: 0 } }, { parent: node });

    // 拖布底部边缘绒毛微凸层
    boxComponent(registry, item, mopFurniture, 'cloth', {
      width: w * 1.04, height: clothH * 0.45, depth: d * 1.04
    }, { position: { x: 0, y: clothH * 0.225, z: 0 } }, { parent: node });

    // 2. 平板压夹板与万向转向关节
    boxComponent(registry, item, mopFurniture, 'head', {
      width: w * 0.92, height: plateH, depth: d * 0.84
    }, { position: { x: 0, y: clothH + plateH / 2, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, mopFurniture, 'head', {
      diameterTop: 0.036, diameterBottom: 0.044, height: 0.045, tessellation: 14
    }, { position: { x: 0, y: clothH + plateH + 0.022, z: 0 } }, { parent: node });

    // 3. 两段式不锈钢伸缩长杆 + 中部锁紧卡环 + 顶部防滑握把
    const poleStart = clothH + plateH + 0.04;
    const gripH = Math.min(0.14, h * 0.12);
    const poleH = Math.max(0.3, h - poleStart - gripH);
    const lowerH = poleH * 0.54;
    const upperH = poleH * 0.46;

    cylinderComponent(registry, item, mopFurniture, 'handle', {
      diameterTop: poleD, diameterBottom: poleD, height: lowerH, tessellation: 14
    }, { position: { x: 0, y: poleStart + lowerH / 2, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, mopFurniture, 'head', {
      diameterTop: poleD * 1.35, diameterBottom: poleD * 1.35, height: 0.038, tessellation: 14
    }, { position: { x: 0, y: poleStart + lowerH, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, mopFurniture, 'handle', {
      diameterTop: poleD * 0.88, diameterBottom: poleD * 0.88, height: upperH, tessellation: 14
    }, { position: { x: 0, y: poleStart + lowerH + upperH / 2, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, mopFurniture, 'head', {
      diameterTop: poleD * 1.3, diameterBottom: poleD * 1.24, height: gripH, tessellation: 14
    }, { position: { x: 0, y: poleStart + poleH + gripH / 2, z: 0 } }, { parent: node });
  }
};

/**
 * 扫帚 (Traditional Straw Broom)
 */
export const strawBroomFurniture = {
  type: 'straw_broom',
  name: '扫帚',
  unit: 'm',
  defaultSize: { width: 0.34, depth: 0.1, height: 1.12 },
  components: [
    { id: 'handle', label: '竹木长柄', defaultColor: '#a1887f' },
    { id: 'straw', label: '草编帚穗', defaultColor: '#d4a756' },
    { id: 'binding', label: '扎绳箍带', defaultColor: '#c62828' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = Math.max(0.045, size.depth);
    const h = size.height;
    const fanH = Math.min(0.36, h * 0.34);
    const neckY = fanH;

    // 1. 扇形展开的多束草穗扫头
    const bundles = [
      { x: 0, tilt: 0, bw: w * 0.24, bh: fanH },
      { x: -w * 0.16, tilt: -0.18, bw: w * 0.2, bh: fanH * 0.98 },
      { x: w * 0.16, tilt: 0.18, bw: w * 0.2, bh: fanH * 0.98 },
      { x: -w * 0.29, tilt: -0.34, bw: w * 0.17, bh: fanH * 0.92 },
      { x: w * 0.29, tilt: 0.34, bw: w * 0.17, bh: fanH * 0.92 }
    ];
    bundles.forEach((b) => {
      boxComponent(registry, item, strawBroomFurniture, 'straw', {
        width: b.bw, height: b.bh, depth: d * 0.52
      }, {
        position: { x: b.x * 0.62, y: b.bh / 2, z: 0 },
        rotation: { x: 0, y: 0, z: b.tilt }
      }, { parent: node });
    });

    // 帚肩收束锥体（衔接竹柄与草穗）
    cylinderComponent(registry, item, strawBroomFurniture, 'straw', {
      diameterTop: 0.044, diameterBottom: d * 0.9, height: fanH * 0.32, tessellation: 14
    }, { position: { x: 0, y: neckY + fanH * 0.1, z: 0 } }, { parent: node });

    // 2. 三道经典红色扎绳箍带
    [
      { y: fanH * 0.62, rw: w * 0.56, rd: d * 0.62 },
      { y: fanH * 0.82, rw: w * 0.38, rd: d * 0.68 },
      { y: neckY + fanH * 0.18, rw: 0.056, rd: 0.056 }
    ].forEach((band) => {
      boxComponent(registry, item, strawBroomFurniture, 'binding', {
        width: band.rw, height: 0.016, depth: band.rd
      }, { position: { x: 0, y: band.y, z: 0 } }, { parent: node });
    });

    // 3. 天然竹木长柄
    const handleStart = neckY + fanH * 0.2;
    const handleH = Math.max(0.3, h - handleStart);
    cylinderComponent(registry, item, strawBroomFurniture, 'handle', {
      diameterTop: 0.025, diameterBottom: 0.03, height: handleH, tessellation: 14
    }, { position: { x: 0, y: handleStart + handleH / 2, z: 0 } }, { parent: node });
  }
};

/**
 * 簸箕 (Standing Dustpan)
 */
export const dustpanFurniture = {
  type: 'dustpan',
  name: '簸箕',
  unit: 'm',
  defaultSize: { width: 0.28, depth: 0.24, height: 0.86 },
  components: [
    { id: 'scoop', label: '撮斗主体', defaultColor: '#eceff1' },
    { id: 'lip', label: '软胶刮边与握把', defaultColor: '#455a64' },
    { id: 'handle', label: '簸箕长杆', defaultColor: '#cfd8dc' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const wallT = 0.012;
    const scoopH = Math.min(0.11, h * 0.14);

    // 1. 撮斗底板与前端贴地黑色软胶条
    boxComponent(registry, item, dustpanFurniture, 'scoop', {
      width: w, height: wallT, depth: d * 0.86
    }, { position: { x: 0, y: wallT / 2, z: -d * 0.07 } }, { parent: node });

    boxComponent(registry, item, dustpanFurniture, 'lip', {
      width: w * 1.01, height: 0.006, depth: d * 0.16
    }, { position: { x: 0, y: 0.003, z: d / 2 - d * 0.08 } }, { parent: node });

    // 2. 左右侧围板 + 后部高背板 + 顶部防风半顶盖
    [-1, 1].forEach((side) => {
      boxComponent(registry, item, dustpanFurniture, 'scoop', {
        width: wallT, height: scoopH, depth: d * 0.78
      }, { position: { x: side * (w / 2 - wallT / 2), y: scoopH / 2, z: -d * 0.11 } }, { parent: node });
    });

    boxComponent(registry, item, dustpanFurniture, 'scoop', {
      width: w, height: scoopH, depth: wallT
    }, { position: { x: 0, y: scoopH / 2, z: -d / 2 + wallT / 2 } }, { parent: node });

    // 防风半顶盖 + 梳毛齿条
    boxComponent(registry, item, dustpanFurniture, 'scoop', {
      width: w, height: wallT, depth: d * 0.36
    }, { position: { x: 0, y: scoopH - wallT / 2, z: -d / 2 + d * 0.18 } }, { parent: node });

    boxComponent(registry, item, dustpanFurniture, 'lip', {
      width: w * 0.88, height: 0.014, depth: 0.012
    }, { position: { x: 0, y: scoopH + 0.006, z: -d / 2 + d * 0.36 } }, { parent: node });

    // 3. 后部转轴立杆与顶部防滑握柄
    const poleZ = -d / 2 + 0.025;
    const gripH = Math.min(0.11, h * 0.13);
    const poleH = Math.max(0.3, h - scoopH - gripH);
    cylinderComponent(registry, item, dustpanFurniture, 'handle', {
      diameterTop: 0.02, diameterBottom: 0.02, height: poleH, tessellation: 14
    }, { position: { x: 0, y: scoopH + poleH / 2, z: poleZ } }, { parent: node });

    cylinderComponent(registry, item, dustpanFurniture, 'lip', {
      diameterTop: 0.028, diameterBottom: 0.026, height: gripH, tessellation: 14
    }, { position: { x: 0, y: scoopH + poleH + gripH / 2, z: poleZ } }, { parent: node });
  }
};
