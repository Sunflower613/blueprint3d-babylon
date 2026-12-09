import assert from 'node:assert/strict';
import test from 'node:test';
import * as BABYLON from '@babylonjs/core';
import {
  FloorplanDocument,
  Viewer3DHandles,
  create3MFModelXml,
  createEditor
} from '../../src/index.js';
import { intersectWallPlanes } from '../../example/js/Viewer3D.js';

function createMinimalFloorplan(walls = [], openings = []) {
  return {
    name: 'right-triangle-wall-test',
    unit: 'm',
    wallHeight: 2.8,
    wallThickness: 0.18,
    floorHeight: 0.2,
    currentFloorId: 'floor_1',
    floors: [{ id: 'floor_1', name: '1F', level: 0, wallHeight: 2.8, floorHeight: 0.2 }],
    floor: { rooms: [] },
    walls,
    openings,
    items: []
  };
}

function collectWorldVertices(groupNode) {
  const result = [];
  groupNode.computeWorldMatrix(true);
  for (const mesh of groupNode.getChildMeshes()) {
    mesh.computeWorldMatrix(true);
    const matrix = mesh.getWorldMatrix();
    const positions = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    if (!positions) continue;
    for (let i = 0; i < positions.length; i += 3) {
      const world = BABYLON.Vector3.TransformCoordinates(
        new BABYLON.Vector3(positions[i], positions[i + 1], positions[i + 2]),
        matrix
      );
      result.push(world);
    }
  }
  return result;
}

test('普通墙体可切换为直角三角形墙并规范化离地高度与高度参数', () => {
  const doc = new FloorplanDocument(createMinimalFloorplan([
    { id: 'w1', from: [0, 0], to: [4, 0], floorId: 'floor_1' }
  ]));

  const initialWall = doc.getWall('w1');
  assert.equal(initialWall.shape, 'rectangle');
  assert.equal(initialWall.elevation, 0);
  assert.equal(initialWall.mirrored, false);

  doc.updateWall('w1', { shape: 'right-triangle', elevation: 2.8, height: 1.8, mirrored: true });
  const triWall = doc.getWall('w1');
  assert.equal(triWall.shape, 'right-triangle');
  assert.equal(triWall.elevation, 2.8);
  assert.equal(triWall.height, 1.8);
  assert.equal(triWall.mirrored, true);
  assert.equal(doc.getWallElevationOffset('w1'), 2.8);
  assert.equal(doc.getWallRenderHeight(triWall), 1.8);

  // 离地悬空的直角三角形墙不应被地面新房间误绑定为共享墙
  const room = doc.addRoom({ id: 'r1', x: 2, z: 2, width: 4, depth: 4 });
  assert.ok(!Object.values(room.wallIds).includes('w1'), '抬升的悬空墙不应被地面房间自动共享');
});

test('直角三角形墙 3D CSG 正确裁出斜面、支持放窗户掏洞且离地高度联动窗户', () => {
  const engine = new BABYLON.NullEngine();
  const scene = new BABYLON.Scene(engine);

  try {
    const editor = createEditor({
      scene,
      floorplan: createMinimalFloorplan([
        { id: 'w_tri', from: [0, 0], to: [4, 0], floorId: 'floor_1', shape: 'right-triangle' }
      ])
    });
    editor.enableRendering();

    const floorY = editor.getFloorElevation('floor_1'); // 0.2
    const wallH = 2.8;

    // 1. 验证未镜像（左高右低）时所有顶点都不超过斜边 y = floorY + H * (1 - x / L)
    let wallNode = editor.getEntityRenderNode('wall', 'w_tri');
    assert.ok(wallNode, '应已渲染直角三角形墙节点');
    let vertices = collectWorldVertices(wallNode);
    assert.ok(vertices.length > 0, '直角三角形墙应有有效网格顶点');
    for (const v of vertices) {
      const t = Math.max(0, Math.min(1, v.x / 4));
      const slopeTop = floorY + wallH * (1 - t);
      assert.ok(v.y <= slopeTop + 0.02, `顶点 (${v.x.toFixed(2)}, ${v.y.toFixed(2)}) 不应超出斜边上限 ${slopeTop.toFixed(2)}`);
    }
    const maxRightY = Math.max(...vertices.filter((v) => v.x > 3.5).map((v) => v.y));
    assert.ok(maxRightY < floorY + 0.6, '左高右低时右端高度应接近地面');

    // 2. 在直角三角形墙上放窗户（含普通方窗与圆窗）应正常掏洞且生成正反面网格
    const win = editor.addOpening('w_tri', 'window', 0.25, 'square');
    assert.ok(win, '应成功在直角三角形墙上添加窗户');
    editor.updateOpening(win.id, { width: 0.9, height: 0.8, sillHeight: 0.5 });

    const circleWin = editor.addOpening('w_tri', 'window', 0.5, 'circle');
    assert.ok(circleWin, '应成功在直角三角形墙上添加圆形窗');
    editor.updateOpening(circleWin.id, { width: 0.6, height: 0.6, sillHeight: 0.3 });

    wallNode = editor.getEntityRenderNode('wall', 'w_tri');
    const childMeshes = wallNode.getChildMeshes();
    assert.ok(childMeshes.some((m) => m.metadata?.side === 'front'), '开洞后应保留正面墙网格');
    assert.ok(childMeshes.some((m) => m.metadata?.side === 'back'), '开洞后应保留背面墙网格');

    // 使用射线穿过方窗中心 (x=1, y=floorY+0.9)，应能直接穿洞不命中墙体实体网格
    const holeRay = new BABYLON.Ray(new BABYLON.Vector3(1, floorY + 0.9, -2), new BABYLON.Vector3(0, 0, 1), 10);
    const holeHit = scene.pickWithRay(holeRay, (mesh) => mesh.metadata?.blueprintWallId === 'w_tri');
    assert.equal(holeHit?.hit, false, '方窗中心应已被 CSG 正常掏通');

    // 使用射线穿过实体墙部分 (x=0.2, y=floorY+2.0)，应命中墙体
    const solidRay = new BABYLON.Ray(new BABYLON.Vector3(0.2, floorY + 2.0, -2), new BABYLON.Vector3(0, 0, 1), 10);
    const solidHit = scene.pickWithRay(solidRay, (mesh) => mesh.metadata?.blueprintWallId === 'w_tri');
    assert.equal(solidHit?.hit, true, '斜边下方的实体墙面应可被正常拾取');

    // 3. 切换为离地高度 2.8m 且左右翻转（右高左低），验证墙体与窗户同步抬升且不向下延伸
    editor.updateWall('w_tri', { elevation: 2.8, mirrored: true, height: 2.0 });
    wallNode = editor.getEntityRenderNode('wall', 'w_tri');
    vertices = collectWorldVertices(wallNode);
    const minY = Math.min(...vertices.map((v) => v.y));
    assert.ok(Math.abs(minY - (floorY + 2.8)) < 0.02, `离地墙体底边应精确在 ${(floorY + 2.8).toFixed(2)}，实际为 ${minY.toFixed(2)}`);
    for (const v of vertices) {
      const t = Math.max(0, Math.min(1, v.x / 4));
      const slopeTop = floorY + 2.8 + 2.0 * t;
      assert.ok(v.y <= slopeTop + 0.02, '翻转后所有顶点应位于右高左低斜边下方');
    }

    const winNode = editor.getEntityRenderNode('opening', win.id);
    assert.ok(winNode, '窗户节点应存在');
    const expectedWinY = floorY + 2.8 + 0.5 + 0.8 / 2;
    assert.ok(Math.abs(winNode.position.y - expectedWinY) < 0.02, '窗户应随墙体离地高度同步抬升');
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test('直角三角形墙的 3D 射线拾取与编辑手柄高度正确适配', () => {
  const walls = [
    { id: 'w_tri', from: [0, 0], to: [4, 0], shape: 'right-triangle', elevation: 2.0, height: 2.0, mirrored: false }
  ];

  // 在 x=3 处（t=0.75），局部斜边最大高度为 2.0 * (1 - 0.75) = 0.5，世界 Y 范围 [2.0, 2.5]
  const missAboveSlope = intersectWallPlanes({
    origin: { x: 3, y: 3.2, z: -4 },
    direction: { x: 0, y: 0, z: 1 }
  }, walls, { floorY: 0, wallHeight: 2.8 });
  assert.equal(missAboveSlope, null, '斜边上方的空白区域不应被射线拾取命中');

  const hitBelowSlope = intersectWallPlanes({
    origin: { x: 3, y: 2.25, z: -4 },
    direction: { x: 0, y: 0, z: 1 }
  }, walls, { floorY: 0, wallHeight: 2.8 });
  assert.equal(hitBelowSlope?.wallId, 'w_tri', '斜边下方的直角三角形墙面应被正常命中');

  const handles = new Viewer3DHandles({
    testMap: {
      getFloorElevation: () => 0.2,
      getEntityElevationOffset: () => 2.0,
      getFloor: () => ({ wallHeight: 2.8 }),
      getProjectMetadata: () => ({ wallHeight: 2.8 })
    }
  });
  const handleY = handles.get3DEditHandleY('wall', {
    target: walls[0],
    floorId: 'floor_1'
  });
  assert.ok(Math.abs(handleY - (0.2 + 2.0 + 1.0)) < 1e-6, '3D 墙体编辑手柄高度应跟随离地高度抬升');
});

test('3MF 导出正确输出带离地高度和窗洞的直角三角形墙体', () => {
  const floorplan = createMinimalFloorplan(
    [{ id: 'w_tri', from: [0, 0], to: [4, 0], floorId: 'floor_1', shape: 'right-triangle', elevation: 2.0, height: 2.0 }],
    [{ id: 'win_1', wallId: 'w_tri', floorId: 'floor_1', type: 'window', t: 0.25, width: 0.8, height: 0.6, sillHeight: 0.3 }]
  );
  const xml = create3MFModelXml(floorplan, { category: 'building' });
  assert.ok(xml.includes('<vertex '), '应成功导出 3MF 顶点');

  // 3MF 导出单位为米，(x, y, z) 中 y 为高度，检查导出墙体顶点没有高出直角三角形斜边
  const vertexRegex = /<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"\/>/g;
  let match;
  let count = 0;
  while ((match = vertexRegex.exec(xml)) !== null) {
    const xM = Number(match[1]);
    const yHeightM = Number(match[2]);
    if (yHeightM >= 2.19) {
      count += 1;
      const t = Math.max(0, Math.min(1, xM / 4));
      const maxY = 0.2 + 2.0 + 2.0 * (1 - t);
      assert.ok(yHeightM <= maxY + 0.03, `3MF 顶点 (x=${xM.toFixed(2)}, y=${yHeightM.toFixed(2)}) 不应超出直角三角形斜边 ${maxY.toFixed(2)}`);
    }
  }
  assert.ok(count > 0, '应包含抬升至 2.2m 以上的直角三角形墙体顶点');
});
