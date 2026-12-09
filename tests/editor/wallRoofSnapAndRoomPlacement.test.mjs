import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BLUEPRINT3D_TEST_FLOORPLAN,
  DragHandler,
  FloorplanDocument,
  Topology,
  Viewer3DHandles
} from '../../src/index.js';
import {
  commitBuildingPlacement,
  initBuildingPlacementController,
  startBuildingPlacement,
  updateBuildingPlacement
} from '../../example/js/BuildingPlacementController.js';

test('屋顶与墙体对齐步长为 0.5m', () => {
  assert.equal(Topology.WALL_ROOF_SNAP_SIZE, 0.5);
  assert.equal(Topology.snapWallRoofNumber(1.26, true), 1.5);
  assert.equal(Topology.snapWallRoofNumber(1.24, true), 1);
  assert.equal(Topology.snapWallRoofNumber(1.26, false), 1.26);
  assert.deepEqual(Topology.snapWallRoofPoint({ x: 2.34, z: -1.72 }, true), { x: 2.5, z: -1.5 });
});

test('2D 拖拽墙体与屋顶均按 0.5m 对齐', () => {
  const patches = [];
  const wall = { id: 'w1', from: [0, 0], to: [4, 0] };
  const roof = { id: 'r1', x: 0, z: 0, width: 4, depth: 4 };
  const handler = new DragHandler({
    snapEnabled: true,
    snapSize: 1,
    svgPointFromEvent: (event) => event,
    svgToWorld: (x, z) => ({ x, z }),
    getStructure: (type, id) => (type === 'roof' && id === 'r1' ? roof : null),
    pushHistory() {},
    updateEditor() {},
    renderPlan() {},
    testMap: {
      getEntity: (type, id) => (type === 'wall' && id === 'w1' ? wall : null),
      updateEntityPreview(type, id, patch) {
        patches.push({ type, id, patch });
      }
    }
  });

  handler.states.wallDrag = {
    wallId: 'w1',
    originalFrom: [0, 0],
    originalTo: [4, 0],
    startWorldX: 0,
    startWorldZ: 0,
    historyPushed: true
  };
  handler.moveWallBy('w1', 0.42, -0.61);
  assert.deepEqual(patches.at(-1), {
    type: 'wall',
    id: 'w1',
    patch: { from: [0.5, -0.5], to: [4.5, -0.5] }
  });

  handler.states.structureDrag = {
    type: 'roof',
    id: 'r1',
    offsetX: 0,
    offsetZ: 0,
    originalX: 0,
    originalZ: 0,
    historyPushed: true
  };
  handler.moveStructureDrag({ x: 0.48, y: -0.53 });
  assert.deepEqual(patches.at(-1), {
    type: 'roof',
    id: 'r1',
    patch: { x: 0.5, z: -0.5 }
  });
});

test('3D 手柄移动与缩放墙体和屋顶均按 0.5m 对齐', () => {
  const updates = [];
  const wall = { id: 'w1', from: [0, 0], to: [4, 0] };
  const roof = { id: 'r1', x: 0, z: 0, width: 4, depth: 4, rotation: 0 };
  const handles = new Viewer3DHandles({
    snapEnabled: true,
    snapNumber: (v) => Topology.snapNumber(v, true, 1),
    snapWorldPoint: (p) => Topology.snapWorldPoint(p, true, 1),
    pushHistory() {},
    updateEditor() {},
    getActive3DEditTarget: () => null,
    currentView: '3d',
    testMap: {
      getEntity: (type, id) => (type === 'wall' && id === 'w1' ? wall : (type === 'roof' && id === 'r1' ? roof : null)),
      updateEntityPreview(type, id, patch) {
        updates.push({ type, id, patch });
      }
    }
  });

  // 墙体终点拉伸按 0.5m 对齐
  handles.editHandleDragState = {
    type: 'wall',
    id: 'w1',
    action: 'resize',
    side: 'to',
    original: { from: [0, 0], to: [4, 0], x: 2, z: 0 },
    dragOffsetX: 0,
    dragOffsetZ: 0,
    historyPushed: true
  };
  handles.move3DEditHandle({ x: 4.44, z: 0.52 });
  assert.deepEqual(updates.at(-1), {
    type: 'wall',
    id: 'w1',
    patch: { from: [0, 0], to: [4.5, 0.5] }
  });

  // 屋顶移动按 0.5m 对齐
  handles.editHandleDragState = {
    type: 'roof',
    id: 'r1',
    action: 'move',
    side: 'center',
    original: { x: 0, z: 0, width: 4, depth: 4, target: roof },
    offsetX: 0,
    offsetZ: 0,
    historyPushed: true
  };
  handles.move3DEditHandle({ x: 0.46, z: -0.49 });
  assert.equal(updates.at(-1).patch.x, 0.5);
  assert.equal(updates.at(-1).patch.z, -0.5);

  // 屋顶缩放按 0.5m 对齐
  handles.editHandleDragState = {
    type: 'roof',
    id: 'r1',
    action: 'resize',
    side: 'east',
    original: { x: 0, z: 0, width: 4, depth: 4, target: roof, edgeWidth: 2, edgeDepth: 2 },
    startLx: 2,
    startLz: 0,
    historyPushed: true
  };
  handles.move3DEditHandle({ x: 2.48, z: 0 });
  assert.equal(updates.at(-1).patch.width, 4.5);
  assert.equal(updates.at(-1).patch.x, 0.25);
});

test('新房间在已有房间重合处开始放置预览后拖到空地仍保留完整四面墙', () => {
  const previousDocument = globalThis.document;
  globalThis.document = { body: { classList: { add() {}, remove() {} } } };

  try {
    const doc = new FloorplanDocument(BLUEPRINT3D_TEST_FLOORPLAN);
    const map = {
      scene: null,
      executeCommand(name, args) {
        if (name === 'addRoom') return JSON.parse(JSON.stringify(doc.addRoom(args)));
        throw new Error(`Unexpected command ${name}`);
      },
      beginEntityPreview() {
        return true;
      },
      updateEntityPreview(type, id, transform) {
        if (type === 'room') {
          const { moveItems = true, mergeSharedWalls = false, ...patch } = transform;
          doc.updateRoom(id, patch, { moveItems, mergeSharedWalls });
        }
        return true;
      },
      commitEntityPreview() {
        return Promise.resolve(true);
      },
      cancelEntityPreview() {
        return Promise.resolve(true);
      }
    };

    // 模拟卧室中心 (-2.5, -6.5) 经过 1m 吸附落到 (-2, -6)，该点与卧室东墙 x=0 和北墙 z=-4 正好重合两面墙
    const appState = {
      mode: 'add-room-square',
      roomCounter: 2,
      snapEnabled: true,
      testMap: map,
      getPlacementInitialPoint: () => ({ x: -2.5, z: -6.5 }),
      snapWorldPoint: (pt) => Topology.snapWorldPoint(pt, true, 1),
      snapWallRoofPoint: (pt) => Topology.snapWallRoofPoint(pt, true),
      renderPlan() {},
      refreshShadows() {},
      switchToSelectMode() {},
      showToast() {}
    };

    initBuildingPlacementController(appState);
    assert.equal(startBuildingPlacement('add-room-square'), true);

    const createdRoom = doc.floorplan.floor.rooms.find((r) => r.name === '新房间 2');
    assert.ok(createdRoom, '应已创建新房间 2');
    assert.equal(Object.keys(createdRoom.wallIds).length, 4, '预览初始创建时应具备完整 4 面自有墙');

    // 将新房间 2 拖到空地 (12, 12) 并提交放置
    updateBuildingPlacement({ x: 12, z: 12 });
    assert.equal(commitBuildingPlacement({ x: 12, z: 12 }), true);

    const committedRoom = doc.getRoom(createdRoom.id);
    assert.equal(Object.keys(committedRoom.wallIds).length, 4, '落位到空地后必须保留完整 4 面墙');
    for (const wallId of Object.values(committedRoom.wallIds)) {
      assert.ok(doc.getWall(wallId), `墙体 ${wallId} 应存在`);
    }

    // 再测试紧贴客厅东墙 (x=5) 放置新房间 3：落位提交时应共享客厅东墙且不残留重复自有墙
    const wallsBeforeRoom3 = doc.floorplan.walls.length;
    assert.equal(startBuildingPlacement('add-room-square'), true);
    const room3 = doc.floorplan.floor.rooms.find((r) => r.name === '新房间 3');
    updateBuildingPlacement({ x: 7, z: 0 });
    assert.equal(commitBuildingPlacement({ x: 7, z: 0 }), true);

    const committedRoom3 = doc.getRoom(room3.id);
    assert.equal(Object.keys(committedRoom3.wallIds).length, 4, '紧贴已有房间放置时也应有完整 4 条边墙体映射');
    assert.equal(committedRoom3.wallIds.west, 'w_east_living', '紧贴边应自动共享客厅东墙');
    assert.equal(doc.floorplan.walls.length, wallsBeforeRoom3 + 3, '应仅新增 3 面非共享墙，自动清理重叠预览墙');
  } finally {
    globalThis.document = previousDocument;
  }
});
