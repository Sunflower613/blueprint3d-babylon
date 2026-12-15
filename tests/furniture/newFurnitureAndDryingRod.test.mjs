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


test('新增 47 件服饰家具（晾晒收纳/头模/20款假发/20款发饰）均已正确注册、多分类并可完整构建 3D 网格', () => {
  const dryingAndTools = [
    'ceiling_drying_rod',
    'single_bar_drying_rod',
    'clothesline',
    'clothing_hook',
    'pants_hanger',
    'sock_clip_rack',
    'wig_head_stand'
  ];
  const wigs = [
    'wig_long_straight_bangs',
    'wig_long_straight_parted',
    'wig_long_wavy_air_bangs',
    'wig_long_curly_side_bangs',
    'wig_short_bob_bangs',
    'wig_short_pixie',
    'wig_short_curly_bob',
    'wig_medium_layered',
    'wig_high_ponytail',
    'wig_low_ponytail',
    'wig_curly_ponytail',
    'wig_twin_tails_straight',
    'wig_twin_tails_curly',
    'wig_twin_tails_short',
    'wig_single_braid',
    'wig_twin_braids',
    'wig_twin_buns',
    'wig_half_up_wavy',
    'wig_hime_cut',
    'wig_wolf_cut'
  ];
  const accessories = [
    'hair_acc_bow_ribbon',
    'hair_acc_velvet_bow',
    'hair_acc_silk_flower',
    'hair_acc_camellia',
    'hair_acc_hairpin_jade',
    'hair_acc_hairpin_wood',
    'hair_acc_hairpin_tassel',
    'hair_acc_bb_clip',
    'hair_acc_pearl_clip',
    'hair_acc_claw_clip',
    'hair_acc_headband_plain',
    'hair_acc_headband_pearl',
    'hair_acc_cat_ears',
    'hair_acc_lolita_kc',
    'hair_acc_lolita_headdress',
    'hair_acc_bonnet',
    'hair_acc_mini_top_hat',
    'hair_acc_mini_crown',
    'hair_acc_scrunchie',
    'hair_acc_veil_clip'
  ];

  assert.equal(wigs.length, 20, '应包含 20 款假发');
  assert.equal(accessories.length, 20, '应包含 20 款发饰');
  const allNewClothing = [...dryingAndTools, ...wigs, ...accessories];
  assert.equal(allNewClothing.length, 47, '本次应新增 47 件服饰类家具');

  const engine = new BABYLON.NullEngine();
  const scene = new BABYLON.Scene(engine);
  const registry = createTestRegistry(scene);

  for (const type of allNewClothing) {
    const def = FURNITURE_DEFINITIONS[type];
    assert.ok(def, `应注册服饰定义: ${type}`);
    assert.equal(def.category, 'clothing', `${type} 主分类应为 clothing`);
    assert.ok(FURNITURE_LIST.some((item) => item.type === type), `${type} 应在 FURNITURE_LIST 中`);

    if (wigs.includes(type)) {
      assert.equal(def.isWig, true, `${type} 应标记 isWig`);
      assert.equal(typeof def.getHeadAnchor, 'function', `${type} 应提供头部锚点`);
    }
    if (accessories.includes(type)) {
      assert.equal(def.isHairAccessory, true, `${type} 应标记 isHairAccessory`);
      assert.equal(furnitureMatchesCategory(def, 'decor'), true, `${type} 发饰应同时出现在装饰分类中`);
    }

    const node = new BABYLON.TransformNode(`node_${type}`, scene);
    def.build(registry, { id: `test_${type}`, colors: {}, materials: {} }, node, def.defaultSize);
    const meshes = node.getChildMeshes();
    assert.ok(meshes.length > 0, `${type} 应构建出至少一个 3D 网格`);

    const builtIds = new Set(meshes.map((mesh) => mesh.metadata?.blueprintFurnitureComponentId));
    for (const comp of def.components) {
      assert.ok(builtIds.has(comp.id), `${type} 的组件 ${comp.id} 应被实际构建`);
    }
    node.dispose(false, true);
  }

  scene.dispose();
  engine.dispose();
});

test('精修后的已有服饰（棒球帽/毛线帽/百褶裙/连衣裙/裤装/鞋靴）具备更丰富的多网格造型且保留所有组件 ID', () => {
  const refinedTypes = [
    'clothing_baseball_cap',
    'clothing_beanie',
    'clothing_pleated_skirt',
    'clothing_lolita_dress',
    'clothing_jeans',
    'clothing_cargo_pants',
    'clothing_high_heels',
    'clothing_fedora',
    'clothing_beret',
    'clothing_coat',
    'clothing_cheongsam',
    'clothing_evening_gown',
    'clothing_hoodie',
    'clothing_sneakers'
  ];

  const engine = new BABYLON.NullEngine();
  const scene = new BABYLON.Scene(engine);
  const registry = createTestRegistry(scene);

  for (const type of refinedTypes) {
    const def = FURNITURE_DEFINITIONS[type];
    assert.ok(def, `应存在已有服饰: ${type}`);
    const node = new BABYLON.TransformNode(`refined_${type}`, scene);
    def.build(registry, { id: `test_${type}`, colors: {}, materials: {} }, node, def.defaultSize);
    const meshes = node.getChildMeshes();
    const totalVertices = meshes.reduce((sum, m) => sum + (m.getTotalVertices?.() || 0), 0);
    assert.ok(meshes.length >= 2 && totalVertices >= 200, `${type} 精修后应包含精细多网格/曲面细节（网格 ${meshes.length}，顶点 ${totalVertices}）`);

    const builtIds = new Set(meshes.map((mesh) => mesh.metadata?.blueprintFurnitureComponentId));
    for (const comp of def.components) {
      assert.ok(builtIds.has(comp.id), `${type} 必须完整保留组件 ID: ${comp.id}`);
    }
    node.dispose(false, true);
  }

  scene.dispose();
  engine.dispose();
});

test('挂顶晾衣杆、单棍晾衣杆与晾衣绳支持吸附衣物、裤架、袜夹和挂钩，并支持移动随动', () => {
  const ceilingRod = {
    id: 'ceil-rod-1',
    type: 'ceiling_drying_rod',
    floorId: 'floor-1',
    x: 0,
    z: 0,
    elevation: 2.0,
    rotation: 0,
    scale: 1
  };
  const clothesline = {
    id: 'line-1',
    type: 'clothesline',
    floorId: 'floor-1',
    x: 4,
    z: 0,
    elevation: 1.65,
    rotation: 0,
    scale: 1
  };
  const pantsHanger = {
    id: 'pants-hanger-1',
    type: 'pants_hanger',
    floorId: 'floor-1',
    x: -2,
    z: -2,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const sockRack = {
    id: 'sock-rack-1',
    type: 'sock_clip_rack',
    floorId: 'floor-1',
    x: -2,
    z: -1,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const hook = {
    id: 'hook-1',
    type: 'clothing_hook',
    floorId: 'floor-1',
    x: 3,
    z: -2,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const skirt = {
    id: 'skirt-1',
    type: 'clothing_pleated_skirt',
    floorId: 'floor-1',
    x: 3,
    z: -1,
    elevation: 0,
    rotation: 0,
    scale: 1
  };

  const { manager, entities } = createEntityManagerFixture([
    ceilingRod,
    clothesline,
    pantsHanger,
    sockRack,
    hook,
    skirt
  ]);

  // 1. 裤架与袜夹吸附到挂顶晾衣杆
  manager.moveItemTo(pantsHanger.id, 0.25, 0.14, true);
  assert.equal(pantsHanger.hangingRodId, ceilingRod.id, '裤架应吸附到挂顶晾衣杆');
  assert.ok(pantsHanger.elevation > 1.5, '裤架应挂在高处晾衣杆上');

  manager.moveItemTo(sockRack.id, -0.3, -0.14, true);
  assert.equal(sockRack.hangingRodId, ceilingRod.id, '袜夹应吸附到挂顶晾衣杆');

  // 2. 挂钩与衣物吸附到晾衣绳
  manager.moveItemTo(hook.id, 4.3, 0.05, true);
  assert.equal(hook.hangingRodId, clothesline.id, '挂钩应吸附到晾衣绳');

  manager.moveItemTo(skirt.id, 3.8, 0.04, true);
  assert.equal(skirt.hangingRodId, clothesline.id, '百褶裙应吸附到晾衣绳');
  assert.ok(skirt.attachedHangerId, '晾衣绳吸附衣物时应自动生成并绑定衣架');
  assert.ok(entities.get(skirt.attachedHangerId), '自动生成的衣架应存在于场景中');

  // 3. 移动晾衣绳时，挂钩、衣物与自动衣架一并随动
  const prevHookX = hook.x;
  const prevSkirtX = skirt.x;
  manager.moveItemTo(clothesline.id, 4.5, 0.2, true);
  assert.ok(Math.abs(hook.x - (prevHookX + 0.5)) < 0.01, '移动晾衣绳时挂钩应同步跟随');
  assert.ok(Math.abs(skirt.x - (prevSkirtX + 0.5)) < 0.01, '移动晾衣绳时衣物应同步跟随');
});

test('假发与发饰可自动吸附到头模、模特与假发，优先吸附同位假发，且宿主移动旋转时支持级联随动', () => {
  const headStand = {
    id: 'stand-1',
    type: 'wig_head_stand',
    floorId: 'floor-1',
    x: 1,
    z: 1,
    elevation: 0.75,
    rotation: 0,
    scale: 1
  };
  const mannequin = {
    id: 'mannequin-1',
    type: 'clothing_mannequin_female',
    floorId: 'floor-1',
    x: 3,
    z: 1,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const wig = {
    id: 'wig-1',
    type: 'wig_twin_tails_curly',
    floorId: 'floor-1',
    x: 0,
    z: 0,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const bonnet = {
    id: 'bonnet-1',
    type: 'hair_acc_bonnet',
    floorId: 'floor-1',
    x: 0,
    z: -1,
    elevation: 0,
    rotation: 0,
    scale: 1
  };
  const hairpin = {
    id: 'hairpin-1',
    type: 'hair_acc_hairpin_jade',
    floorId: 'floor-1',
    x: 2.5,
    z: 0,
    elevation: 0,
    rotation: 0,
    scale: 1
  };

  const { manager } = createEntityManagerFixture([headStand, mannequin, wig, bonnet, hairpin]);

  // 1. 假发自动吸附到头模上
  manager.moveItemTo(wig.id, 1.08, 1.05, true);
  assert.equal(wig.headHostId, headStand.id, '假发应吸附到头模');
  assert.ok(Math.abs(wig.x - headStand.x) < 0.01, '假发应与头模中心 X 对齐');
  assert.ok(Math.abs(wig.z - headStand.z) < 0.01, '假发应与头模中心 Z 对齐');
  const standAnchor = Topology.getHeadAnchorWorld(headStand, (t) => FURNITURE_DEFINITIONS[t]);
  const wigAnchor = Topology.getHeadAnchorWorld(wig, (t) => FURNITURE_DEFINITIONS[t]);
  assert.ok(
    Math.abs(wigAnchor.centerY - standAnchor.centerY) < 0.01,
    '假发的头部中心应与头模头部中心精准对齐'
  );
  assert.equal(isItemSnappedToBookshelfOrMannequin(wig, [headStand, wig]), true);

  // 2. 波奈特发饰靠近已戴假发的头模时，应优先吸附到假发上
  manager.moveItemTo(bonnet.id, 1.06, 1.04, true);
  assert.equal(bonnet.headHostId, wig.id, '头模已戴假发时，发饰应优先吸附到假发');
  assert.ok(bonnet.elevation >= wig.elevation + 0.1, '发饰应落位在假发头顶');

  // 3. 步摇发簪靠近女装模特头部时，自动吸附到模特头顶
  manager.moveItemTo(hairpin.id, 3.05, 1.02, true);
  assert.equal(hairpin.headHostId, mannequin.id, '发饰应能直接吸附到模特头上');
  assert.ok(hairpin.elevation > 1.4, '发饰应抬升到模特头顶高度');

  // 4. 移动并旋转头模，假发与波奈特发饰应级联同步随动
  manager.moveItemTo(headStand.id, 1.8, 1.5, true);
  assert.ok(Math.abs(wig.x - 1.8) < 0.01 && Math.abs(wig.z - 1.5) < 0.01, '移动头模时假发应同步跟随');
  assert.ok(Math.abs(bonnet.x - 1.8) < 0.05 && Math.abs(bonnet.z - 1.5) < 0.05, '移动头模时假发上的发饰应级联跟随');

  manager.updateItemRotation(headStand.id, 90);
  assert.ok(Math.abs(wig.rotation - Math.PI / 2) < 0.02, '旋转头模时假发应跟随旋转');
  assert.ok(Math.abs(bonnet.rotation - Math.PI / 2) < 0.02, '旋转头模时发饰应级联跟随旋转');

  const prevWigElev = wig.elevation;
  const prevBonnetElev = bonnet.elevation;
  manager.adjustItemElevation(headStand.id, 0.2);
  assert.ok(Math.abs(wig.elevation - (prevWigElev + 0.2)) < 0.01, '升降头模时假发应跟随升降');
  assert.ok(Math.abs(bonnet.elevation - (prevBonnetElev + 0.2)) < 0.01, '升降头模时发饰应级联跟随升降');
});
