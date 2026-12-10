import assert from 'node:assert/strict';
import test from 'node:test';
import * as BABYLON from '@babylonjs/core';
import {
  FURNITURE_DEFINITIONS,
  FURNITURE_LIST,
  Topology,
  furnitureMatchesCategory,
  getFurnitureByCategory,
  getFurnitureCategories,
  isItemSnappedToBookshelfOrMannequin
} from '../../src/index.js';
import { EntityManager } from '../../example/js/EntityManager.js';

function createTestRegistry(scene) {
  return {
    scene,
    add(mesh, options = {}) {
      if (options.parent) mesh.parent = options.parent;
      if (options.material) mesh.material = options.material;
      return mesh;
    }
  };
}

function createEntityManagerFixture(initialItems = [], options = {}) {
  const entities = new Map(initialItems.map((item) => [item.id, item]));
  let idSeq = 1;
  const testMap = {
    getFurnitureDefinition: (type) => FURNITURE_DEFINITIONS[type],
    getEntity: (_kind, id) => entities.get(id),
    getEntities: (kind) => (kind === 'item' ? [...entities.values()] : []),
    getCurrentFloorId: () => 'floor-1',
    getProjectMetadata: () => ({ wallHeight: 2.8, wallThickness: 0.15 }),
    getRoomAt: options.getRoomAt || (() => ({ id: 'room-1' })),
    syncEntityPreview() {},
    refreshRendering() {},
    setSelectedItem() {},
    executeCommand(command, payload) {
      if (command === 'addItem') {
        const item = {
          id: payload.id || `auto_${payload.type}_${idSeq++}`,
          scale: 1,
          rotation: 0,
          elevation: 0,
          ...payload
        };
        entities.set(item.id, item);
        return item;
      }
      if (command === 'updateItem') {
        const item = entities.get(payload.itemId);
        if (item) {
          Object.assign(item, payload.patch);
        }
        return item;
      }
      if (command === 'rotateItem') {
        const item = entities.get(payload.itemId);
        if (item) {
          item.rotation = payload.rotationRadians;
        }
        return item;
      }
      if (command === 'assignItemToRoom') {
        const item = entities.get(payload.itemId);
        if (item) {
          item.roomId = payload.roomId;
        }
        return item;
      }
      return null;
    }
  };

  const manager = new EntityManager({
    testMap,
    getSnapEnabled: () => false,
    getSnapSize: () => 1,
    inchesToWorld: (value) => value / 39.37,
    getWalls: () => [],
    getRooms: () => [],
    getSelectedItemId: () => null,
    setSelectedItemId() {},
    pushHistory() {},
    refreshShadows() {},
    updateEditor() {},
    renderPlan() {},
    clear3DEditHandles() {},
    onSelectionChanged() {},
    canPlaceOnTable: Topology.canPlaceOnTable,
    findTableBelow: (item) => Topology.findTableBelow(
      item,
      [...entities.values()],
      item.floorId || 'floor-1',
      (type) => FURNITURE_DEFINITIONS[type]
    )
  });

  return { manager, entities };
}

test('所有新增家具均已按正确分类注册并能正常构建 3D 网格', () => {
  const expectedItems = [
    // 服饰
    { type: 'x_drying_rack', category: 'clothing', name: 'X形晾衣架' },
    { type: 'drying_rod', category: 'clothing', name: '晾衣杆' },
    { type: 'clothes_hanger', category: 'clothing', name: '衣架' },
    // 装饰
    { type: 'decor_frame_square', category: 'decor', name: '方形装饰框' },
    { type: 'decor_frame_round', category: 'decor', name: '圆形装饰框' },
    { type: 'parcel_box', category: 'decor', name: '快递箱' },
    { type: 'trash_bin', category: 'decor', name: '垃圾桶' },
    { type: 'flip_trash_bin', category: 'decor', name: '翻盖垃圾桶' },
    { type: 'round_wall_hook', category: 'decor', name: '圆形小挂钩' },
    // 浴室
    { type: 'shower_head', category: 'bathroom', name: '花洒' },
    { type: 'water_heater', category: 'bathroom', name: '热水器' },
    { type: 'broom', category: 'bathroom', name: '扫把' },
    { type: 'mop', category: 'bathroom', name: '拖把' },
    { type: 'straw_broom', category: 'bathroom', name: '扫帚' },
    { type: 'dustpan', category: 'bathroom', name: '簸箕' },
    // 自定义
    { type: 'custom_upright_triangle', category: 'custom', name: '竖立三角形' },
    // 家电
    { type: 'top_load_washing_machine', category: 'appliances', name: '波轮洗衣机' },
    { type: 'laptop', category: 'appliances', name: '笔记本电脑' },
    { type: 'keyboard', category: 'appliances', name: '键盘' },
    { type: 'mouse', category: 'appliances', name: '鼠标' },
    { type: 'mouse_pad', category: 'appliances', name: '鼠标垫' },
    { type: 'hair_dryer', category: 'appliances', name: '吹风机' },
    { type: 'floor_scrubber', category: 'appliances', name: '洗地机' },
    { type: 'printer', category: 'appliances', name: '打印机' }
  ];

  const engine = new BABYLON.NullEngine();
  const scene = new BABYLON.Scene(engine);
  const registry = createTestRegistry(scene);

  for (const spec of expectedItems) {
    const def = FURNITURE_DEFINITIONS[spec.type];
    assert.ok(def, `应注册家具定义: ${spec.type}`);
    assert.equal(def.category, spec.category, `${spec.type} 分类应为 ${spec.category}`);
    assert.equal(def.name, spec.name, `${spec.type} 名称应为 ${spec.name}`);
    assert.ok(FURNITURE_LIST.some((item) => item.type === spec.type), `${spec.type} 应存在于 FURNITURE_LIST 中`);

    const node = new BABYLON.TransformNode(`node_${spec.type}`, scene);
    def.build(registry, { id: `test_${spec.type}`, colors: {}, materials: {} }, node, def.defaultSize);
    const meshes = node.getChildMeshes();
    assert.ok(meshes.length > 0, `${spec.type} 应构建出至少一个 3D 网格`);

    const builtIds = new Set(meshes.map((mesh) => mesh.metadata?.blueprintFurnitureComponentId));
    for (const comp of def.components) {
      assert.ok(builtIds.has(comp.id), `${spec.type} 的组件 ${comp.id} 应被实际构建`);
    }
    node.dispose(false, true);
  }

  scene.dispose();
  engine.dispose();
});

test('竖立三角形所有面的计算法线均朝向外侧且正立面呈等腰三角形', () => {
  const engine = new BABYLON.NullEngine();
  const scene = new BABYLON.Scene(engine);
  const registry = createTestRegistry(scene);
  const def = FURNITURE_DEFINITIONS.custom_upright_triangle;
  const node = new BABYLON.TransformNode('node_upright_tri', scene);

  def.build(registry, { id: 'tri_1', colors: {}, materials: {} }, node, { width: 2, depth: 0.4, height: 1.5 });
  const mesh = node.getChildMeshes()[0];
  assert.ok(mesh);

  const normals = mesh.getVerticesData(BABYLON.VertexBuffer.NormalKind);
  assert.ok(normals && normals.length === 18 * 3);
  // 正面顶点 0..2 法线朝 +Z
  assert.ok(normals[2] > 0.9, '正面法线应朝 +Z');
  // 背面顶点 3..5 法线朝 -Z
  assert.ok(normals[3 * 3 + 2] < -0.9, '背面法线应朝 -Z');
  // 底面顶点 6..9 法线朝 -Y
  assert.ok(normals[6 * 3 + 1] < -0.9, '底面法线应朝 -Y');
  // 左斜面顶点 10..13 法线朝 (-X, +Y)
  assert.ok(normals[10 * 3] < -0.5 && normals[10 * 3 + 1] > 0.5, '左斜面法线应朝向左上外侧');
  // 右斜面顶点 14..17 法线朝 (+X, +Y)
  assert.ok(normals[14 * 3] > 0.5 && normals[14 * 3 + 1] > 0.5, '右斜面法线应朝向右上外侧');

  scene.dispose();
  engine.dispose();
});

test('翻盖垃圾桶与波轮洗衣机支持开盖/合盖几何状态切换', () => {
  const engine = new BABYLON.NullEngine();
  const scene = new BABYLON.Scene(engine);
  const registry = createTestRegistry(scene);

  for (const type of ['flip_trash_bin', 'top_load_washing_machine']) {
    const def = FURNITURE_DEFINITIONS[type];
    assert.equal(def.lidControllable, true, `${type} 应声明 lidControllable`);

    const closedNode = new BABYLON.TransformNode(`${type}_closed`, scene);
    def.build(registry, { id: `${type}_c`, lidOpen: false, colors: {}, materials: {} }, closedNode, def.defaultSize);
    const closedPivot = closedNode.getChildTransformNodes().find((n) => n.name.includes('lid_pivot'));
    assert.ok(closedPivot, `${type} 应创建翻盖铰链节点`);
    assert.equal(closedPivot.rotation.x, 0, '合盖时铰链旋转应为 0');

    const openNode = new BABYLON.TransformNode(`${type}_open`, scene);
    def.build(registry, { id: `${type}_o`, lidOpen: true, colors: {}, materials: {} }, openNode, def.defaultSize);
    const openPivot = openNode.getChildTransformNodes().find((n) => n.name.includes('lid_pivot'));
    assert.ok(openPivot && openPivot.rotation.x < -1.0, '开盖时翻盖应向后掀开');
  }

  scene.dispose();
  engine.dispose();
});

test('晾衣杆自动吸附衣架，并限制在有效横杆范围内', () => {
  const rod = {
    id: 'rod-1',
    type: 'drying_rod',
    floorId: 'floor-1',
    x: 2,
    z: 3,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const hanger = {
    id: 'hanger-1',
    type: 'clothes_hanger',
    floorId: 'floor-1',
    x: 0,
    z: 0,
    elevation: 0,
    rotation: 0,
    scale: 1
  };

  const { manager } = createEntityManagerFixture([rod, hanger]);
  manager.moveItemTo(hanger.id, 2.25, 3.12, true);

  assert.equal(hanger.x, 2.25, '衣架应吸附在横杆对应 X 坐标');
  assert.equal(hanger.z, 3, '衣架应精准对齐横杆中心线 Z');
  assert.ok(hanger.elevation > 1.2, '衣架应自动抬升挂到晾衣杆横杆高度');
  assert.ok(Math.abs(hanger.rotation - Math.PI / 2) < 0.01, '衣架应垂直于晾衣杆挂放');
  assert.equal(hanger.hangingRodId, rod.id);
});

test('衣服吸附到晾衣杆时自动生成衣架，滑动时同步移动且不重复生成，复用空衣架', () => {
  const rod = {
    id: 'rod-1',
    type: 'drying_rod',
    floorId: 'floor-1',
    x: 0,
    z: 0,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const shirt = {
    id: 'shirt-1',
    type: 'clothing_t_shirt',
    floorId: 'floor-1',
    x: 3,
    z: 3,
    elevation: 0,
    rotation: 0,
    scale: 1
  };

  const { manager, entities } = createEntityManagerFixture([rod, shirt]);

  // 1. 将 T 恤拖动吸附到晾衣杆上（位置 x=0.2, z=0.05）
  manager.moveItemTo(shirt.id, 0.2, 0.05, true);

  const hangersAfterFirstSnap = [...entities.values()].filter((item) => item.type === 'clothes_hanger');
  assert.equal(hangersAfterFirstSnap.length, 1, '吸附衣服时应自动生成一个衣架');
  const autoHanger = hangersAfterFirstSnap[0];

  assert.equal(shirt.hangingRodId, rod.id);
  assert.equal(shirt.attachedHangerId, autoHanger.id);
  assert.equal(autoHanger.hangingRodId, rod.id);
  assert.equal(autoHanger.x, shirt.x);
  assert.equal(autoHanger.z, shirt.z);
  assert.ok(autoHanger.elevation > shirt.elevation, '衣架应位于衣服领口上方托住衣服');
  assert.equal(
    isItemSnappedToBookshelfOrMannequin(shirt, [...entities.values()], (t) => FURNITURE_DEFINITIONS[t]),
    true,
    '吸附在晾衣杆上的衣服应被识别为附属挂件'
  );

  // 2. 在晾衣杆上横向滑动同一件衣服，关联衣架应同步跟随且不重复生成
  manager.moveItemTo(shirt.id, -0.3, 0.02, true);
  const hangersAfterSlide = [...entities.values()].filter((item) => item.type === 'clothes_hanger');
  assert.equal(hangersAfterSlide.length, 1, '同一件衣服在杆上滑动不应重复生成衣架');
  assert.equal(autoHanger.x, -0.3, '已绑定的衣架应同步跟随衣服移动');
  assert.equal(autoHanger.z, 0);

  // 3. 在另一处先挂一个空衣架，再拖入一件连衣裙，应直接复用空衣架而非新建
  const emptyHanger = {
    id: 'hanger-empty',
    type: 'clothes_hanger',
    floorId: 'floor-1',
    x: 0.35,
    z: 0,
    elevation: autoHanger.elevation,
    rotation: Math.PI / 2,
    hangingRodId: rod.id,
    scale: 1
  };
  const dress = {
    id: 'dress-1',
    type: 'clothing_dress',
    floorId: 'floor-1',
    x: 4,
    z: 4,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  entities.set(emptyHanger.id, emptyHanger);
  entities.set(dress.id, dress);

  manager.moveItemTo(dress.id, 0.36, 0.04, true);
  const hangersAfterReuse = [...entities.values()].filter((item) => item.type === 'clothes_hanger');
  assert.equal(hangersAfterReuse.length, 2, '拖到已有空衣架处应复用该衣架而不是新建');
  assert.equal(dress.attachedHangerId, emptyHanger.id);
  assert.equal(dress.x, emptyHanger.x);

  // 4. 移动与旋转晾衣杆时，挂在上面的衣架和衣服全部同步随动
  manager.moveItemTo(rod.id, 2, 1, true);
  assert.equal(shirt.x, 1.7);
  assert.equal(shirt.z, 1);
  assert.equal(autoHanger.x, 1.7);
  assert.equal(autoHanger.z, 1);
  assert.equal(dress.x, 2.35);
  assert.equal(emptyHanger.x, 2.35);

  const prevDressRot = dress.rotation;
  manager.updateItemRotation(rod.id, 90);
  assert.ok(Math.abs(dress.rotation - (prevDressRot + Math.PI / 2)) < 0.01, '晾衣杆旋转 90° 后衣服应同步旋转');
  assert.ok(Math.abs(dress.x - 2) < 0.02 && Math.abs(dress.z - (1 - 0.35)) < 0.02, '衣服应绕晾衣杆中心精确旋转');

  // 5. 将衣服拖离晾衣杆后解除绑定并回到地面
  manager.moveItemTo(shirt.id, 8, 8, true);
  assert.equal(shirt.hangingRodId, null);
  assert.equal(shirt.attachedHangerId, null);
  assert.equal(shirt.elevation, 0);
});

test('室外 X形晾衣架同样支持双横杆吸附衣服并自动生成衣架，且高程不被清零', () => {
  const xRack = {
    id: 'xrack-1',
    type: 'x_drying_rack',
    floorId: 'floor-1',
    x: 5,
    z: 5,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const jeans = {
    id: 'jeans-1',
    type: 'clothing_jeans',
    floorId: 'floor-1',
    x: 0,
    z: 0,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const shoes = {
    id: 'shoes-1',
    type: 'clothing_sneakers',
    floorId: 'floor-1',
    x: 0,
    z: 0,
    elevation: 0,
    rotation: 0,
    scale: 1
  };

  // getRoomAt 返回 null 模拟室外场景
  const { manager, entities } = createEntityManagerFixture([xRack, jeans, shoes], { getRoomAt: () => null });

  // 拖牛仔裤靠近 X 形晾衣架前横杆
  manager.moveItemTo(jeans.id, 5.1, 5.28, true);
  assert.equal(jeans.hangingRodId, xRack.id);
  assert.ok(jeans.elevation > 0.2, '室外晾衣架挂衣服后不应被压回地面');
  const generatedHangers = [...entities.values()].filter((item) => item.type === 'clothes_hanger');
  assert.equal(generatedHangers.length, 1, 'X形晾衣架吸附衣服时也应自动生成衣架');

  // 鞋子不应触发挂衣杆吸附
  manager.moveItemTo(shoes.id, 5.1, 5.28, true);
  assert.equal(shoes.hangingRodId, undefined);
  assert.equal(shoes.elevation, 0);
});

test('多分类重构：厨房家电自动归入家电分类，跨属性家具支持多分类检索且保留主分类兼容', () => {
  // 1. 厨房家电既保留 kitchen 主分类，又同时出现在 appliances 分类中
  const kitchenAppliances = [
    'electric_kettle',
    'water_dispenser',
    'fridge',
    'microwave',
    'rice_cooker',
    'air_fryer',
    'coffee_maker',
    'toaster',
    'dishwasher',
    'blender',
    'range_hood',
    'stove'
  ];
  const applianceItems = getFurnitureByCategory('appliances');
  const applianceTypeSet = new Set(applianceItems.map((item) => item.type));

  for (const type of kitchenAppliances) {
    const def = FURNITURE_DEFINITIONS[type];
    assert.equal(def.category, 'kitchen', `${type} 应保留 kitchen 主分类兼容`);
    assert.equal(furnitureMatchesCategory(def, 'kitchen'), true);
    assert.equal(furnitureMatchesCategory(def, 'appliances'), true, `${type} 应同时显示在家电分类中`);
    assert.ok(applianceTypeSet.has(type), `getFurnitureByCategory('appliances') 应包含 ${type}`);
  }

  // 2. 浴室热水器、洗衣机、洗地机、清洁工具等跨属性映射正确
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.water_heater, 'bathroom'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.water_heater, 'appliances'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.washing_machine, 'appliances'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.washing_machine, 'bathroom'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.floor_scrubber, 'appliances'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.floor_scrubber, 'bathroom'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.printer, 'appliances'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.printer, 'bedroom'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.wardrobe, 'storage'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.wardrobe, 'bedroom'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.wardrobe, 'clothing'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.outdoor_mahjong_table, 'outdoor'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.outdoor_mahjong_table, 'tables'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.trash_bin, 'decor'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.trash_bin, 'bathroom'), true);
  assert.equal(furnitureMatchesCategory(FURNITURE_DEFINITIONS.trash_bin, 'kitchen'), true);

  // 3. 每件家具的 categories 均非空、去重且以主分类为首位
  for (const def of FURNITURE_LIST) {
    const cats = getFurnitureCategories(def);
    assert.ok(cats.length >= 1, `${def.type} 至少应有一个分类`);
    assert.equal(cats[0], def.category, `${def.type} 的首分类应等于主分类`);
    assert.equal(new Set(cats).size, cats.length, `${def.type} 的分类列表不应重复`);
    assert.equal(furnitureMatchesCategory(def, 'all'), true);
  }
});
