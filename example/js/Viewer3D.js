import { AbstractMesh, ArcRotateCamera, Color3, Color4, CubeTexture, DefaultRenderingPipeline, DirectionalLight, Engine, HemisphericLight, ImageProcessingConfiguration, Matrix, MeshBuilder, Node, Plane, PhotoDome, Scene, ShadowGenerator, Vector3, StandardMaterial, Texture, SKY_TEXTURE_URL, GRASS_TEXTURE_URL, MaterialResolver, createBlueprintMaterial, resolveMaterialAssetDescriptor, setSceneSurfaceDetailLevel, shouldIncludeShadowCaster } from '../../src/index.js';
const BABYLON = { AbstractMesh, ArcRotateCamera, Color3, Color4, CubeTexture, DefaultRenderingPipeline, DirectionalLight, Engine, HemisphericLight, ImageProcessingConfiguration, Matrix, MeshBuilder, Node, Plane, PhotoDome, Scene, ShadowGenerator, Vector3, StandardMaterial, Texture };

export const RENDER_STRENGTH_PRESETS = Object.freeze({
  low: Object.freeze({
    graphicsPreset: 'low',
    shadowQuality: 'off',
    reflectionQuality: 'low',
    surfaceDetail: 'low',
    postProcess: 'low'
  }),
  medium: Object.freeze({
    graphicsPreset: 'medium',
    shadowQuality: 'medium',
    reflectionQuality: 'medium',
    surfaceDetail: 'medium',
    postProcess: 'medium'
  }),
  high: Object.freeze({
    graphicsPreset: 'high',
    shadowQuality: 'high',
    reflectionQuality: 'medium',
    surfaceDetail: 'high',
    postProcess: 'high'
  }),
  ultra: Object.freeze({
    graphicsPreset: 'ultra',
    shadowQuality: 'ultra',
    reflectionQuality: 'ultra',
    surfaceDetail: 'ultra',
    postProcess: 'ultra'
  })
});

const SKYBOX_SIZE = 1000.0;
const SKYBOX_HORIZON_OFFSET = SKYBOX_SIZE * 0.1;
const MOBILE_RENDER_FPS = 30;
const DESKTOP_RENDER_FPS = 60;
const MAX_RENDER_PIXEL_RATIO = 2;

export function intersectWallPlanes(ray, walls, { floorY = 0, wallHeight = 2.8 } = {}) {
  if (!ray?.origin || !ray?.direction) return null;
  let nearest = null;

  for (const wall of walls || []) {
    const [x1, z1] = wall.from || [];
    const [x2, z2] = wall.to || [];
    const dx = Number(x2) - Number(x1);
    const dz = Number(z2) - Number(z1);
    const length = Math.hypot(dx, dz);
    if (!Number.isFinite(length) || length < 1e-6) continue;

    const normalX = -dz / length;
    const normalZ = dx / length;
    const denominator = ray.direction.x * normalX + ray.direction.z * normalZ;
    if (Math.abs(denominator) < 1e-7) continue;

    const distance = ((x1 - ray.origin.x) * normalX + (z1 - ray.origin.z) * normalZ) / denominator;
    if (!Number.isFinite(distance) || distance < 0) continue;

    const x = ray.origin.x + ray.direction.x * distance;
    const y = ray.origin.y + ray.direction.y * distance;
    const z = ray.origin.z + ray.direction.z * distance;
    const segmentT = ((x - x1) * dx + (z - z1) * dz) / (length * length);
    const baseY = floorY + Math.max(0, Number(wall.elevation || 0));
    const height = Number(wall.height) > 0 ? Number(wall.height) : Number(wallHeight);
    if (segmentT < -1e-5 || segmentT > 1 + 1e-5) continue;
    const clampedT = Math.max(0, Math.min(1, segmentT));
    const maxLocalHeight = wall.shape === 'right-triangle'
      ? (wall.mirrored ? height * clampedT : height * (1 - clampedT))
      : height;
    if (y < baseY - 1e-5 || y > baseY + maxLocalHeight + 1e-5) continue;
    if (nearest && distance >= nearest.distance) continue;

    const cameraSide = ((ray.origin.x - x) * normalX + (ray.origin.z - z) * normalZ) >= 0 ? 1 : -1;
    nearest = { x, y, z, wallId: wall.id, wall, distance, t: segmentT, side: cameraSide };
  }

  return nearest;
}

export function getRenderPerformanceProfile(environment = {}) {
  const navigatorLike = environment.navigator || (typeof navigator !== 'undefined' ? navigator : {});
  const matchMediaLike = environment.matchMedia || (typeof matchMedia === 'function' ? matchMedia : null);
  const devicePixelRatio = Number(environment.devicePixelRatio
    ?? (typeof globalThis !== 'undefined' ? globalThis.devicePixelRatio : 1));
  const userAgent = String(navigatorLike.userAgent || '');
  const coarsePointer = !!matchMediaLike?.('(pointer: coarse)')?.matches;
  const mobile = coarsePointer || /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
  const constrainedMemory = Number(navigatorLike.deviceMemory) > 0 && Number(navigatorLike.deviceMemory) <= 4;
  const renderPixelRatio = Math.min(
    Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1,
    MAX_RENDER_PIXEL_RATIO
  );

  return {
    targetFps: mobile || constrainedMemory ? MOBILE_RENDER_FPS : DESKTOP_RENDER_FPS,
    // Babylon divides the canvas size by this value. Using the inverse DPR keeps
    // the WebGL canvas sharp on high-density screens while the cap limits GPU load.
    hardwareScalingLevel: 1 / renderPixelRatio,
    shadowMapSize: mobile || constrainedMemory ? 512 : 1024,
    shadowBlurKernel: mobile || constrainedMemory ? 12 : 24
  };
}

function descriptorKey(descriptor) {
  if (!descriptor) return 'default';
  try {
    return JSON.stringify(descriptor);
  } catch {
    return String(descriptor);
  }
}

function createSolidColorDataUrl(colorHex) {
  if (typeof document === 'undefined') {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSU5EUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  }
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 2;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colorHex || '#d9ecff';
  ctx.fillRect(0, 0, 2, 2);
  return canvas.toDataURL('image/png');
}

/**
 * Viewer3D — 3D 渲染引擎封装
 *
 * 职责：管理 BabylonJS 引擎、场景、相机、光照、阴影、3D 辅助网格。
 * 从 app.js 中提取的纯 3D 渲染基础设施，通过参数化接口与业务逻辑解耦。
 */
export class Viewer3D {
  /**
   * 创建 3D 渲染器实例
   * @param {HTMLCanvasElement} canvas - 渲染目标画布
   * @param {Object} [options] - 可选配置
   * @param {string} [options.clearColor='#eef4fbff'] - 场景背景色
   */
  constructor(canvas, options = {}) {
    const clearColor = options.clearColor || '#eef4fbff';
    const performanceProfile = {
      ...getRenderPerformanceProfile(),
      ...(options.performanceProfile || {})
    };

    // ========== 引擎与场景 ==========
    /** @type {BABYLON.Engine} BabylonJS 渲染引擎 */
    this.engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true });
    this.engine.setHardwareScalingLevel(performanceProfile.hardwareScalingLevel);
    /** @type {BABYLON.Scene} BabylonJS 场景 */
    this.scene = new BABYLON.Scene(this.engine);
    this.scene.clearColor = BABYLON.Color4.FromHexString(clearColor);

    // ========== 相机 ==========
    /** @type {BABYLON.ArcRotateCamera} 弧形旋转相机 */
    this.camera = new BABYLON.ArcRotateCamera(
      'camera', -Math.PI / 3, Math.PI / 3, 15,
      new BABYLON.Vector3(0, 0, -2.2), this.scene
    );
    this.camera.attachControl(canvas, true, false, 1);
    // 彻底移除相机自带的键盘输入移动模块，防止其默认的键盘行为（包含旋转和方向键监听）干扰自定义操作
    this.camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
    // 调低普通编辑模式视角的旋转灵敏度（通过将阻尼系数从默认的 1000 调高至 2500）
    this.camera.angularSensibilityX = 2500;
    this.camera.angularSensibilityY = 2500;
    this.camera.lowerRadiusLimit = 0.5;
    this.camera.upperRadiusLimit = 100;
    this.camera.wheelDeltaPercentage = 0.02;
    this.camera.panningSensibility = 1200;
    this.camera.panningMouseButton = 1; // 设置鼠标中键为平移控制键
    if (this.camera.inputs.attached.pointers) {
      // 只允许鼠标左键(0)和中键(1)控制相机，避免右键(2)导致相机在右键呼出复制菜单时晃动
      this.camera.inputs.attached.pointers.buttons = [0, 1];
    }

    // ========== 光照（明亮通透基底 + 轻度暖阳冷天立体分层，保证室内绝不发黑） ==========
    /** @type {BABYLON.HemisphericLight} 半球环境光（清透浅天光 + 柔和暖灰地面补光） */
    this.hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), this.scene);
    this.hemi.intensity = 0.72;
    this.hemi.diffuse = new BABYLON.Color3(0.95, 0.97, 1.0);
    this.hemi.groundColor = new BABYLON.Color3(0.58, 0.56, 0.54);
    /** @type {BABYLON.DirectionalLight} 方向光（清澈微暖太阳光） */
    this.sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-0.45, -0.92, -0.48).normalize(), this.scene);
    this.sun.position.set(10, 14, 9);
    this.sun.intensity = 0.78;
    this.sun.diffuse = new BABYLON.Color3(1.0, 0.97, 0.92);
    this.sun.specular = new BABYLON.Color3(1.0, 0.98, 0.94);

    // ========== 阴影 ==========
    /** @type {BABYLON.ShadowGenerator} 阴影生成器 */
    this.shadowGenerator = new BABYLON.ShadowGenerator(performanceProfile.shadowMapSize, this.sun);
    this._configureShadowGenerator(this.shadowGenerator, performanceProfile.shadowMapSize >= 1024 ? 'high' : 'medium', performanceProfile.shadowBlurKernel);

    // ========== 色调与后处理管线状态 ==========
    this.renderPipeline = null;
    this.postProcessQuality = 'medium';
    this.surfaceDetailLevel = 'high';
    this.renderStrength = 'high';
    this._initImageProcessing();
    // ========== 环境纹理（用于镜面反射） ==========
    // 创建程序化环境纹理，使 kind:'mirror' 材质有可见的反射效果
    this._environmentInitialized = false;
    this._renderLoopStarted = false;
    this._engineLoopRunning = false;
    // A manual 45 FPS cap on a 60 Hz display creates alternating 16/33 ms
    // frame gaps. At 60 FPS, let requestAnimationFrame follow display VSync.
    this._targetFrameInterval = performanceProfile.targetFps >= 60
      ? 0
      : 1000 / performanceProfile.targetFps;
    this._lastRenderTime = 0;
    this._renderFrame = () => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsed = now - this._lastRenderTime;
      if (this._targetFrameInterval > 0) {
        if (elapsed + 0.5 < this._targetFrameInterval) return;
        this._lastRenderTime = now - (elapsed % this._targetFrameInterval);
      } else {
        this._lastRenderTime = now;
      }
      this.scene.render();
    };
    this._visibilityHandler = () => {
      if (document.hidden) {
        this._stopEngineLoop();
      } else if (this._renderLoopStarted) {
        this._startEngineLoop();
      }
    };

    // ========== 地面平面（用于射线拾取） ==========
    /** @type {BABYLON.Plane} 地面平面 */
    this.groundPlane = new BABYLON.Plane(0, 1, 0, 0);

    // ========== 3D 辅助网格状态 ==========
    /** @type {boolean} 是否显示 3D 辅助网格 */
    this.show3DGrid = true;
    /** @type {BABYLON.Node[]} 3D 辅助网格节点列表 */
    this.grid3DHelpers = [];

    // 保存 canvas 引用以便后续 resize 事件绑定
    this._canvas = canvas;
    this._resizeHandler = () => this.engine.resize();

    // ========== 天空盒与草地 ==========
    /** @type {BABYLON.AbstractMesh} 天空盒网格 */
    this.skybox = null;
    /** @type {BABYLON.AbstractMesh} 1楼草地网格 */
    this.grassLawn = null;
  }

  /**
   * 启动渲染循环并监听窗口 resize
   */
  startRenderLoop() {
    if (this._renderLoopStarted) return;
    this._renderLoopStarted = true;
    this._lastRenderTime = 0;
    this._startEngineLoop();
    window.addEventListener('resize', this._resizeHandler);
    document.addEventListener('visibilitychange', this._visibilityHandler);
  }

  stopRenderLoop() {
    if (!this._renderLoopStarted) return;
    this._renderLoopStarted = false;
    this._stopEngineLoop();
    window.removeEventListener('resize', this._resizeHandler);
    document.removeEventListener('visibilitychange', this._visibilityHandler);
  }

  _startEngineLoop() {
    if (this._engineLoopRunning || document.hidden) return;
    this._engineLoopRunning = true;
    this.engine.runRenderLoop(this._renderFrame);
  }

  _stopEngineLoop() {
    if (!this._engineLoopRunning) return;
    this.engine.stopRenderLoop(this._renderFrame);
    this._engineLoopRunning = false;
  }

  prepareFor3D() {
    if (!this._environmentInitialized) {
      this._environmentInitialized = true;
      this._initEnvironmentTexture();
    }
    this.startRenderLoop();
  }

  /**
   * 初始化环境纹理（仅作为镜面材质 reflectionTexture 的 clone 源）
   * 注意：不使用 createDefaultEnvironment，因为它会改变 environmentIntensity 等参数，
   * 导致已有的 MirrorTexture 浴室镜变灰。
   * @private
   */
  _initEnvironmentTexture() {
    try {
      this.scene.environmentTexture = BABYLON.CubeTexture.CreateFromPrefilteredData(
        'https://assets.babylonjs.com/environments/environmentSpecular.env',
        this.scene
      );
      // 保持 environmentIntensity 为 0，避免影响非镜面材质的外观
      // 镜面材质通过 clone + 设置 level 来独立控制反射强度
      this.scene.environmentIntensity = 0;
    } catch (_ignored) {
      // 离线环境下不创建环境纹理，镜面材质回退为纯高光模式
    }
  }

  /**
   * 手动触发引擎 resize
   */
  resize() {
    this.engine.resize();
  }

  /**
   * 重置相机到默认视角
   */
  resetCamera() {
    this.camera.setTarget(new BABYLON.Vector3(0, 0, -2.2));
    this.camera.alpha = -Math.PI / 3;
    this.camera.beta = Math.PI / 3;
    this.camera.radius = 15;
  }

  /**
   * 沿 mesh 的父节点链向上查找 floorId 元数据
   * @param {BABYLON.AbstractMesh} mesh - 要查找的网格
   * @returns {string|null} 找到的楼层 ID 或 null
   */
  getMeshFloorId(mesh) {
    let current = mesh;
    while (current) {
      if (current.metadata && current.metadata.floorId) {
        return current.metadata.floorId;
      }
      current = current.parent;
    }
    return null;
  }

  /**
   * 刷新阴影投射列表（仅保留当前楼层的投射体）
   * @param {Function} getShadowCasters - 返回所有阴影投射 mesh 数组的回调
   * @param {string} currentFloorId - 当前楼层 ID
   */
  refreshShadowCasters(getShadowCasters, currentFloorId) {
    this.shadowGenerator.getShadowMap().renderList = [];
    getShadowCasters().forEach((mesh) => {
      if (shouldIncludeShadowCaster(mesh, currentFloorId)) {
        this.shadowGenerator.addShadowCaster(mesh);
      }
    });
  }

  /**
   * 从当前鼠标/触摸指针位置计算地面交点
   * @param {number} [floorY=0] - 当前楼层的地面高度
   * @returns {BABYLON.Vector3|null} 交点坐标或 null
   */
  groundPointFromPointer(floorY = 0) {
    const ray = this.scene.createPickingRay(
      this.scene.pointerX, this.scene.pointerY,
      BABYLON.Matrix.Identity(), this.camera
    );
    const distance = ray.intersectsPlane(new BABYLON.Plane(0, 1, 0, -floorY));
    if (distance === null || distance === undefined || distance < 0) return null;
    return ray.origin.add(ray.direction.scale(distance));
  }

  wallPointFromPointer(walls, options = {}) {
    const ray = this.scene.createPickingRay(
      this.scene.pointerX, this.scene.pointerY,
      BABYLON.Matrix.Identity(), this.camera
    );
    return intersectWallPlanes(ray, walls, options);
  }

  // ==========================================
  // 3D 辅助网格
  // ==========================================

  /**
   * 清除所有 3D 辅助网格节点
   */
  clear3DGrid() {
    this.grid3DHelpers.splice(0).forEach((node) => node.dispose(false, true));
  }

  /**
   * 根据传入的建筑数据计算 3D 辅助网格边界
   * @param {Object} data - 建筑数据
   * @param {Array} data.walls - 墙体列表
   * @param {Array} data.rooms - 房间列表
   * @param {Array} data.roofs - 屋顶列表
   * @param {Array} data.stairs - 楼梯列表
   * @param {Array} data.items - 家具列表
   * @param {boolean} data.snapEnabled - 是否启用吸附
   * @param {number} data.snapSize - 吸附大小
   * @param {Function} data.inchesToWorld - 英寸转世界坐标的函数
   * @returns {{minX: number, maxX: number, minZ: number, maxZ: number}} 边界
   */
  _get3DGridBounds(data) {
    const { walls, rooms, roofs, stairs, items, snapEnabled, snapSize, inchesToWorld } = data;
    const points = [];

    walls.forEach((wall) => {
      points.push({ x: wall.from[0], z: wall.from[1] }, { x: wall.to[0], z: wall.to[1] });
    });
    rooms.forEach((room) => {
      points.push(
        { x: room.x - room.width / 2, z: room.z - room.depth / 2 },
        { x: room.x + room.width / 2, z: room.z + room.depth / 2 }
      );
    });
    roofs.forEach((roof) => {
      points.push(
        { x: (roof.x || 0) - (roof.width || 6) / 2, z: (roof.z || 0) - (roof.depth || 6) / 2 },
        { x: (roof.x || 0) + (roof.width || 6) / 2, z: (roof.z || 0) + (roof.depth || 6) / 2 }
      );
    });
    stairs.forEach((s) => {
      const subtype = s.subtype || 'straight';
      let wVal = s.width || 1.2;
      let dVal = s.depth || 3.2;
      if (subtype === 'spiral') {
        const size = Math.max(wVal, dVal);
        wVal = size;
        dVal = size;
      }
      points.push(
        { x: (s.x || 0) - wVal / 2, z: (s.z || 0) - dVal / 2 },
        { x: (s.x || 0) + wVal / 2, z: (s.z || 0) + dVal / 2 }
      );
    });
    items.forEach((item) => {
      const scale = Number(item.scale || 1);
      const width = inchesToWorld(item.width || 24) * scale;
      const depth = inchesToWorld(item.depth || 24) * scale;
      points.push(
        { x: item.x - width / 2, z: item.z - depth / 2 },
        { x: item.x + width / 2, z: item.z + depth / 2 }
      );
    });

    if (!points.length) return { minX: -8, maxX: 8, minZ: -8, maxZ: 8 };
    const xs = points.map((point) => point.x);
    const zs = points.map((point) => point.z);
    const step = Math.max(0.25, snapEnabled && snapSize ? snapSize : 1);
    const pad = Math.max(4, step * 3);
    return {
      minX: Math.floor((Math.min(...xs) - pad) / step) * step,
      maxX: Math.ceil((Math.max(...xs) + pad) / step) * step,
      minZ: Math.floor((Math.min(...zs) - pad) / step) * step,
      maxZ: Math.ceil((Math.max(...zs) + pad) / step) * step
    };
  }

  /**
   * 创建虚线段的顶点对列表
   * @param {BABYLON.Vector3} p1 - 起点
   * @param {BABYLON.Vector3} p2 - 终点
   * @param {number} [dashSize=0.08] - 虚线段长度
   * @param {number} [gapSize=0.08] - 间隔长度
   * @returns {Array<[BABYLON.Vector3, BABYLON.Vector3]>} 虚线段数组
   */
  _createDashedLineSegments(p1, p2, dashSize = 0.08, gapSize = 0.08) {
    const segments = [];
    const dir = p2.subtract(p1);
    const totalLength = dir.length();
    if (totalLength <= 0.001) return segments;

    const stepVec = dir.normalize();
    let currentLength = 0;

    while (currentLength < totalLength) {
      const start = p1.add(stepVec.scale(currentLength));
      currentLength = Math.min(totalLength, currentLength + dashSize);
      const end = p1.add(stepVec.scale(currentLength));
      segments.push([start, end]);
      currentLength += gapSize;
    }
    return segments;
  }

  /**
   * 刷新 3D 辅助网格
   * @param {Object} options - 刷新选项
   * @param {string} options.currentView - 当前视图模式 ('2d'|'3d')
   * @param {boolean} options.snapEnabled - 是否启用吸附
   * @param {number} options.snapSize - 吸附大小
   * @param {Array} options.walls - 当前楼层墙体
   * @param {Array} options.rooms - 当前楼层房间
   * @param {Array} options.roofs - 当前楼层屋顶
   * @param {Array} options.stairs - 当前楼层楼梯
   * @param {Array} options.items - 当前楼层家具
   * @param {string} options.currentFloorId - 当前楼层 ID
   * @param {number} options.floorElevation - 当前楼层地面高度
   * @param {Function} options.inchesToWorld - 英寸转世界坐标函数
   * @param {boolean} [options.hasTestMap=true] - 是否有有效的 testMap
   */
  refresh3DGrid(options) {
    this.clear3DGrid();
    const {
      currentView, snapEnabled, snapSize, walls, rooms, roofs, stairs, items,
      currentFloorId, floorElevation, inchesToWorld, hasTestMap = true,
      isDeleteWallMode = false
    } = options;

    if (!this.show3DGrid || currentView !== '3d' || !this.scene || !hasTestMap) return;

    const step = Math.max(0.25, snapEnabled && snapSize ? snapSize : 1);
    const bounds = this._get3DGridBounds({ walls, rooms, roofs, stairs, items, snapEnabled, snapSize, inchesToWorld });
    const y = floorElevation + 0.012;
    const lines = [];
    const axisLines = [];

    for (let x = bounds.minX; x <= bounds.maxX + 0.001; x += step) {
      if (Math.abs(x) < 0.001) {
        axisLines.push([new BABYLON.Vector3(x, y, bounds.minZ), new BABYLON.Vector3(x, y, bounds.maxZ)]);
      } else {
        const p1 = new BABYLON.Vector3(x, y, bounds.minZ);
        const p2 = new BABYLON.Vector3(x, y, bounds.maxZ);
        lines.push(...this._createDashedLineSegments(p1, p2, 0.08, 0.08));
      }
    }
    for (let z = bounds.minZ; z <= bounds.maxZ + 0.001; z += step) {
      if (Math.abs(z) < 0.001) {
        axisLines.push([new BABYLON.Vector3(bounds.minX, y, z), new BABYLON.Vector3(bounds.maxX, y, z)]);
      } else {
        const p1 = new BABYLON.Vector3(bounds.minX, y, z);
        const p2 = new BABYLON.Vector3(bounds.maxX, y, z);
        lines.push(...this._createDashedLineSegments(p1, p2, 0.08, 0.08));
      }
    }

    // 为地板抬高的房间额外绘制 3D 辅助网格
    rooms.forEach((room) => {
      if (room.floorId !== currentFloorId) return;
      const elev = room.elevation || 0;
      if (elev <= 0.001) return;

      const yRoom = floorElevation + elev + 0.012;
      const rLeft = room.x - room.width / 2;
      const rRight = room.x + room.width / 2;
      const rTop = room.z - room.depth / 2;
      const rBottom = room.z + room.depth / 2;

      const startX = Math.ceil(rLeft / step) * step;
      const endX = Math.floor(rRight / step) * step;
      const startZ = Math.ceil(rTop / step) * step;
      const endZ = Math.floor(rBottom / step) * step;

      for (let x = startX; x <= endX + 0.001; x += step) {
        if (Math.abs(x) < 0.001) {
          axisLines.push([new BABYLON.Vector3(x, yRoom, rTop), new BABYLON.Vector3(x, yRoom, rBottom)]);
        } else {
          const p1 = new BABYLON.Vector3(x, yRoom, rTop);
          const p2 = new BABYLON.Vector3(x, yRoom, rBottom);
          lines.push(...this._createDashedLineSegments(p1, p2, 0.08, 0.08));
        }
      }
      for (let z = startZ; z <= endZ + 0.001; z += step) {
        if (Math.abs(z) < 0.001) {
          axisLines.push([new BABYLON.Vector3(rLeft, yRoom, z), new BABYLON.Vector3(rRight, yRoom, z)]);
        } else {
          const p1 = new BABYLON.Vector3(rLeft, yRoom, z);
          const p2 = new BABYLON.Vector3(rRight, yRoom, z);
          lines.push(...this._createDashedLineSegments(p1, p2, 0.08, 0.08));
        }
      }
    });

    const isDeleteWall = !!isDeleteWallMode;
    if (lines.length) {
      const grid = BABYLON.MeshBuilder.CreateLineSystem('floor_grid_3d', { lines }, this.scene);
      grid.color = isDeleteWall ? BABYLON.Color3.FromHexString('#ff9999') : BABYLON.Color3.FromHexString('#c2cbd6');
      grid.alpha = isDeleteWall ? 0.12 : 0.08;
      grid.isPickable = false;
      grid.renderingGroupId = 0;
      this.grid3DHelpers.push(grid);
    }
    if (axisLines.length) {
      const axes = BABYLON.MeshBuilder.CreateLineSystem('floor_grid_3d_axes', { lines: axisLines }, this.scene);
      axes.color = isDeleteWall ? BABYLON.Color3.FromHexString('#ff4d4f') : BABYLON.Color3.FromHexString('#8fb8e8');
      axes.alpha = isDeleteWall ? 0.38 : 0.28;
      axes.isPickable = false;
      axes.renderingGroupId = 0;
      this.grid3DHelpers.push(axes);
    }
  }

  /**
   * 更新天空盒滤镜/背景颜色
   * @param {string} colorHex - 颜色十六进制值
   */
  updateSkyboxColor(colorHex) {
    this._skyboxColor = colorHex;
    if (this.skybox) {
      const mat = this.skybox.mesh?.material || this.skybox.material;
      if (mat) {
        mat.emissiveColor = BABYLON.Color3.FromHexString(colorHex);
      }
    }
  }

  setEnvironmentMaterials(skyDescriptor = null, groundDescriptor = null) {
    this._environmentSkyMaterial = skyDescriptor;
    this._environmentGroundMaterial = groundDescriptor;
    const skyMaterialKey = descriptorKey(skyDescriptor);
    const groundMaterialKey = descriptorKey(groundDescriptor);

    if (this.skybox && this._appliedSkyMaterialKey !== skyMaterialKey) {
      let finalSrc = SKY_TEXTURE_URL;
      let tintColor = null;
      let skyLightColor = '#d9ecff';

      if (skyDescriptor) {
        const normalized = MaterialResolver.normalizeMaterialDescriptor(skyDescriptor, '#d9ecff');
        const resolved = resolveMaterialAssetDescriptor(normalized);
        const isSkyTexture = resolved.src && resolved.src.split('/').pop().split('?')[0].includes('sky.png');
        
        if (resolved.kind === 'color' || (!resolved.src && resolved.color)) {
          const colorHex = resolved.color || '#d9ecff';
          finalSrc = createSolidColorDataUrl(colorHex);
          tintColor = colorHex;
          skyLightColor = colorHex;
        } else if ((resolved.kind === 'texture' || resolved.kind === 'emissive') && resolved.src && !isSkyTexture) {
          finalSrc = resolved.src;
        }

        if (resolved.kind !== 'color' && resolved.color && resolved.color.toLowerCase() !== '#ffffff') {
          tintColor = resolved.color;
        }
        if (resolved.skyLightColor) {
          skyLightColor = resolved.skyLightColor;
        }
      }

      const skyLight = BABYLON.Color3.FromHexString(skyLightColor);
      this.hemi.diffuse = skyLight;
      this.hemi.groundColor = skyLight.scale(0.55);
      if (this.sun) {
        const skyId = String(skyDescriptor?.id || skyDescriptor?.src || '').toLowerCase();
        if (skyId.includes('sunset') || skyId.includes('volcano') || skyId.includes('desert')) {
          this.sun.diffuse = new BABYLON.Color3(1.0, 0.88, 0.72);
          this.sun.intensity = 0.85;
        } else if (skyId.includes('starry') || skyId.includes('aurora')) {
          this.sun.diffuse = new BABYLON.Color3(0.82, 0.88, 1.0);
          this.sun.intensity = 0.55;
        } else {
          this.sun.diffuse = new BABYLON.Color3(1.0, 0.97, 0.92);
          this.sun.intensity = 0.78;
        }
      }

      if (this.skybox instanceof BABYLON.PhotoDome || this.skybox.photoTexture !== undefined) {
        const oldTexture = this.skybox.photoTexture;
        const nextTexture = new BABYLON.Texture(finalSrc, this.scene);
        nextTexture.wrapU = BABYLON.Texture.CLAMP_ADDRESSMODE;
        nextTexture.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
        this.skybox.photoTexture = nextTexture;
        if (oldTexture && oldTexture !== nextTexture && !oldTexture.isDisposed) {
          oldTexture.dispose();
        }
        const domeMat = this.skybox.mesh?.material;
        if (domeMat) {
          domeMat.emissiveColor = tintColor ? BABYLON.Color3.FromHexString(tintColor) : skyLight;
        }
      } else if (this.skybox.material) {
        const material = this.skybox.material;
        material.disableLighting = true;
        material.diffuseColor = new BABYLON.Color3(0, 0, 0);
        material.specularColor = new BABYLON.Color3(0, 0, 0);
        material.emissiveColor = tintColor ? BABYLON.Color3.FromHexString(tintColor) : skyLight;

        material.reflectionTexture?.dispose();
        const reflection = new BABYLON.Texture(finalSrc, this.scene);
        reflection.coordinatesMode = BABYLON.Texture.FIXED_EQUIRECTANGULAR_MODE;
        material.reflectionTexture = reflection;
      }
      this._appliedSkyMaterialKey = skyMaterialKey;
    }

    if (this.grassLawn && this._appliedGroundMaterialKey !== groundMaterialKey) {
      if (this.grassLawn.material) {
        this.grassLawn.material.dispose();
      }
      const desc = groundDescriptor || { kind: 'texture', src: GRASS_TEXTURE_URL, scale: 1.0, color: '#ffffff' };
      this.grassLawn.material = createBlueprintMaterial(
        this.scene,
        'grassLawnMat',
        desc,
        { isFloor: true, isEnvironmentGround: true, surfaceWidth: 120, surfaceHeight: 120 }
      );
      this._appliedGroundMaterialKey = groundMaterialKey;
    }
  }

  /**
   * 开启或关闭天空球与地面草地层
   * @param {boolean} enabled - 是否开启
   */
  setSkyboxEnabled(enabled) {
    if (enabled) {
      if (!this.skybox) {
        // 创建 PhotoDome 360 度全景天空球
        this.skybox = new BABYLON.PhotoDome('skyBox', SKY_TEXTURE_URL, { resolution: 32, size: SKYBOX_SIZE }, this.scene);
        if (this.skybox.mesh) {
          this.skybox.mesh.rotation.x = Math.PI; // 沿 X 轴旋转 180 度，修正贴图垂直翻转，确保蓝天白云在上方
          this.skybox.mesh.position.y = SKYBOX_HORIZON_OFFSET; // 抬高全景地平线，使天空贴图与草地边界对齐
          this.skybox.mesh.isPickable = false;
        }
        if (this.skybox.photoTexture) {
          this.skybox.photoTexture.wrapU = BABYLON.Texture.CLAMP_ADDRESSMODE;
          this.skybox.photoTexture.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
        }
      }
      if (this.skybox.mesh) {
        this.skybox.mesh.setEnabled(true);
      } else if (typeof this.skybox.setEnabled === 'function') {
        this.skybox.setEnabled(true);
      }

      if (!this.grassLawn) {
        // 创建 1 楼 grassLawn 草坪，大小从 1000 减小为 120
        this.grassLawn = BABYLON.MeshBuilder.CreateGround('grassLawn', { width: 120, height: 120 }, this.scene);
        this.grassLawn.receiveShadows = true; // 允许草地接收阴影
        this.grassLawn.position.y = -0.01; // 略微低于 0 米，防止同 1 楼地板发生 Z-fighting 闪烁
        this.grassLawn.isPickable = false; // 排除拾取
      }
      this.setEnvironmentMaterials(this._environmentSkyMaterial, this._environmentGroundMaterial);
      this.grassLawn.setEnabled(true);
    } else {
      if (this.skybox) {
        if (this.skybox.mesh) {
          this.skybox.mesh.setEnabled(false);
        } else if (typeof this.skybox.setEnabled === 'function') {
          this.skybox.setEnabled(false);
        }
      }
      if (this.grassLawn) {
        this.grassLawn.setEnabled(false);
      }
    }
  }

  /**
   * 设置 3D 相机平移速度
   * @param {number} scale - 速度倍率 (如 0.5 ~ 2.0)
   */
  set3DPanSpeed(scale) {
    const s = Math.max(0.1, Number(scale) || 1.0);
    this.camera.panningSensibility = 1200 / s;
  }

  /**
   * 设置 3D 相机旋转灵敏度
   * @param {number} scale - 灵敏度倍率 (如 0.5 ~ 2.0)
   */
  set3DRotateSpeed(scale) {
    const s = Math.max(0.1, Number(scale) || 1.0);
    this.camera.angularSensibilityX = 2500 / s;
    this.camera.angularSensibilityY = 2500 / s;
  }

  /**
   * 设置 3D 相机广角视场角 (FOV)
   * @param {number} fovDeg - 视场角度 (30° ~ 150°，默认 75°)
   */
  setCameraFOV(fovDeg) {
    const deg = Math.max(30, Math.min(150, Number(fovDeg) || 75));
    this.camera.fov = (deg * Math.PI) / 180;
  }

  /**
   * 设置反射质量档位 ('ultra' | 'high' | 'medium' | 'low')
   * ultra: 更高清像素动态反射
   * high: 高质量动态反射 (对应开启高级渲染)
   * medium: 基础动态反射 (默认档位，对应原本未开启高级渲染的模式)
   * low: 完全使用静态预制图片全景反射
   * @param {string} level
   */
  setReflectionQuality(level) {
    const validLevels = ['ultra', 'high', 'medium', 'low'];
    const quality = validLevels.includes(level) ? level : 'medium';
    this.reflectionQuality = quality;

    const testMap = typeof window !== 'undefined' ? window.testMap : null;
    if (testMap) {
      if (typeof testMap.setReflectionQuality === 'function') {
        testMap.setReflectionQuality(quality);
      } else if (quality === 'ultra' || quality === 'high') {
        if (typeof testMap.setAdvancedRendering === 'function') testMap.setAdvancedRendering(true);
      } else {
        if (typeof testMap.setAdvancedRendering === 'function') testMap.setAdvancedRendering(false);
      }
      if (typeof testMap.requestReflectionUpdate === 'function') {
        testMap.requestReflectionUpdate();
      }
    }
  }

  /**
   * 保持 StandardMaterial 下的自然 sRGB 明亮色调，避免 ACES 曲线压暗中间调
   * @private
   */
  _initImageProcessing() {
    const config = this.scene?.imageProcessingConfiguration;
    if (!config) return;
    config.isEnabled = true;
    config.toneMappingEnabled = false;
    config.contrast = 1.0;
    config.exposure = 1.0;
  }

  /**
   * 按档位配置柔和清爽的指数模糊软阴影，保留轻盈明亮的暗部过渡，避免室内发黑与墙角脏影
   * @private
   */
  _configureShadowGenerator(generator, quality, blurKernel = 24) {
    if (!generator) return;
    generator.usePercentageCloserFiltering = false;
    generator.useBlurExponentialShadowMap = true;
    generator.blurKernel = blurKernel;
    generator.bias = quality === 'ultra' ? 0.0005 : 0.0008;
    generator.normalBias = 0.02;
    generator.darkness = quality === 'ultra' ? 0.30 : (quality === 'high' ? 0.34 : 0.38);
  }

  /**
   * 设置阴影质量档位 ('ultra' | 'high' | 'medium' | 'off')
   * @param {string} level
   */
  setShadowQuality(level) {
    const validLevels = ['ultra', 'high', 'medium', 'off'];
    const quality = validLevels.includes(level) ? level : 'high';
    this.shadowQuality = quality;

    const testMap = typeof window !== 'undefined' ? window.testMap : null;
    if (testMap && typeof testMap.setShadowReceiveScope === 'function') {
      testMap.setShadowReceiveScope(quality);
    }

    if (!this.shadowGenerator || !this.sun) return;

    if (quality === 'off') {
      this.shadowGenerator.getShadowMap()?.renderList?.splice(0);
      return;
    }

    const mapSizes = { ultra: 2048, high: 1024, medium: 512 };
    const blurKernels = { ultra: 32, high: 20, medium: 12 };
    const size = mapSizes[quality] || 1024;
    const kernel = blurKernels[quality] || 12;

    const currentSize = this.shadowGenerator.getShadowMap()?.getSize()?.width;
    if (currentSize !== size) {
      this.shadowGenerator.dispose();
      this.shadowGenerator = new BABYLON.ShadowGenerator(size, this.sun);
    }
    this._configureShadowGenerator(this.shadowGenerator, quality, kernel);

    if (testMap && typeof testMap.populateShadowGenerator === 'function') {
      testMap.populateShadowGenerator(this.shadowGenerator, testMap.getCurrentFloorId());
    }
  }

  /**
   * 设置材质微表面细节档位 ('ultra' | 'high' | 'medium' | 'low')
   * 控制程序化法线贴图、反相高光图、涂料微噪点与各向异性过滤
   * @param {string} level
   */
  setSurfaceDetailLevel(level) {
    const validLevels = ['ultra', 'high', 'medium', 'low'];
    const detail = validLevels.includes(level) ? level : 'high';
    this.surfaceDetailLevel = detail;

    if (this.scene && !this.scene.isDisposed) {
      setSceneSurfaceDetailLevel(this.scene, detail);
    }
    const testMap = typeof window !== 'undefined' ? window.testMap : null;
    if (testMap && typeof testMap.setSurfaceDetailLevel === 'function') {
      testMap.setSurfaceDetailLevel(detail);
    }
  }

  /**
   * 设置光影后处理档位 ('ultra' | 'high' | 'medium' | 'low' | 'off')
   * 低/中档零额外 Pass（仅内联 ACES）；高/极高档按需开启半分辨率 Bloom + 静态胶片微颗粒 + 轻暗角
   * @param {string} level
   */
  setPostProcessQuality(level) {
    const validLevels = ['ultra', 'high', 'medium', 'low', 'off'];
    const quality = validLevels.includes(level) ? level : 'medium';
    this.postProcessQuality = quality;

    const shouldEnablePipeline = quality === 'high' || quality === 'ultra';
    if (!shouldEnablePipeline) {
      if (this.renderPipeline) {
        try {
          this.renderPipeline.dispose();
        } catch (_ignored) {
          // 忽略测试或已销毁场景的管线释放异常
        }
        this.renderPipeline = null;
      }
      this._initImageProcessing();
      if (this.graphicsPreset) {
        this._applyGraphicsResolution(this.graphicsPreset);
      }
      return;
    }

    if (!this.scene || !this.camera || this.scene.isDisposed) return;
    // NullEngine 等无真实 WebGL 上下文环境直接回退内联 ACES
    const hasWebGL = typeof this.engine?.getCaps === 'function' && !!this.engine._gl;
    if (!hasWebGL) {
      this._initImageProcessing();
      return;
    }

    if (!this.renderPipeline) {
      try {
        this.renderPipeline = new BABYLON.DefaultRenderingPipeline(
          'blueprintPostProcessPipeline',
          false,
          this.scene,
          [this.camera]
        );
      } catch (_ignored) {
        this.renderPipeline = null;
        this._initImageProcessing();
        return;
      }
    }

    const pipeline = this.renderPipeline;
    const isUltra = quality === 'ultra';
    pipeline.samples = isUltra ? 4 : 2;
    pipeline.fxaaEnabled = isUltra;

    // 保持自然清透的色彩，不强压暗部、不加暗角、不铺噪点颗粒
    pipeline.imageProcessingEnabled = true;
    if (pipeline.imageProcessing) {
      pipeline.imageProcessing.toneMappingEnabled = false;
      pipeline.imageProcessing.contrast = 1.03;
      pipeline.imageProcessing.exposure = 1.02;
      pipeline.imageProcessing.vignetteEnabled = false;
    }

    // 高阈值极克制半分辨率 Bloom（仅点亮高光灯具/壁炉/霓虹灯，不影响墙面与地板）
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.92;
    pipeline.bloomWeight = isUltra ? 0.18 : 0.14;
    pipeline.bloomKernel = isUltra ? 56 : 44;
    pipeline.bloomScale = 0.5;

    // 关闭胶片颗粒，避免纯色墙面与材质发麻发脏
    pipeline.grainEnabled = false;

    if (this.graphicsPreset) {
      this._applyGraphicsResolution(this.graphicsPreset);
    }
  }

  /**
   * 批量应用渲染设置对象（先设置后处理，再按需应用分辨率限幅、阴影、反射与材质细节）
   * @param {Object} [settings={}]
   */
  applyRenderSettings(settings = {}) {
    this.setPostProcessQuality(settings.postProcess ?? 'high');
    this.setGraphicsPreset(settings.graphicsPreset ?? 'high');
    this.setShadowQuality(settings.shadowQuality ?? 'high');
    this.setReflectionQuality(settings.reflectionQuality ?? 'medium');
    this.setSurfaceDetailLevel(settings.surfaceDetail ?? 'high');
  }

  /**
   * 统一设置四档渲染强度总控 ('low' | 'medium' | 'high' | 'ultra')
   * @param {string} level
   * @returns {Object} 应用后的细分档位快照
   */
  setRenderStrength(level) {
    const validLevels = ['ultra', 'high', 'medium', 'low'];
    const strength = validLevels.includes(level) ? level : 'high';
    this.renderStrength = strength;
    const preset = RENDER_STRENGTH_PRESETS[strength];
    this.setPostProcessQuality(preset.postProcess);
    this.setGraphicsPreset(preset.graphicsPreset);
    this.setShadowQuality(preset.shadowQuality);
    this.setReflectionQuality(preset.reflectionQuality);
    this.setSurfaceDetailLevel(preset.surfaceDetail);
    return { renderStrength: strength, ...preset };
  }

  /**
   * 根据画质预设与后处理开关应用安全的分辨率倍率，防止 2.0x 超采样与后处理叠加爆显存
   * @private
   */
  _applyGraphicsResolution(preset) {
    if (!this.engine) return;
    const hasHeavyPostProcess = this.postProcessQuality === 'high' || this.postProcessQuality === 'ultra';
    let targetDpr = 1.5;
    if (preset === 'ultra') targetDpr = hasHeavyPostProcess ? 1.5 : 2.0;
    else if (preset === 'high') targetDpr = hasHeavyPostProcess ? 1.25 : 1.5;
    else if (preset === 'medium') targetDpr = 1.0;
    else if (preset === 'low') targetDpr = 0.75;

    this.targetDpr = targetDpr;
    this.engine.setHardwareScalingLevel(1 / Math.max(0.5, targetDpr));
  }

  /**
   * 设置全局画质预设与分辨率倍率 ('ultra' | 'high' | 'medium' | 'low')
   * @param {string} level
   */
  setGraphicsPreset(level) {
    const validLevels = ['ultra', 'high', 'medium', 'low'];
    const preset = validLevels.includes(level) ? level : 'high';
    this.graphicsPreset = preset;
    this._applyGraphicsResolution(preset);
  }

  /**
   * 销毁渲染器，释放所有资源
   */
  dispose() {
    this.clear3DGrid();
    if (this.renderPipeline) {
      try {
        this.renderPipeline.dispose();
      } catch (_ignored) {
        // 忽略已释放管线
      }
      this.renderPipeline = null;
    }
    if (this.skybox) this.skybox.dispose();
    if (this.grassLawn) this.grassLawn.dispose();
    this.stopRenderLoop();
    this.scene.dispose();
    this.engine.dispose();
  }
}
