import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BabylonSceneRenderer,
  DirectionalLight,
  FloorplanDocument,
  Scene,
  ShadowGenerator,
  Vector3,
  createBlueprintMaterial,
  setSceneSurfaceDetailLevel
} from '../../src/index.js';
import { resolveMaterialSurfaceProfile, smoothHeightField } from '../../src/core/proceduralSurfaceMaps.js';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { RENDER_STRENGTH_PRESETS, Viewer3D } from '../../example/js/Viewer3D.js';

test('Viewer3D: 渲染、画质预设与反射质量 API 校验', () => {
  const dummyEngine = new NullEngine();
  const dummyScene = new Scene(dummyEngine);

  const viewer = Object.create(Viewer3D.prototype);
  viewer.engine = dummyEngine;
  viewer.scene = dummyScene;

  // 1. 画质预设测试
  viewer.setGraphicsPreset('ultra');
  assert.equal(viewer.graphicsPreset, 'ultra');
  assert.ok(dummyEngine.getHardwareScalingLevel() > 0);

  viewer.setGraphicsPreset('low');
  assert.equal(viewer.graphicsPreset, 'low');

  // 2. 反射质量档位校验
  viewer.setReflectionQuality('medium');
  assert.equal(viewer.reflectionQuality, 'medium');

  viewer.setReflectionQuality('ultra');
  assert.equal(viewer.reflectionQuality, 'ultra');

  viewer.setReflectionQuality('low');
  assert.equal(viewer.reflectionQuality, 'low');

  // 3. 阴影质量档位校验（柔和干净的指数模糊阴影与防发黑 darkness）
  viewer.sun = new DirectionalLight('sun', new Vector3(-0.45, -0.92, -0.48), dummyScene);
  viewer.shadowGenerator = new ShadowGenerator(512, viewer.sun);

  viewer.setShadowQuality('high');
  assert.equal(viewer.shadowQuality, 'high');
  assert.ok(viewer.shadowGenerator instanceof ShadowGenerator);
  assert.equal(viewer.shadowGenerator.useBlurExponentialShadowMap, true);
  assert.equal(viewer.shadowGenerator.darkness, 0.34);

  viewer.setShadowQuality('medium');
  assert.equal(viewer.shadowQuality, 'medium');
  assert.ok(viewer.shadowGenerator instanceof ShadowGenerator);
  assert.equal(viewer.shadowGenerator.useBlurExponentialShadowMap, true);

  viewer.setShadowQuality('off');
  assert.equal(viewer.shadowQuality, 'off');

  // 4. 四档高级渲染强度总控与后处理防爆显存限幅校验
  const appliedUltra = viewer.setRenderStrength('ultra');
  assert.deepEqual(appliedUltra, { renderStrength: 'ultra', ...RENDER_STRENGTH_PRESETS.ultra });
  assert.equal(viewer.postProcessQuality, 'ultra');
  assert.equal(viewer.surfaceDetailLevel, 'ultra');
  assert.equal(viewer.targetDpr, 1.5);

  viewer.setPostProcessQuality('low');
  assert.equal(viewer.targetDpr, 2.0);

  const appliedLow = viewer.setRenderStrength('low');
  assert.deepEqual(appliedLow, { renderStrength: 'low', ...RENDER_STRENGTH_PRESETS.low });
  assert.equal(viewer.shadowQuality, 'off');
  assert.equal(viewer.surfaceDetailLevel, 'low');
  assert.equal(viewer.targetDpr, 0.75);

  dummyScene.dispose();
  dummyEngine.dispose();
});

test('程序化微表面法线策略：纯色白墙保持丝滑无噪点，贴图按品类柔和去噪', () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);

  setSceneSurfaceDetailLevel(scene, 'high');
  const wallPaintMat = createBlueprintMaterial(
    scene,
    'test_wall_paint',
    { kind: 'color', color: '#f5f2eb', category: 'paint', id: 'paint-warm-white' },
    { flatShading: false, surfaceWidth: 4, surfaceHeight: 2.8 }
  );

  // 纯色白墙保持干净丝滑，绝不挂载高频颗粒法线
  assert.equal(wallPaintMat.bumpTexture, null);

  // 墙纸与海报保持平滑无凹凸，砖石/木纹保持温和低强度凹凸
  assert.equal(resolveMaterialSurfaceProfile({ category: 'wallpaper', id: 'wallpaper_rose' }).bumpLevel, 0);
  assert.equal(resolveMaterialSurfaceProfile({ id: 'poster_bauhaus' }).bumpLevel, 0);
  const woodProfile = resolveMaterialSurfaceProfile({ category: 'wood', id: 'wood_oak' });
  assert.ok(woodProfile.bumpLevel > 0 && woodProfile.bumpLevel <= 0.15);

  // 验证高斯预平滑能有效压平单点噪点峰
  const noisy = new Float32Array(9);
  noisy[4] = 1.0;
  const smoothed = smoothHeightField(noisy, 3, 3, 2);
  assert.ok(smoothed[4] < 0.35, '高斯平滑应压低高频孤立噪点');

  wallPaintMat.dispose();
  scene.dispose();
  engine.dispose();
});

test('墙体踢脚线实体微凸起且墙体保持防自阴影脏斑', () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const doc = new FloorplanDocument({
    unit: 'm',
    wallHeight: 2.8,
    wallThickness: 0.18,
    floorHeight: 0.2,
    floor: { color: '#d2b48c', rooms: [] },
    walls: [
      {
        id: 'w1',
        floorId: 'floor_1',
        from: [0, 0],
        to: [4, 0],
        baseboardEnabled: true,
        baseboardHeight: 0.12
      }
    ],
    openings: [],
    roofs: [],
    stairs: [],
    fences: [],
    fenceGates: [],
    items: []
  });

  const renderer = new BabylonSceneRenderer(scene, doc);
  renderer.build();

  const wallGroup = renderer.wallNodes.get('w1');
  assert.ok(wallGroup, '应构建出目标墙体节点');
  const childMeshes = wallGroup.getChildMeshes(false);
  const baseboardFront = childMeshes.find((m) => m.metadata?.wallComponent === 'baseboard' && m.metadata?.side === 'front');
  const mainFront = childMeshes.find((m) => m.metadata?.wallComponent === 'main' && m.metadata?.side === 'front');
  assert.ok(baseboardFront && mainFront, '应同时存在踢脚线与主墙面网格');

  // 踢脚线法向包围盒应比主墙面向外微凸出约 1.2cm
  baseboardFront.computeWorldMatrix(true);
  mainFront.computeWorldMatrix(true);
  const baseboardMaxZ = baseboardFront.getBoundingInfo().boundingBox.maximumWorld.z;
  const mainMaxZ = mainFront.getBoundingInfo().boundingBox.maximumWorld.z;
  assert.ok(baseboardMaxZ > mainMaxZ + 0.008, `踢脚线外沿(${baseboardMaxZ})应凸出于主墙面(${mainMaxZ})`);

  // 双半厚墙体不接收自阴影，避免室内发黑脏斑
  assert.equal(mainFront.receiveShadows, false);

  renderer.dispose();
  scene.dispose();
  engine.dispose();
});



