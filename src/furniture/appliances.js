import { TransformNode } from '@babylonjs/core';
import { boxComponent, cylinderComponent, sphereComponent } from './_helpers.js';

export const washingMachineFurniture = {
  type: 'washing_machine',
  name: '洗衣机',
  unit: 'm',
  defaultSize: { width: 0.65, depth: 0.65, height: 0.85 },
  components: [
    { id: 'body', label: '机身', defaultColor: '#e9ecf0' },
    { id: 'glass', label: '舱门视窗', defaultColor: '#434f5c' },
    { id: 'panel', label: '控制屏', defaultColor: '#1d2024' }
  ],
  build(registry, item, node, size) {
    // 1. 机身 (Body)
    boxComponent(registry, item, washingMachineFurniture, 'body', {
      width: size.width, height: size.height, depth: size.depth
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });

    // 2. 舱门玻璃视窗 (Glass Drum Window)
    cylinderComponent(registry, item, washingMachineFurniture, 'glass', {
      diameterTop: size.width * 0.62, diameterBottom: size.width * 0.62, height: 0.016, tessellation: 20
    }, {
      position: { x: 0, y: size.height * 0.46, z: size.depth / 2 + 0.008 }
    }, { parent: node });
    const glassMesh = node.getChildren().find(child => child.name.includes('glass'));
    if (glassMesh) {
      glassMesh.rotation.x = Math.PI * 0.5;
    }

    // 3. 上部横条液晶显示面板 (LED Panel)
    boxComponent(registry, item, washingMachineFurniture, 'panel', {
      width: size.width * 0.88, height: size.height * 0.12, depth: 0.01
    }, { position: { x: 0, y: size.height * 0.88, z: size.depth / 2 + 0.005 } }, { parent: node });
  }
};

export const hairDryerFurniture = {
  type: 'hair_dryer',
  name: '吹风机',
  unit: 'm',
  defaultSize: { width: 0.22, depth: 0.09, height: 0.24 },
  components: [
    { id: 'body', label: '风筒', defaultColor: '#d81b60' },
    { id: 'handle', label: '手柄', defaultColor: '#263238' },
    { id: 'nozzle', label: '风嘴与开关', defaultColor: '#455a64' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const barrelD = Math.min(d * 0.88, h * 0.34);
    const barrelY = h - barrelD * 0.56;
    const barrelLen = w * 0.56;

    // 1. 底部防滑底座环 + 微微后倾的人体工学圆柱手柄
    const handleH = Math.max(0.08, barrelY - barrelD * 0.22);
    const handleD = Math.min(barrelD * 0.46, 0.038);
    cylinderComponent(registry, item, hairDryerFurniture, 'nozzle', {
      diameterTop: handleD * 1.15, diameterBottom: handleD * 1.2, height: 0.014, tessellation: 18
    }, { position: { x: -w * 0.07, y: 0.007, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, hairDryerFurniture, 'handle', {
      diameterTop: handleD * 0.94, diameterBottom: handleD, height: handleH, tessellation: 18
    }, {
      position: { x: -w * 0.04, y: handleH / 2 + 0.006, z: 0 },
      rotation: { x: 0, y: 0, z: -0.14 }
    }, { parent: node });

    // 手柄前侧风速/温控拨动按键
    boxComponent(registry, item, hairDryerFurniture, 'nozzle', {
      width: 0.012, height: handleH * 0.22, depth: handleD * 0.42
    }, {
      position: { x: -w * 0.04 + handleD * 0.48, y: handleH * 0.64, z: 0 },
      rotation: { x: 0, y: 0, z: -0.14 }
    }, { parent: node });

    // 2. 高速短风筒主体 + 尾部进风金属滤网盖
    cylinderComponent(registry, item, hairDryerFurniture, 'body', {
      diameterTop: barrelD * 0.94, diameterBottom: barrelD, height: barrelLen, tessellation: 24
    }, {
      position: { x: -w * 0.02, y: barrelY, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    cylinderComponent(registry, item, hairDryerFurniture, 'nozzle', {
      diameterTop: barrelD * 0.92, diameterBottom: barrelD * 0.86, height: 0.014, tessellation: 24
    }, {
      position: { x: -w * 0.02 - barrelLen / 2 - 0.006, y: barrelY, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    // 3. 磁吸集风扁嘴（前段收扁）
    const nozzleX = -w * 0.02 + barrelLen / 2;
    const nozzleLen = w * 0.26;
    cylinderComponent(registry, item, hairDryerFurniture, 'nozzle', {
      diameterTop: barrelD * 0.82, diameterBottom: barrelD * 0.94, height: nozzleLen * 0.45, tessellation: 20
    }, {
      position: { x: nozzleX + nozzleLen * 0.22, y: barrelY, z: 0 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    boxComponent(registry, item, hairDryerFurniture, 'nozzle', {
      width: nozzleLen * 0.65, height: barrelD * 0.84, depth: barrelD * 0.36
    }, { position: { x: nozzleX + nozzleLen * 0.72, y: barrelY, z: 0 } }, { parent: node });
  }
};

export const tvFurniture = {
  type: 'tv',
  name: '电视机',
  unit: 'm',
  defaultSize: { width: 1.2, depth: 0.25, height: 0.75 },
  components: [
    { id: 'body', label: '机身', defaultColor: '#1c1d1f' },
    { id: 'screen', label: '屏幕', defaultColor: '#2d3033' },
    { id: 'stand', label: '支架底座', defaultColor: '#cfd4d9' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, tvFurniture, 'stand', {
      width: size.width * 0.4, height: 0.015, depth: size.depth
    }, { position: { x: 0, y: 0.0075, z: 0 } }, { parent: node });

    boxComponent(registry, item, tvFurniture, 'stand', {
      width: size.width * 0.08, height: size.height * 0.15, depth: 0.03
    }, { position: { x: 0, y: size.height * 0.08, z: 0 } }, { parent: node });

    boxComponent(registry, item, tvFurniture, 'body', {
      width: size.width, height: size.height * 0.85, depth: 0.04
    }, { position: { x: 0, y: size.height * 0.575, z: 0 } }, { parent: node });

    boxComponent(registry, item, tvFurniture, 'screen', {
      width: size.width * 0.96, height: size.height * 0.8, depth: 0.01
    }, { position: { x: 0, y: size.height * 0.575, z: 0.021 } }, { parent: node });
  }
};

export const computerFurniture = {
  type: 'computer',
  name: '电脑',
  unit: 'm',
  defaultSize: { width: 0.6, depth: 0.2, height: 0.45 },
  components: [
    { id: 'body', label: '机身支架', defaultColor: '#e3e8eb' },
    { id: 'screen', label: '显示屏', defaultColor: '#1e2530' },
    { id: 'keyboard', label: '键盘', defaultColor: '#282c34' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, computerFurniture, 'body', {
      width: size.width * 0.3, height: 0.008, depth: size.depth * 0.5
    }, { position: { x: 0, y: 0.004, z: 0 } }, { parent: node });

    const pole = boxComponent(registry, item, computerFurniture, 'body', {
      width: size.width * 0.1, height: size.height * 0.45, depth: 0.02
    }, { position: { x: 0, y: size.height * 0.22, z: -size.depth * 0.08 } }, { parent: node });
    pole.rotation.x = -Math.PI * 0.08;

    boxComponent(registry, item, computerFurniture, 'body', {
      width: size.width, height: size.height * 0.65, depth: 0.03
    }, { position: { x: 0, y: size.height * 0.65, z: 0 } }, { parent: node });

    boxComponent(registry, item, computerFurniture, 'screen', {
      width: size.width * 0.95, height: size.height * 0.6, depth: 0.006
    }, { position: { x: 0, y: size.height * 0.65, z: 0.013 } }, { parent: node });

    boxComponent(registry, item, computerFurniture, 'keyboard', {
      width: size.width * 0.65, height: 0.01, depth: size.depth * 0.35
    }, { position: { x: 0, y: 0.005, z: size.depth * 0.3 } }, { parent: node });
  }
};

export const projectorFurniture = {
  type: 'projector',
  name: '投影仪',
  unit: 'm',
  defaultSize: { width: 0.25, depth: 0.25, height: 0.1 },
  components: [
    { id: 'body', label: '机身', defaultColor: '#f5f5f5' },
    { id: 'lens', label: '镜头镜片', defaultColor: '#1e88e5' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, projectorFurniture, 'body', {
      width: size.width, height: size.height, depth: size.depth
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, projectorFurniture, 'lens', {
      diameterTop: size.height * 0.5, diameterBottom: size.height * 0.5, height: 0.015
    }, { position: { x: size.width * 0.25, y: size.height / 2, z: size.depth / 2 + 0.005 } }, { parent: node });

    const meshes = node.getChildren();
    meshes.forEach(m => {
      if (m.name.includes('lens')) {
        m.rotation.x = Math.PI * 0.5;
      }
    });
  }
};

export const gameConsoleFurniture = {
  type: 'game_console',
  name: '游戏主机',
  unit: 'm',
  defaultSize: { width: 0.3, depth: 0.25, height: 0.2 },
  components: [
    { id: 'console', label: '主机', defaultColor: '#fafafa' },
    { id: 'accent', label: '装饰光条', defaultColor: '#2979ff' },
    { id: 'controller', label: '手柄', defaultColor: '#212121' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, gameConsoleFurniture, 'console', {
      width: size.width * 0.24, height: size.height, depth: size.depth
    }, { position: { x: -size.width * 0.2, y: size.height / 2, z: 0 } }, { parent: node });

    boxComponent(registry, item, gameConsoleFurniture, 'accent', {
      width: size.width * 0.02, height: size.height * 0.9, depth: size.depth * 0.96
    }, { position: { x: -size.width * 0.2, y: size.height / 2, z: size.depth * 0.03 } }, { parent: node });

    boxComponent(registry, item, gameConsoleFurniture, 'controller', {
      width: size.width * 0.4, height: 0.015, depth: size.depth * 0.35
    }, { position: { x: size.width * 0.25, y: 0.0075, z: size.depth * 0.1 } }, { parent: node });
  }
};

export const smartSpeakerFurniture = {
  type: 'smart_speaker',
  name: '智能音箱',
  unit: 'm',
  defaultSize: { width: 0.13, depth: 0.13, height: 0.2 },
  components: [
    { id: 'body', label: '网布机身', defaultColor: '#37474f' },
    { id: 'top', label: '触控顶盖', defaultColor: '#cfd8dc' }
  ],
  build(registry, item, node, size) {
    cylinderComponent(registry, item, smartSpeakerFurniture, 'body', {
      diameterTop: size.width, diameterBottom: size.width, height: size.height * 0.92
    }, { position: { x: 0, y: size.height * 0.46, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, smartSpeakerFurniture, 'top', {
      diameterTop: size.width * 0.98, diameterBottom: size.width * 0.98, height: size.height * 0.08
    }, { position: { x: 0, y: size.height * 0.96, z: 0 } }, { parent: node });
  }
};

export const electricFanFurniture = {
  type: 'electric_fan',
  name: '电风扇',
  unit: 'm',
  defaultSize: { width: 0.4, depth: 0.4, height: 1.05 },
  components: [
    { id: 'base', label: '底座', defaultColor: '#004d40' },
    { id: 'pole', label: '中立柱', defaultColor: '#b2dfdb' },
    { id: 'blade', label: '扇叶护罩', defaultColor: '#00796b' }
  ],
  build(registry, item, node, size) {
    cylinderComponent(registry, item, electricFanFurniture, 'base', {
      diameterTop: size.width * 0.7, diameterBottom: size.width * 0.8, height: size.height * 0.05
    }, { position: { x: 0, y: size.height * 0.025, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, electricFanFurniture, 'pole', {
      diameterTop: 0.025, diameterBottom: 0.025, height: size.height * 0.65
    }, { position: { x: 0, y: size.height * 0.35, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, electricFanFurniture, 'blade', {
      diameterTop: size.width * 0.95, diameterBottom: size.width * 0.95, height: size.depth * 0.28
    }, { position: { x: 0, y: size.height * 0.76, z: 0 } }, { parent: node });

    const meshes = node.getChildren();
    meshes.forEach(m => {
      if (m.name.includes('blade')) {
        m.rotation.x = Math.PI * 0.5;
      }
    });
  }
};

export const aromaDiffuserFurniture = {
  type: 'aroma_diffuser',
  name: '香薰机',
  unit: 'm',
  defaultSize: { width: 0.15, depth: 0.15, height: 0.2 },
  components: [
    { id: 'body', label: 'PP磨砂壳', defaultColor: '#fcfcfc' },
    { id: 'base', label: '原木底环', defaultColor: '#bcaaa4' }
  ],
  build(registry, item, node, size) {
    cylinderComponent(registry, item, aromaDiffuserFurniture, 'base', {
      diameterTop: size.width, diameterBottom: size.width, height: size.height * 0.12
    }, { position: { x: 0, y: size.height * 0.06, z: 0 } }, { parent: node });

    cylinderComponent(registry, item, aromaDiffuserFurniture, 'body', {
      diameterTop: size.width * 0.82, diameterBottom: size.width, height: size.height * 0.88
    }, { position: { x: 0, y: size.height * 0.56, z: 0 } }, { parent: node });
  }
};

export const vintageRecordPlayerFurniture = {
  type: 'vintage_record_player',
  name: '唱片机',
  unit: 'm',
  defaultSize: { width: 0.5, depth: 0.4, height: 0.25 },
  components: [
    { id: 'cabinet', label: '胡桃木机箱', defaultColor: '#6d4328' },
    { id: 'platter', label: '唱盘', defaultColor: '#252525' },
    { id: 'record', label: '黑胶唱片', defaultColor: '#111111' },
    { id: 'label', label: '唱片标签', defaultColor: '#d88c62' },
    { id: 'tonearm', label: '唱臂', defaultColor: '#d8c6a1' },
    { id: 'accent', label: '电源指示灯', defaultColor: '#f7c873' }
  ],
  build(registry, item, node, size) {
    const baseH = size.height * 0.42;
    boxComponent(registry, item, vintageRecordPlayerFurniture, 'cabinet', {
      width: size.width, height: baseH, depth: size.depth
    }, { position: { x: 0, y: baseH / 2, z: 0 } }, { parent: node });
    boxComponent(registry, item, vintageRecordPlayerFurniture, 'cabinet', {
      width: size.width * 0.96, height: size.height * 0.5, depth: 0.025
    }, { position: { x: 0, y: baseH + size.height * 0.25, z: -size.depth * 0.46 } }, { parent: node });
    cylinderComponent(registry, item, vintageRecordPlayerFurniture, 'platter', {
      diameterTop: size.depth * 0.72, diameterBottom: size.depth * 0.72, height: size.height * 0.035, tessellation: 32
    }, { position: { x: -size.width * 0.09, y: baseH + size.height * 0.025, z: 0 } }, { parent: node });

    const recordGroup = new TransformNode(`${item.id}_turntable`, registry.scene);
    recordGroup.parent = node;
    recordGroup.position.set(-size.width * 0.09, baseH + size.height * 0.05, 0);
    recordGroup.metadata = { powerMotionId: 'turntable' };
    cylinderComponent(registry, item, vintageRecordPlayerFurniture, 'record', {
      diameterTop: size.depth * 0.65, diameterBottom: size.depth * 0.65, height: size.height * 0.018, tessellation: 32
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: recordGroup });
    cylinderComponent(registry, item, vintageRecordPlayerFurniture, 'label', {
      diameterTop: size.depth * 0.19, diameterBottom: size.depth * 0.19, height: size.height * 0.022, tessellation: 24
    }, { position: { x: 0, y: size.height * 0.012, z: 0 } }, { parent: recordGroup });
    boxComponent(registry, item, vintageRecordPlayerFurniture, 'label', {
      width: size.depth * 0.035, height: size.height * 0.01, depth: size.depth * 0.035
    }, { position: { x: size.depth * 0.19, y: size.height * 0.024, z: 0 } }, { parent: recordGroup });

    const tonearm = cylinderComponent(registry, item, vintageRecordPlayerFurniture, 'tonearm', {
      diameterTop: 0.018, diameterBottom: 0.018, height: size.depth * 0.55, tessellation: 10
    }, { position: { x: size.width * 0.31, y: baseH + size.height * 0.1, z: 0 } }, { parent: node });
    tonearm.rotation.z = Math.PI * 0.38;
    sphereComponent(registry, item, vintageRecordPlayerFurniture, 'accent', {
      diameter: Math.max(0.018, size.width * 0.025), segments: 12
    }, { position: { x: size.width * 0.4, y: baseH * 0.55, z: size.depth * 0.505 } }, { parent: node });
  }
};

export const stereoSpeakerFurniture = {
  type: 'stereo_speaker',
  name: '音响',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.3, height: 0.7 },
  components: [
    { id: 'cabinet', label: '木质箱体', defaultColor: '#75482e' },
    { id: 'grille', label: '织物网罩', defaultColor: '#393735' },
    { id: 'woofer', label: '低音单元', defaultColor: '#202326' },
    { id: 'tweeter', label: '高音单元', defaultColor: '#d2b48c' },
    { id: 'accent', label: '电源指示灯', defaultColor: '#77ddaa' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, stereoSpeakerFurniture, 'cabinet', {
      width: size.width, height: size.height, depth: size.depth
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });
    boxComponent(registry, item, stereoSpeakerFurniture, 'grille', {
      width: size.width * 0.88, height: size.height * 0.88, depth: size.depth * 0.04
    }, { position: { x: 0, y: size.height * 0.5, z: size.depth * 0.52 } }, { parent: node });
    const woofer = cylinderComponent(registry, item, stereoSpeakerFurniture, 'woofer', {
      diameterTop: size.width * 0.62, diameterBottom: size.width * 0.62, height: size.depth * 0.055, tessellation: 32
    }, { position: { x: 0, y: size.height * 0.37, z: size.depth * 0.55 } }, { parent: node });
    woofer.rotation.x = Math.PI * 0.5;
    const tweeter = cylinderComponent(registry, item, stereoSpeakerFurniture, 'tweeter', {
      diameterTop: size.width * 0.25, diameterBottom: size.width * 0.25, height: size.depth * 0.055, tessellation: 24
    }, { position: { x: 0, y: size.height * 0.75, z: size.depth * 0.55 } }, { parent: node });
    tweeter.rotation.x = Math.PI * 0.5;
    sphereComponent(registry, item, stereoSpeakerFurniture, 'accent', {
      diameter: Math.max(0.018, size.width * 0.035), segments: 12
    }, { position: { x: size.width * 0.36, y: size.height * 0.12, z: size.depth * 0.57 } }, { parent: node });
  }
};

export const airConditionerWallFurniture = {
  type: 'air_conditioner_wall',
  name: '挂式空调',
  unit: 'm',
  defaultSize: { width: 0.8, depth: 0.2, height: 0.25 },
  placeType: 'wall',
  components: [
    { id: 'body', label: '机身', defaultColor: '#f5f5f5' },
    { id: 'vent', label: '导风板', defaultColor: '#cfd8dc' },
    { id: 'display', label: '温度显示屏', defaultColor: '#81d4fa' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, airConditionerWallFurniture, 'body', {
      width: size.width, height: size.height, depth: size.depth
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });

    boxComponent(registry, item, airConditionerWallFurniture, 'vent', {
      width: size.width * 0.9, height: size.height * 0.12, depth: size.depth * 0.2
    }, { position: { x: 0, y: size.height * 0.1, z: size.depth / 2 - size.depth * 0.1 } }, { parent: node });

    boxComponent(registry, item, airConditionerWallFurniture, 'display', {
      width: size.width * 0.12, height: size.height * 0.18, depth: 0.01
    }, { position: { x: size.width * 0.3, y: size.height * 0.5, z: size.depth / 2 + 0.005 } }, { parent: node });
  }
};


export const airConditionerFloorFurniture = {
  type: 'air_conditioner_floor',
  name: '立式空调',
  unit: 'm',
  defaultSize: { width: 0.35, depth: 0.35, height: 1.75 },
  components: [
    { id: 'body', label: '机身', defaultColor: '#f8f9fa' },
    { id: 'vent', label: '出风栅格', defaultColor: '#37474f' },
    { id: 'display', label: '操作面板', defaultColor: '#263238' }
  ],
  build(registry, item, node, size) {
    boxComponent(registry, item, airConditionerFloorFurniture, 'body', {
      width: size.width, height: size.height, depth: size.depth
    }, { position: { x: 0, y: size.height / 2, z: 0 } }, { parent: node });

    boxComponent(registry, item, airConditionerFloorFurniture, 'vent', {
      width: size.width * 0.72, height: size.height * 0.42, depth: 0.02
    }, { position: { x: 0, y: size.height * 0.68, z: size.depth / 2 + 0.01 } }, { parent: node });

    boxComponent(registry, item, airConditionerFloorFurniture, 'display', {
      width: size.width * 0.38, height: size.height * 0.12, depth: 0.015
    }, { position: { x: 0, y: size.height * 0.42, z: size.depth / 2 + 0.008 } }, { parent: node });
  }
};

export const vendingMachineFurniture = {
  type: 'vending_machine',
  name: '自动贩卖机',
  unit: 'm',
  defaultSize: { width: 0.9, depth: 0.75, height: 1.85 },
  isSwitchable: true,
  components: [
    { id: 'body', label: '红色机身', defaultColor: '#d32f2f' },
    { id: 'glassDisplay', label: '发光饮品橱窗', defaultColor: '#80deea' },
    { id: 'selectionButtons', label: '按键与投币口', defaultColor: '#ffeb3b' },
    { id: 'pickupSlot', label: '取物口', defaultColor: '#212121' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const h = size.height;
    const d = size.depth;

    // 1. 机身外壳 (Main Red Metal Body)
    boxComponent(registry, item, vendingMachineFurniture, 'body', {
      width: w, height: h, depth: d
    }, { position: { x: 0, y: h / 2, z: 0 } }, { parent: node });

    // 2. 发光饮料橱窗 (Glass Window Display)
    const glassW = w * 0.65;
    const glassH = h * 0.52;
    boxComponent(registry, item, vendingMachineFurniture, 'glassDisplay', {
      width: glassW, height: glassH, depth: 0.04
    }, { position: { x: -w * 0.1, y: h * 0.62, z: d / 2 + 0.01 } }, { parent: node });

    // 3. 内部展示货架 (Internal Shelves)
    for (let i = 0; i < 3; i++) {
      const shelfY = h * 0.42 + i * (glassH / 3);
      boxComponent(registry, item, vendingMachineFurniture, 'selectionButtons', {
        width: glassW * 0.9, height: 0.015, depth: 0.02
      }, { position: { x: -w * 0.1, y: shelfY, z: d / 2 + 0.015 } }, { parent: node });
    }

    // 4. 选择按键 Panel & 投币口 (Selection Buttons & Coin Slot)
    boxComponent(registry, item, vendingMachineFurniture, 'selectionButtons', {
      width: w * 0.18, height: glassH * 0.8, depth: 0.03
    }, { position: { x: w * 0.35, y: h * 0.62, z: d / 2 + 0.01 } }, { parent: node });

    boxComponent(registry, item, vendingMachineFurniture, 'pickupSlot', {
      width: w * 0.12, height: 0.06, depth: 0.035
    }, { position: { x: w * 0.35, y: h * 0.38, z: d / 2 + 0.015 } }, { parent: node });

    // 5. 底部取物口 (Delivery / Pickup Slot)
    boxComponent(registry, item, vendingMachineFurniture, 'pickupSlot', {
      width: w * 0.75, height: h * 0.16, depth: 0.05
    }, { position: { x: 0, y: h * 0.15, z: d / 2 + 0.01 } }, { parent: node });
  }
};

/**
 * 波轮洗衣机（上掀盖式，支持开盖/合盖与电源开关）
 */
export const topLoadWashingMachineFurniture = {
  type: 'top_load_washing_machine',
  name: '波轮洗衣机',
  unit: 'm',
  lidControllable: true,
  defaultSize: { width: 0.56, depth: 0.58, height: 0.92 },
  components: [
    { id: 'body', label: '机身外壳', defaultColor: '#eef1f5' },
    { id: 'lid', label: '透明视窗翻盖', defaultColor: '#90a4ae' },
    { id: 'panel', label: '控制面板', defaultColor: '#263238' },
    { id: 'drum', label: '不锈钢内桶', defaultColor: '#b0bec5' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const footH = 0.025;
    const panelBackH = h * 0.08;
    const rimY = h - panelBackH;
    const lowerSolidH = (rimY - footH) * 0.56;
    const upperWallH = (rimY - footH) - lowerSolidH;
    const wallT = Math.max(0.035, Math.min(w, d) * 0.09);

    // 1. 底部防震脚垫
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        cylinderComponent(registry, item, topLoadWashingMachineFurniture, 'panel', {
          diameterTop: 0.04, diameterBottom: 0.045, height: footH, tessellation: 12
        }, { position: { x: sx * (w * 0.4), y: footH / 2, z: sz * (d * 0.4) } }, { parent: node });
      });
    });

    // 2. 机身下半部实体
    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: w, height: lowerSolidH, depth: d
    }, { position: { x: 0, y: footH + lowerSolidH / 2, z: 0 } }, { parent: node });

    // 3. 机身上半部四周壳壁（围合出顶部洗衣桶凹槽）
    const upperMidY = footH + lowerSolidH + upperWallH / 2;
    const backPanelD = d * 0.22;
    const tubD = d - backPanelD;
    const tubCenterZ = backPanelD / 2;

    // 后部控制区立背
    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: w, height: upperWallH + panelBackH, depth: backPanelD
    }, { position: { x: 0, y: footH + lowerSolidH + (upperWallH + panelBackH) / 2, z: -d / 2 + backPanelD / 2 } }, { parent: node });

    // 左壁、右壁、前壁
    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: wallT, height: upperWallH, depth: tubD
    }, { position: { x: -w / 2 + wallT / 2, y: upperMidY, z: tubCenterZ } }, { parent: node });

    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: wallT, height: upperWallH, depth: tubD
    }, { position: { x: w / 2 - wallT / 2, y: upperMidY, z: tubCenterZ } }, { parent: node });

    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: Math.max(0.02, w - 2 * wallT), height: upperWallH, depth: wallT
    }, { position: { x: 0, y: upperMidY, z: d / 2 - wallT / 2 } }, { parent: node });

    // 4. 内部不锈钢波轮内桶与波轮盘（开盖可见）
    const drumD = Math.min(w - 2 * wallT - 0.02, tubD - wallT - 0.02);
    cylinderComponent(registry, item, topLoadWashingMachineFurniture, 'drum', {
      diameterTop: drumD, diameterBottom: drumD * 0.94, height: upperWallH * 0.82, tessellation: 24
    }, { position: { x: 0, y: footH + lowerSolidH + upperWallH * 0.41, z: tubCenterZ - wallT * 0.3 } }, { parent: node });

    // 波轮盘中心叶片凸起
    cylinderComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      diameterTop: drumD * 0.24, diameterBottom: drumD * 0.34, height: 0.02, tessellation: 12
    }, { position: { x: 0, y: footH + lowerSolidH + upperWallH * 0.83, z: tubCenterZ - wallT * 0.3 } }, { parent: node });

    // 5. 后部倾斜操控面板（通电时发光）
    boxComponent(registry, item, topLoadWashingMachineFurniture, 'panel', {
      width: w * 0.9, height: 0.024, depth: backPanelD * 0.72
    }, {
      position: { x: 0, y: h - 0.012, z: -d / 2 + backPanelD * 0.56 },
      rotation: { x: 0.24, y: 0, z: 0 }
    }, { parent: node });

    // 6. 顶部前掀式透明视窗翻盖（依据 item.lidOpen 绕后沿铰链掀开）
    const lidH = 0.024;
    const lidPivot = new TransformNode(`${item.id}_lid_pivot`, registry.scene);
    lidPivot.parent = node;
    lidPivot.position.set(0, rimY, -d / 2 + backPanelD);
    if (item.lidOpen === true) {
      lidPivot.rotation.x = -Math.PI * 0.43;
    }

    // 翻盖边框
    const lidFrameW = 0.04;
    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: w * 0.98, height: lidH, depth: lidFrameW
    }, { position: { x: 0, y: lidH / 2, z: lidFrameW / 2 } }, { parent: lidPivot });

    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: w * 0.98, height: lidH, depth: lidFrameW
    }, { position: { x: 0, y: lidH / 2, z: tubD - lidFrameW / 2 } }, { parent: lidPivot });

    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: lidFrameW, height: lidH, depth: Math.max(0.02, tubD - 2 * lidFrameW)
    }, { position: { x: -w * 0.49 + lidFrameW / 2, y: lidH / 2, z: tubD / 2 } }, { parent: lidPivot });

    boxComponent(registry, item, topLoadWashingMachineFurniture, 'body', {
      width: lidFrameW, height: lidH, depth: Math.max(0.02, tubD - 2 * lidFrameW)
    }, { position: { x: w * 0.49 - lidFrameW / 2, y: lidH / 2, z: tubD / 2 } }, { parent: lidPivot });

    // 翻盖中央深色视窗面板
    boxComponent(registry, item, topLoadWashingMachineFurniture, 'lid', {
      width: Math.max(0.02, w * 0.98 - 2 * lidFrameW),
      height: lidH * 0.65,
      depth: Math.max(0.02, tubD - 2 * lidFrameW)
    }, { position: { x: 0, y: lidH * 0.5, z: tubD / 2 } }, { parent: lidPivot });
  }
};

/**
 * 笔记本电脑 (Laptop)
 */
export const laptopFurniture = {
  type: 'laptop',
  name: '笔记本电脑',
  unit: 'm',
  defaultSize: { width: 0.34, depth: 0.24, height: 0.22 },
  components: [
    { id: 'body', label: '铝合金机身', defaultColor: '#dce1e7' },
    { id: 'screen', label: '显示屏', defaultColor: '#1e2736' },
    { id: 'keyboard', label: '键盘与触控板', defaultColor: '#2c313a' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const baseH = Math.min(0.014, h * 0.08);

    // 1. 超薄底座
    boxComponent(registry, item, laptopFurniture, 'body', {
      width: w, height: baseH, depth: d
    }, { position: { x: 0, y: baseH / 2, z: 0 } }, { parent: node });

    // 2. 内嵌深色键盘区与触控板
    boxComponent(registry, item, laptopFurniture, 'keyboard', {
      width: w * 0.86, height: 0.003, depth: d * 0.46
    }, { position: { x: 0, y: baseH + 0.0015, z: -d * 0.14 } }, { parent: node });

    boxComponent(registry, item, laptopFurniture, 'keyboard', {
      width: w * 0.32, height: 0.002, depth: d * 0.28
    }, { position: { x: 0, y: baseH + 0.001, z: d * 0.28 } }, { parent: node });

    // 3. 后端转轴铰链
    const hingeZ = -d / 2 + 0.012;
    cylinderComponent(registry, item, laptopFurniture, 'keyboard', {
      diameterTop: baseH * 0.85, diameterBottom: baseH * 0.85, height: w * 0.72, tessellation: 14
    }, {
      position: { x: 0, y: baseH, z: hingeZ },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    // 4. 微仰展开约 108° 的屏幕外壳与发光屏
    const screenH = Math.max(0.12, h - baseH);
    const screenT = Math.min(0.009, baseH * 0.65);
    const lidPivot = new TransformNode(`${item.id}_screen_pivot`, registry.scene);
    lidPivot.parent = node;
    lidPivot.position.set(0, baseH, hingeZ);
    lidPivot.rotation.x = -0.3;

    boxComponent(registry, item, laptopFurniture, 'body', {
      width: w, height: screenH, depth: screenT
    }, { position: { x: 0, y: screenH / 2, z: 0 } }, { parent: lidPivot });

    boxComponent(registry, item, laptopFurniture, 'screen', {
      width: w * 0.93, height: screenH * 0.88, depth: 0.003
    }, { position: { x: 0, y: screenH * 0.51, z: screenT / 2 + 0.0015 } }, { parent: lidPivot });
  }
};

/**
 * 独立机械键盘 (Keyboard)
 */
export const keyboardFurniture = {
  type: 'keyboard',
  name: '键盘',
  unit: 'm',
  defaultSize: { width: 0.36, depth: 0.14, height: 0.035 },
  components: [
    { id: 'body', label: '键盘外壳', defaultColor: '#eceff1' },
    { id: 'keycaps', label: '主键帽', defaultColor: '#ffffff' },
    { id: 'accent', label: '强调键帽', defaultColor: '#4fc3f7' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const baseH = h * 0.55;
    const keyH = h * 0.36;

    // 带轻微人体工学倾角的倾斜承托组
    const tiltGroup = new TransformNode(`${item.id}_tilt`, registry.scene);
    tiltGroup.parent = node;
    tiltGroup.position.set(0, baseH * 0.55, 0);
    tiltGroup.rotation.x = 0.08;

    // 1. 键盘底座外壳
    boxComponent(registry, item, keyboardFurniture, 'body', {
      width: w, height: baseH, depth: d
    }, { position: { x: 0, y: 0, z: 0 } }, { parent: tiltGroup });

    // 2. 分排立体键帽阵列（5行，含 ESC/回车/空格/方向键撞色点缀）
    const innerW = w * 0.92;
    const innerD = d * 0.82;
    const rows = 5;
    const rowStepZ = innerD / rows;
    const keyD = rowStepZ * 0.78;
    const keyY = baseH / 2 + keyH / 2;

    for (let r = 0; r < rows; r++) {
      const kz = -innerD / 2 + rowStepZ * (r + 0.5);
      if (r === 0) {
        // 第一行：ESC(强调色) + F区/数字键条
        const escW = innerW * 0.08;
        boxComponent(registry, item, keyboardFurniture, 'accent', {
          width: escW, height: keyH, depth: keyD
        }, { position: { x: -innerW / 2 + escW / 2, y: keyY, z: kz } }, { parent: tiltGroup });

        boxComponent(registry, item, keyboardFurniture, 'keycaps', {
          width: innerW - escW - 0.01, height: keyH, depth: keyD
        }, { position: { x: escW / 2 + 0.005, y: keyY, z: kz } }, { parent: tiltGroup });
      } else if (r === 2) {
        // 中行：主键 + 强调色回车键
        const enterW = innerW * 0.14;
        boxComponent(registry, item, keyboardFurniture, 'keycaps', {
          width: innerW - enterW - 0.008, height: keyH, depth: keyD
        }, { position: { x: -(enterW + 0.008) / 2, y: keyY, z: kz } }, { parent: tiltGroup });

        boxComponent(registry, item, keyboardFurniture, 'accent', {
          width: enterW, height: keyH, depth: keyD
        }, { position: { x: innerW / 2 - enterW / 2, y: keyY, z: kz } }, { parent: tiltGroup });
      } else if (r === rows - 1) {
        // 最底行：左功能键 + 强调色空格键 + 右功能/方向键
        const spaceW = innerW * 0.42;
        const sideW = (innerW - spaceW - 0.016) / 2;
        boxComponent(registry, item, keyboardFurniture, 'keycaps', {
          width: sideW, height: keyH, depth: keyD
        }, { position: { x: -innerW / 2 + sideW / 2, y: keyY, z: kz } }, { parent: tiltGroup });

        boxComponent(registry, item, keyboardFurniture, 'accent', {
          width: spaceW, height: keyH, depth: keyD
        }, { position: { x: -innerW * 0.04, y: keyY, z: kz } }, { parent: tiltGroup });

        boxComponent(registry, item, keyboardFurniture, 'keycaps', {
          width: sideW, height: keyH, depth: keyD
        }, { position: { x: innerW / 2 - sideW / 2, y: keyY, z: kz } }, { parent: tiltGroup });
      } else {
        // 其余行：紧凑分区主键帽
        boxComponent(registry, item, keyboardFurniture, 'keycaps', {
          width: innerW * 0.78, height: keyH, depth: keyD
        }, { position: { x: -innerW * 0.11, y: keyY, z: kz } }, { parent: tiltGroup });

        boxComponent(registry, item, keyboardFurniture, 'keycaps', {
          width: innerW * 0.18, height: keyH, depth: keyD
        }, { position: { x: innerW * 0.41, y: keyY, z: kz } }, { parent: tiltGroup });
      }
    }
  }
};

/**
 * 无线鼠标 (Mouse)
 */
export const mouseFurniture = {
  type: 'mouse',
  name: '鼠标',
  unit: 'm',
  defaultSize: { width: 0.068, depth: 0.115, height: 0.04 },
  components: [
    { id: 'body', label: '鼠标机身', defaultColor: '#f5f6f8' },
    { id: 'scroll', label: '滚轮与底垫', defaultColor: '#37474f' },
    { id: 'accent', label: '指示光带', defaultColor: '#4fc3f7' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;

    // 1. 底部防滑底托
    const baseH = h * 0.24;
    cylinderComponent(registry, item, mouseFurniture, 'scroll', {
      diameterTop: w * 0.92, diameterBottom: w * 0.88, height: baseH, tessellation: 20
    }, { position: { x: 0, y: baseH / 2, z: 0 } }, { parent: node });

    // 2. 人体工学微拱流线主体（椭球拉伸）
    sphereComponent(registry, item, mouseFurniture, 'body', {
      diameterX: w, diameterY: h * 1.38, diameterZ: d, segments: 20
    }, { position: { x: 0, y: h * 0.36, z: 0 } }, { parent: node });

    // 3. 中央金属/橡胶滚轮（朝向 -Z 前方按键区）
    const wheelD = Math.min(h * 0.45, 0.018);
    cylinderComponent(registry, item, mouseFurniture, 'scroll', {
      diameterTop: wheelD, diameterBottom: wheelD, height: w * 0.14, tessellation: 16
    }, {
      position: { x: 0, y: h * 0.78, z: -d * 0.26 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    // 4. 左右按键中缝 + 尾部指示灯带
    boxComponent(registry, item, mouseFurniture, 'scroll', {
      width: 0.002, height: 0.004, depth: d * 0.28
    }, { position: { x: 0, y: h * 0.74, z: -d * 0.26 } }, { parent: node });

    boxComponent(registry, item, mouseFurniture, 'accent', {
      width: w * 0.24, height: 0.004, depth: 0.008
    }, { position: { x: 0, y: h * 0.56, z: d * 0.38 } }, { parent: node });
  }
};

/**
 * 鼠标垫 (Mouse Pad)
 */
export const mousePadFurniture = {
  type: 'mouse_pad',
  name: '鼠标垫',
  unit: 'm',
  defaultSize: { width: 0.4, depth: 0.3, height: 0.005 },
  components: [
    { id: 'surface', label: '细腻布面', defaultColor: '#2c323b' },
    { id: 'edge', label: '防滑锁边', defaultColor: '#455a64' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = Math.max(0.003, size.height);
    const cornerR = Math.min(0.025, w * 0.12, d * 0.12);
    const baseH = h * 0.6;
    const topH = h * 0.45;
    const borderT = 0.006;

    // 构建圆角矩形薄片辅助函数
    const buildRoundedPad = (componentId, padW, padD, padH, yCenter) => {
      const r = Math.min(cornerR, padW * 0.25, padD * 0.25);
      boxComponent(registry, item, mousePadFurniture, componentId, {
        width: Math.max(0.01, padW - 2 * r), height: padH, depth: padD
      }, { position: { x: 0, y: yCenter, z: 0 } }, { parent: node });

      boxComponent(registry, item, mousePadFurniture, componentId, {
        width: padW, height: padH, depth: Math.max(0.01, padD - 2 * r)
      }, { position: { x: 0, y: yCenter, z: 0 } }, { parent: node });

      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => {
          cylinderComponent(registry, item, mousePadFurniture, componentId, {
            diameterTop: r * 2, diameterBottom: r * 2, height: padH, tessellation: 16
          }, { position: { x: sx * (padW / 2 - r), y: yCenter, z: sz * (padD / 2 - r) } }, { parent: node });
        });
      });
    };

    // 1. 底层防滑橡胶锁边
    buildRoundedPad('edge', w, d, baseH, baseH / 2);

    // 2. 表层细腻织物垫面
    buildRoundedPad('surface', Math.max(0.02, w - borderT * 2), Math.max(0.02, d - borderT * 2), topH, baseH + topH / 2 - 0.0005);
  }
};



/**
 * 无线智能洗地机 (Floor Scrubber)
 */
export const floorScrubberFurniture = {
  type: 'floor_scrubber',
  name: '洗地机',
  unit: 'm',
  defaultSize: { width: 0.28, depth: 0.3, height: 1.12 },
  components: [
    { id: 'body', label: '流线机身', defaultColor: '#f5f6f8' },
    { id: 'tank', label: '清污水箱', defaultColor: '#90caf9' },
    { id: 'roller', label: '滚刷与底座', defaultColor: '#37474f' },
    { id: 'display', label: '智能数显屏', defaultColor: '#29b6f6' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const headH = 0.075;

    // 1. 底部宽大电动滚刷吸头 + 前部滚刷圆筒 + 后部辅助小滚轮
    boxComponent(registry, item, floorScrubberFurniture, 'roller', {
      width: w, height: headH * 0.65, depth: d * 0.68
    }, { position: { x: 0, y: headH * 0.38, z: d * 0.06 } }, { parent: node });

    cylinderComponent(registry, item, floorScrubberFurniture, 'body', {
      diameterTop: headH * 0.88, diameterBottom: headH * 0.88, height: w * 0.94, tessellation: 18
    }, {
      position: { x: 0, y: headH * 0.44, z: d * 0.32 },
      rotation: { x: 0, y: 0, z: Math.PI / 2 }
    }, { parent: node });

    [-1, 1].forEach((side) => {
      cylinderComponent(registry, item, floorScrubberFurniture, 'roller', {
        diameterTop: 0.048, diameterBottom: 0.048, height: 0.018, tessellation: 14
      }, {
        position: { x: side * (w * 0.42), y: 0.024, z: -d * 0.22 },
        rotation: { x: 0, y: 0, z: Math.PI / 2 }
      }, { parent: node });
    });

    // 2. 略后倾的主机身组件（带前置半透明水箱、顶置 LED 数显屏与人体工学握把）
    const stemGroup = new TransformNode(`${item.id}_stem`, registry.scene);
    stemGroup.parent = node;
    stemGroup.position.set(0, headH * 0.72, -d * 0.06);
    stemGroup.rotation.x = -0.18;

    const motorH = h * 0.46;
    const motorD = Math.min(0.115, w * 0.44);
    // 主机躯干
    cylinderComponent(registry, item, floorScrubberFurniture, 'body', {
      diameterTop: motorD * 0.94, diameterBottom: motorD, height: motorH, tessellation: 20
    }, { position: { x: 0, y: motorH / 2 + 0.06, z: 0 } }, { parent: stemGroup });

    // 下段万向连接脖颈
    cylinderComponent(registry, item, floorScrubberFurniture, 'roller', {
      diameterTop: 0.048, diameterBottom: 0.056, height: 0.09, tessellation: 14
    }, { position: { x: 0, y: 0.04, z: 0 } }, { parent: stemGroup });

    // 前置清/污水箱模块
    cylinderComponent(registry, item, floorScrubberFurniture, 'tank', {
      diameterTop: motorD * 0.78, diameterBottom: motorD * 0.82, height: motorH * 0.64, tessellation: 18
    }, { position: { x: 0, y: motorH * 0.46 + 0.06, z: motorD * 0.34 } }, { parent: stemGroup });

    // 顶部倾斜智能环形数显屏
    cylinderComponent(registry, item, floorScrubberFurniture, 'roller', {
      diameterTop: motorD * 0.72, diameterBottom: motorD * 0.72, height: 0.018, tessellation: 20
    }, {
      position: { x: 0, y: motorH + 0.065, z: 0.01 },
      rotation: { x: 0.36, y: 0, z: 0 }
    }, { parent: stemGroup });

    cylinderComponent(registry, item, floorScrubberFurniture, 'display', {
      diameterTop: motorD * 0.56, diameterBottom: motorD * 0.56, height: 0.008, tessellation: 20
    }, {
      position: { x: 0, y: motorH + 0.074, z: 0.014 },
      rotation: { x: 0.36, y: 0, z: 0 }
    }, { parent: stemGroup });

    // 上部金属延伸杆 + 人体工学环形握把
    const rodH = Math.max(0.22, h - headH - motorH - 0.16);
    cylinderComponent(registry, item, floorScrubberFurniture, 'body', {
      diameterTop: 0.026, diameterBottom: 0.03, height: rodH, tessellation: 14
    }, { position: { x: 0, y: motorH + 0.06 + rodH / 2, z: -0.01 } }, { parent: stemGroup });

    const gripY = motorH + 0.06 + rodH;
    boxComponent(registry, item, floorScrubberFurniture, 'roller', {
      width: 0.032, height: 0.11, depth: 0.036
    }, {
      position: { x: 0, y: gripY + 0.045, z: 0.024 },
      rotation: { x: 0.34, y: 0, z: 0 }
    }, { parent: stemGroup });
  }
};

/**
 * 桌面多功能打印机 (Printer)
 */
export const printerFurniture = {
  type: 'printer',
  name: '打印机',
  unit: 'm',
  defaultSize: { width: 0.42, depth: 0.34, height: 0.24 },
  components: [
    { id: 'body', label: '打印机机身', defaultColor: '#f1f3f5' },
    { id: 'panel', label: '操控面板与纸槽', defaultColor: '#263238' },
    { id: 'paper', label: '进出打印纸', defaultColor: '#ffffff' },
    { id: 'accent', label: '状态指示灯', defaultColor: '#4fc3f7' }
  ],
  build(registry, item, node, size) {
    const w = size.width;
    const d = size.depth;
    const h = size.height;
    const mainH = h * 0.72;
    const lidH = h * 0.16;

    // 1. 主机身与底部防滑底座
    boxComponent(registry, item, printerFurniture, 'panel', {
      width: w * 0.92, height: h * 0.08, depth: d * 0.88
    }, { position: { x: 0, y: h * 0.04, z: 0 } }, { parent: node });

    boxComponent(registry, item, printerFurniture, 'body', {
      width: w, height: mainH, depth: d * 0.9
    }, { position: { x: 0, y: h * 0.08 + mainH / 2, z: -d * 0.02 } }, { parent: node });

    // 2. 顶部扫描仪翻盖与黑色分隔缝
    const topBaseY = h * 0.08 + mainH;
    boxComponent(registry, item, printerFurniture, 'panel', {
      width: w * 0.98, height: 0.008, depth: d * 0.86
    }, { position: { x: 0, y: topBaseY + 0.004, z: -d * 0.02 } }, { parent: node });

    boxComponent(registry, item, printerFurniture, 'body', {
      width: w * 0.96, height: lidH, depth: d * 0.84
    }, { position: { x: 0, y: topBaseY + 0.008 + lidH / 2, z: -d * 0.03 } }, { parent: node });

    // 3. 后部斜插进纸托盘与一叠待打印白纸
    boxComponent(registry, item, printerFurniture, 'panel', {
      width: w * 0.56, height: h * 0.52, depth: 0.012
    }, {
      position: { x: 0, y: topBaseY + h * 0.16, z: -d * 0.44 },
      rotation: { x: -0.26, y: 0, z: 0 }
    }, { parent: node });

    boxComponent(registry, item, printerFurniture, 'paper', {
      width: w * 0.48, height: h * 0.46, depth: 0.014
    }, {
      position: { x: 0, y: topBaseY + h * 0.18, z: -d * 0.40 },
      rotation: { x: -0.26, y: 0, z: 0 }
    }, { parent: node });

    // 4. 前部出纸槽与探出的已打印纸张
    boxComponent(registry, item, printerFurniture, 'panel', {
      width: w * 0.62, height: mainH * 0.34, depth: 0.024
    }, { position: { x: -w * 0.08, y: h * 0.08 + mainH * 0.38, z: d * 0.43 } }, { parent: node });

    // 出纸托板与已打印出的白纸
    boxComponent(registry, item, printerFurniture, 'panel', {
      width: w * 0.56, height: 0.01, depth: d * 0.24
    }, { position: { x: -w * 0.08, y: h * 0.08 + mainH * 0.22, z: d * 0.52 } }, { parent: node });

    boxComponent(registry, item, printerFurniture, 'paper', {
      width: w * 0.48, height: 0.004, depth: d * 0.26
    }, {
      position: { x: -w * 0.08, y: h * 0.08 + mainH * 0.26, z: d * 0.54 },
      rotation: { x: 0.08, y: 0, z: 0 }
    }, { parent: node });

    // 5. 前部右侧倾斜控制面板 + 状态指示灯条
    boxComponent(registry, item, printerFurniture, 'panel', {
      width: w * 0.24, height: mainH * 0.36, depth: 0.022
    }, {
      position: { x: w * 0.34, y: h * 0.08 + mainH * 0.72, z: d * 0.44 },
      rotation: { x: -0.32, y: 0, z: 0 }
    }, { parent: node });

    boxComponent(registry, item, printerFurniture, 'accent', {
      width: w * 0.12, height: mainH * 0.12, depth: 0.008
    }, {
      position: { x: w * 0.34, y: h * 0.08 + mainH * 0.74, z: d * 0.456 },
      rotation: { x: -0.32, y: 0, z: 0 }
    }, { parent: node });
  }
};
