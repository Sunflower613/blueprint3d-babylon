import { getRoomVertices } from '../rooms/index.js';

/**
 * 空间拓扑与网格对齐相关算法
 */

/**
 * 基本网格值对齐计算
 * @param {number} value 原始坐标值
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @param {number} snapSize 网格尺寸
 * @returns {number} 对齐后的值
 */
export function snapValue(value, snapEnabled, snapSize) {
  if (!snapEnabled || !snapSize) return value;
  return Math.round(value / snapSize) * snapSize;
}

/**
 * 将坐标点对齐到最近的网格交点上（Vertex Alignment）
 * @param {{x: number, z: number}} world 原始世界坐标
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @param {number} snapSize 网格尺寸
 * @returns {{x: number, z: number}} 对齐后的坐标点
 */
export function snapWorldPoint(world, snapEnabled, snapSize) {
  return {
    x: Number(snapValue(world.x, snapEnabled, snapSize).toFixed(3)),
    z: Number(snapValue(world.z, snapEnabled, snapSize).toFixed(3))
  };
}

/**
 * 将坐标点对齐到网格格线的中点（Edge Segment Center Alignment）
 * @param {{x: number, z: number}} point 原始坐标点
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @param {number} snapSize 网格尺寸
 * @returns {{x: number, z: number}} 对齐后的坐标点
 */
export function snapToGridSegmentCenter(point, snapEnabled, snapSize) {
  if (!snapEnabled || !snapSize) return point;
  const S = snapSize;
  const x = point.x;
  const z = point.z;

  // 候选 1：对齐到横向网格的半格位置 (z 落在 j*S，x 落在以 0.5*S 为步长的位置，可对齐中点和格子交点)
  const x1 = Math.round(x / (0.5 * S)) * (0.5 * S);
  const z1 = Math.round(z / S) * S;
  const d1 = (x - x1) * (x - x1) + (z - z1) * (z - z1);

  // 候选 2：对齐到纵向网格的半格位置 (x 落在 k*S，z 落在以 0.5*S 为步长的位置，可对齐中点和格子交点)
  const x2 = Math.round(x / S) * S;
  const z2 = Math.round(z / (0.5 * S)) * (0.5 * S);
  const d2 = (x - x2) * (x - x2) + (z - z2) * (z - z2);

  if (d1 < d2) {
    return {
      x: Number(x1.toFixed(3)),
      z: Number(z1.toFixed(3))
    };
  } else {
    return {
      x: Number(x2.toFixed(3)),
      z: Number(z2.toFixed(3))
    };
  }
}

/**
 * 将数值进行网格吸附并格式化为最多保留三位小数
 * @param {number} value 原始数值
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @param {number} snapSize 网格尺寸
 * @returns {number} 吸附格式化后的数值
 */
export const WALL_ROOF_SNAP_SIZE = 0.5;

export function snapNumber(value, snapEnabled, snapSize) {
  return Number(snapValue(value, snapEnabled, snapSize).toFixed(3));
}

/**
 * 墙体与屋顶专用的 0.5m 数值对齐
 * @param {number} value 原始数值
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @returns {number} 对齐后的数值
 */
export function snapWallRoofNumber(value, snapEnabled) {
  return snapNumber(value, snapEnabled, WALL_ROOF_SNAP_SIZE);
}

/**
 * 墙体与屋顶专用的 0.5m 坐标点对齐
 * @param {{x: number, z: number}} world 原始世界坐标
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @returns {{x: number, z: number}} 对齐后的坐标点
 */
export function snapWallRoofPoint(world, snapEnabled) {
  return snapWorldPoint(world, snapEnabled, WALL_ROOF_SNAP_SIZE);
}

/**
 * 计算自动屋顶的位置和大小
 * @param {Object} room 房间对象（可选）
 * @param {{x: number, z: number}} defaultPos 默认位置（当没有房间时）
 * @param {number} wallThickness 墙体厚度
 * @returns {{x: number, z: number, width: number, depth: number}} 屋顶的位置和尺寸
 */
export function calculateAutoRoofBounds(room, defaultPos, wallThickness = 0.15) {
  if (room) {
    return {
      x: room.x,
      z: room.z,
      width: room.width + wallThickness,
      depth: room.depth + wallThickness
    };
  }
  return {
    x: defaultPos.x,
    z: defaultPos.z,
    width: 6,
    depth: 6
  };
}

/**
 * 计算点到单个围栏上的投影 T 值及距离，支持网格吸附
 * @param {{x: number, z: number}} point 世界坐标点
 * @param {Object} fence 围栏对象
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @param {number} snapSize 网格尺寸
 * @returns {{t: number, distance: number}} 投影 T 值和距离
 */
export function projectPointToFence(point, fence, snapEnabled, snapSize) {
  const [ax, az] = fence.from;
  const [bx, bz] = fence.to;
  const fdx = bx - ax;
  const fdz = bz - az;
  const lenSq = fdx * fdx + fdz * fdz;
  if (lenSq <= 0.001) return { t: 0.5, distance: Infinity };

  const rawT = Math.max(0.01, Math.min(0.99, ((point.x - ax) * fdx + (point.z - az) * fdz) / lenSq));
  const rawProjX = ax + fdx * rawT;
  const rawProjZ = az + fdz * rawT;
  const rawDistance = Math.hypot(point.x - rawProjX, point.z - rawProjZ);

  let t = rawT;
  if (snapEnabled && snapSize) {
    const rawCenterX = ax + fdx * t;
    const rawCenterZ = az + fdz * t;
    const snapped = snapToGridSegmentCenter({ x: rawCenterX, z: rawCenterZ }, snapEnabled, snapSize);
    t = Math.max(0.01, Math.min(0.99, ((snapped.x - ax) * fdx + (snapped.z - az) * fdz) / lenSq));
  }

  return { t, distance: rawDistance };
}

/**
 * 从围栏列表中寻找距离指定位置最近的围栏轨道
 * @param {{x: number, z: number}} point 鼠标/光标世界坐标
 * @param {Array<Object>} fences 候选围栏列表
 * @param {boolean} snapEnabled 是否开启对齐网格
 * @param {number} snapSize 网格尺寸
 * @returns {{fence: Object|null, t: number, distance: number}} 最近的围栏、投影 T 值和距离
 */
export function findNearestFenceTrack(point, fences, snapEnabled, snapSize) {
  let nearestFence = null;
  let nearestDist = Infinity;
  let projectionT = 0.5;

  for (const fence of fences) {
    const { t, distance } = projectPointToFence(point, fence, snapEnabled, snapSize);
    if (distance < nearestDist) {
      nearestDist = distance;
      nearestFence = fence;
      projectionT = t;
    }
  }

  return { fence: nearestFence, t: projectionT, distance: nearestDist };
}

const INCHES_PER_UNIT = 39.37;

/**
 * 判断是否为卧室大家具
 * @param {string} type
 * @returns {boolean}
 */
export function isBigBedroomItem(type) {
  return type.includes('bed') || type.includes('crib') || type === 'mattress' || type === 'vanity' || type === 'hammock';
}

/**
 * 判断是否为厨卫大家电或大盆水槽
 * @param {string} type
 * @returns {boolean}
 */
export function isBigKitchenBathItem(type) {
  return type === 'fridge' || type === 'toilet' || type === 'bathtub' || 
         type === 'washing_machine' || type === 'top_load_washing_machine' || type === 'stove' || type === 'shower_cabin' || 
         type === 'dishwasher' || type === 'water_dispenser' || type === 'range_hood' ||
         type === 'sink_kitchen' || type === 'sink_cabinet' || type === 'sink_bathroom';
}

/**
 * 判断某个家具物品是否可以放置在桌子上方
 * @param {Object} item 待放置的物品
 * @param {Object} definition 该物品的家具定义
 * @returns {boolean} 是否可以放置在桌子上
 */
export function canPlaceOnTable(item, definition) {
  if (!definition) return false;
  if (definition.placeType === 'wall' || definition.placeType === 'ceiling') {
    return false;
  }
  
  const type = definition.type || '';
  const category = definition.category || '';
  
  // 1. 桌子、柜架大类本身不能摆放在别的桌上
  if (isTabletopSurfaceDefinition(definition) || category === 'storage' || isHangingRodDefinition(definition)) {
    return false;
  }
  
  // 2. 椅子、坐具类（seating）除 cushion（靠枕）外通常都不能摆在桌上
  if (category === 'seating') {
    if (type !== 'cushion') {
      return false;
    }
  }
  
  // 3. 卧室大类过滤：大件床铺及梳妆台/吊网不能摆放，其余精细摆件（如化妆品、香水、眼影盒、文具等）允许吸附
  if (category === 'bedroom') {
    if (isBigBedroomItem(type)) {
      return false;
    }
  }
  
  // 4. 厨卫大类过滤：大件电器与大盆（如冰箱、马桶、浴缸、洗衣机、淋浴房等）不能摆放，其余小厨电与洗漱用品（如咖啡机、面包机、洗手液、茶杯组、水果盘等）允许吸附
  if (category === 'kitchen-bath' || category === 'kitchen' || category === 'bathroom') {
    if (isBigKitchenBathItem(type)) {
      return false;
    }
  }
  
  // 5. 灯具大类过滤：落地灯不能摆放，台灯/壁灯小灯具允许吸附
  if (category === 'lighting') {
    if (type.includes('floor')) {
      return false;
    }
    if (!type.includes('lamp') && !type.includes('light')) {
      return false;
    }
  }
  
  
  // 6. Textiles 大类过滤：除了 cushion（靠枕）以外，其余 textiles（如地毯等）均不能摆放在桌子上
  if (category === 'textiles') {
    if (type !== 'cushion') {
      return false;
    }
  }

  // 7. 统一尺寸限制：宽度限制放宽到32英寸以容纳30英寸的满层书籍摆件，深度限制保持24英寸
  const isMeterDef = definition.unit === 'm';
  const wInches = item.width ? item.width * INCHES_PER_UNIT : (isMeterDef ? definition.defaultSize.width * INCHES_PER_UNIT : definition.defaultSize.width);
  const dInches = item.depth ? item.depth * INCHES_PER_UNIT : (isMeterDef ? definition.defaultSize.depth * INCHES_PER_UNIT : definition.defaultSize.depth);
  if (wInches > 32 || dInches > 24) {
    return false;
  }
  return true;
}

/**
 * 判断家具是否提供可承载小物件的桌面。
 * 显式能力标记允许户外等分类中的桌子复用桌面吸附与随动特性。
 * @param {Object} definition 家具定义
 * @returns {boolean}
 */
export function isTabletopSurfaceDefinition(definition) {
  return !!definition && (definition.category === 'tables' || definition.tabletopSurface === true);
}

/**
 * 检测垂直网格线 x_grid 上是否有一面垂直墙体阻挡当前家具
 * @param {number} x_grid - 要检测的垂直网格线坐标
 * @param {number} targetZ - 家具当前目标位置 Z 坐标
 * @param {number} halfD - 家具在当前旋转状态下的半深尺寸（Z轴跨度）
 * @param {Array<Object>} walls - 墙体对象列表
 * @returns {boolean}
 */
export function hasVerticalWallAt(x_grid, targetZ, halfD, walls) {
  const tolerance = 0.05; // 允许的误差范围
  for (const wall of walls) {
    const [x1, z1] = wall.from;
    const [x2, z2] = wall.to;
    // 垂直墙体
    if (Math.abs(x1 - x2) < 0.01) {
      const wallX = (x1 + x2) / 2;
      if (Math.abs(x_grid - wallX) < tolerance) {
        // 检查 Z 方向是否有重叠
        const minZ = Math.min(z1, z2);
        const maxZ = Math.max(z1, z2);
        if (targetZ + halfD >= minZ - tolerance && targetZ - halfD <= maxZ + tolerance) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * 检测水平网格线 z_grid 上是否有一面水平墙体阻挡当前家具
 * @param {number} z_grid - 要检测的水平网格线坐标
 * @param {number} targetX - 家具当前目标位置 X 坐标
 * @param {number} halfW - 家具在当前旋转状态下的半宽尺寸（X轴跨度）
 * @param {Array<Object>} walls - 墙体对象列表
 * @returns {boolean}
 */
export function hasHorizontalWallAt(z_grid, targetX, halfW, walls) {
  const tolerance = 0.05; // 允许的误差范围
  for (const wall of walls) {
    const [x1, z1] = wall.from;
    const [x2, z2] = wall.to;
    // 水平墙体
    if (Math.abs(z1 - z2) < 0.01) {
      const wallZ = (z1 + z2) / 2;
      if (Math.abs(z_grid - wallZ) < tolerance) {
        // 检查 X 方向是否有重叠
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        if (targetX + halfW >= minX - tolerance && targetX - halfW <= maxX + tolerance) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * 统一处理拖拽位置的网格吸附与特殊挂墙/贴壁吸附计算
 * @returns {{x: number, z: number}}
 */
export function calculateSnappedPosition({
  item,
  definition,
  x,
  z,
  snapSize,
  wallThickness,
  walls,
  shouldSnapToEdge,
  inchesToWorld
}) {
  let finalX = x;
  let finalZ = z;

  if (shouldSnapToEdge) {
    // 贴墙家具：边缘对齐网格线，并对有墙体的地方向内侧偏移 wallThickness / 2 避免嵌进墙里
    // item.width/depth 是 FloorplanDocument 规范化后的米制实例尺寸，不能再次按英寸换算。
    // 仅当实例尺寸缺失时，才根据家具定义的 unit 解析默认值。
    const itemSize = getItemSizeInMetres(item, definition);
    const w_world = itemSize.width;
    const d_world = itemSize.depth;
    const rotation = item.rotation || 0;

    // 根据当前旋转弧度，计算家具包围盒投影到世界坐标 X、Z 轴的实际半宽与半深尺寸
    const cosVal = Math.abs(Math.cos(rotation));
    const sinVal = Math.abs(Math.sin(rotation));
    const halfW = (w_world / 2) * cosVal + (d_world / 2) * sinVal;
    const halfD = (w_world / 2) * sinVal + (d_world / 2) * cosVal;

    // X轴：分别计算左边缘与右边缘吸附的目标网格线
    const x_grid_left = Math.round((x - halfW) / snapSize) * snapSize;
    const x_grid_right = Math.round((x + halfW) / snapSize) * snapSize;

    // 检查对应的目标网格线处是否有墙体
    const hasWallLeft = hasVerticalWallAt(x_grid_left, z, halfD, walls);
    const hasWallRight = hasVerticalWallAt(x_grid_right, z, halfD, walls);

    // 如果网格线处有墙，吸附坐标需要向内侧收缩 wallThickness / 2
    const offsetLeft = hasWallLeft ? wallThickness / 2 : 0;
    const offsetRight = hasWallRight ? wallThickness / 2 : 0;

    const snapLeft = x_grid_left + offsetLeft + halfW;
    const snapRight = x_grid_right - offsetRight - halfW;
    finalX = Math.abs(snapLeft - x) < Math.abs(snapRight - x) ? snapLeft : snapRight;

    // Z轴：分别计算下边缘与上边缘吸附的目标网格线
    const z_grid_bottom = Math.round((z - halfD) / snapSize) * snapSize;
    const z_grid_top = Math.round((z + halfD) / snapSize) * snapSize;

    // 检查对应的目标网格线处是否有墙体
    const hasWallBottom = hasHorizontalWallAt(z_grid_bottom, x, halfW, walls);
    const hasWallTop = hasHorizontalWallAt(z_grid_top, x, halfW, walls);

    // 如果网格线处有墙，吸附坐标需要向内侧收缩 wallThickness / 2
    const offsetBottom = hasWallBottom ? wallThickness / 2 : 0;
    const offsetTop = hasWallTop ? wallThickness / 2 : 0;

    const snapBottom = z_grid_bottom + offsetBottom + halfD;
    const snapTop = z_grid_top - offsetTop - halfD;
    finalZ = Math.abs(snapBottom - z) < Math.abs(snapTop - z) ? snapBottom : snapTop;
  } else {
    // 常规家具：中心点对齐格子中心
    finalX = Math.round((x - snapSize / 2) / snapSize) * snapSize + snapSize / 2;
    finalZ = Math.round((z - snapSize / 2) / snapSize) * snapSize + snapSize / 2;
  }

  return { x: finalX, z: finalZ };
}

/**
 * 统一获取家具物品的物理大小（米），已包含 scale 缩放
 * @param {Object} item - 家具物品对象
 * @param {Object} definition - 家具物品的规格定义
 * @returns {{width: number, depth: number, height: number}} 物理大小
 */
export function getItemSizeInMetres(item, definition) {
  if (!definition) return { width: 0, depth: 0, height: 0 };
  const scale = Number(item?.scale || 1);
  const isMeterDef = definition.unit === 'm';

  const defW = isMeterDef ? definition.defaultSize.width : definition.defaultSize.width / INCHES_PER_UNIT;
  const defD = isMeterDef ? definition.defaultSize.depth : definition.defaultSize.depth / INCHES_PER_UNIT;
  const defH = isMeterDef ? definition.defaultSize.height : definition.defaultSize.height / INCHES_PER_UNIT;

  const w = item?.width !== undefined && item?.width !== null ? item.width : defW;
  const d = item?.depth !== undefined && item?.depth !== null ? item.depth : defD;
  const h = item?.height !== undefined && item?.height !== null ? item.height : defH;

  return {
    width: Number(w || 0) * scale,
    depth: Number(d || 0) * scale,
    height: Number(h || 0) * scale
  };
}

/**
 * 寻找指定物品下方的桌子或储物柜
 * @param {Object} item 目标物品
 * @param {Array<Object>} items 全局物品列表
 * @param {string} currentFloorId 当前楼层ID
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Object|null} 下方最高的桌子或储物柜对象
 */
export function findTableBelow(item, items, currentFloorId, getFurnitureDefinition) {
  const allItems = items || [];
  const itemFloorId = item.floorId || currentFloorId;
  const itemElev = item.elevation ?? 0;
  
  const candidates = [];
  
  for (const other of allItems) {
    if (other.id === item.id) continue;
    if (other.floorId !== itemFloorId) continue;
    
    const otherDef = getFurnitureDefinition(other.type);
    if (!otherDef) continue;
    
    if (!isTabletopSurfaceDefinition(otherDef) && otherDef.category !== 'storage') {
      continue;
    }
    if (otherDef.placeType === 'ceiling') {
      continue;
    }
    
    const cx = other.x;
    const cz = other.z;
    const angle = other.rotation || 0;
    
    const dx = item.x - cx;
    const dz = item.z - cz;
    
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    
    const size = getItemSizeInMetres(other, otherDef);
    const halfW = size.width / 2;
    const halfD = size.depth / 2;
    
    if (Math.abs(localX) <= halfW && Math.abs(localZ) <= halfD) {
      const bottom = other.elevation || 0;
      const surface = bottom + size.height;
      candidates.push({
        item: other,
        bottom,
        surface,
        size
      });
    }
  }
  
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0].item;

  // 存在多个相同 (X,Z) 重叠的台面/悬浮搁板时，优先考虑在 Y 轴上下阈值以内的候选对象
  const validCandidates = candidates.filter((c) => {
    return itemElev >= c.bottom - 0.3 && itemElev <= c.surface + 0.8;
  });

  const pool = validCandidates.length > 0 ? validCandidates : candidates;

  // 根据当前物体的离地高度 itemElev 筛选垂直距离 |itemElev - surface| 最小的最贴近台面
  pool.sort((a, b) => {
    const distA = Math.abs(itemElev - a.surface);
    const distB = Math.abs(itemElev - b.surface);
    if (Math.abs(distA - distB) < 1e-4) {
      return a.surface - b.surface;
    }
    return distA - distB;
  });

  return pool[0].item;
}

/**
 * 寻找离指定假人最近的座椅交互点
 * @param {Object} mannequinItem 假人（或其它）物体
 * @param {Array<Object>} items 全局物体列表
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Object|null} 最近的座椅信息
 */
export function findNearestSeat(mannequinItem, items, getFurnitureDefinition) {
  let nearest = null;
  let minDistance = 1.2; // 1.2 米以内判定为附近
  
  const allItems = items || [];
  allItems.forEach((other) => {
    const definition = getFurnitureDefinition(other.type);
    if (!definition || !definition.interaction || typeof definition.interaction.getInteractionPoints !== 'function') return;
    
    const otherSize = getItemSizeInMetres(other, definition);
    
    const localPoints = definition.interaction.getInteractionPoints(otherSize);
    localPoints.forEach((p, index) => {
      // XZ 平面投影
      const cos = Math.cos(other.rotation || 0);
      const sin = Math.sin(other.rotation || 0);
      const wx = other.x + p.x * cos + p.z * sin;
      const wz = other.z - p.x * sin + p.z * cos;
      const wy = (other.elevation || 0) + p.y;
      
      const dx = mannequinItem.x - wx;
      const dz = mannequinItem.z - wz;
      const dist = Math.sqrt(dx * dx + dz * dz);
      
      if (dist < minDistance) {
        minDistance = dist;
        nearest = {
          item: other,
          pointIndex: index,
          pointType: definition.interaction.type,
          worldPos: { x: wx, y: wy, z: wz }
        };
      }
    });
  });
  
  return nearest;
}

/**
 * 计算点到线段在 XZ 平面上的几何距离
 */
export function pointToSegmentDistance(p, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz;
  if (l2 === 0) return Math.hypot(p.x - a[0], p.z - a[1]);
  let t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / l2;
  t = Math.max(0, Math.min(1, t));
  const projX = a[0] + t * dx;
  const projZ = a[1] + t * dz;
  return Math.hypot(p.x - projX, p.z - projZ);
}

/**
 * 检查边缘中点是否靠近任何墙体
 */
export function isEdgeWallFree(p1, p2, walls) {
  const mid = { x: (p1.x + p2.x) / 2, z: (p1.z + p2.z) / 2 };
  for (const wall of walls) {
    const dist = pointToSegmentDistance(mid, wall.from, wall.to);
    if (dist < 0.15) {
      return false;
    }
  }
  return true;
}

/**
 * 遍历并计算所有暴露（没有挨着墙）的自由地板边缘
 */
export function getFreeFloorEdges(rooms, walls) {
  const edges = [];
  rooms.forEach(room => {
    const vertices = getRoomVertices(room);
    if (!vertices || vertices.length < 3) return;
    const n = vertices.length;
    for (let i = 0; i < n; i++) {
      const p1 = vertices[i];
      const p2 = vertices[(i + 1) % n];
      if (isEdgeWallFree(p1, p2, walls)) {
        const isDuplicate = edges.some(e => 
          (Math.hypot(e.p1.x - p1.x, e.p1.z - p1.z) < 0.05 && Math.hypot(e.p2.x - p2.x, e.p2.z - p2.z) < 0.05) ||
          (Math.hypot(e.p1.x - p2.x, e.p1.z - p2.z) < 0.05 && Math.hypot(e.p2.x - p1.x, e.p2.z - p1.z) < 0.05)
        );
        if (!isDuplicate) {
          edges.push({ p1: { x: p1.x, z: p1.z }, p2: { x: p2.x, z: p2.z } });
        }
      }
    }
  });
  return edges;
}

/**
 * 楼梯扶手多段分段与高度、角度轨迹走向计算几何算法
 */
export function getStairsRailingSegments(stairs, testMap) {
  const segments = [];
  if (!stairs) return segments;

  const width = Math.max(0.1, Number(stairs.width || 0.6));
  const depth = Math.max(0.1, Number(stairs.depth || 0.2));
  const height = testMap.getStairsAutoHeight(stairs);

  function getWordPos(lx, lz) {
    const rot = stairs.rotation || 0;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    // 与 Babylon.js 左手坐标系 (group.rotation.y) 保持严格的 3D 转换一致
    const wx = (stairs.x || 0) + lx * cos + lz * sin;
    const wz = (stairs.z || 0) - lx * sin + lz * cos;
    return [wx, wz];
  }

  const subtype = stairs.subtype || 'straight';
  const flipX = stairs.mirrored ? -1 : 1;

  if (subtype === 'straight' || subtype === 'floating') {
    const tilt = Math.atan2(height, depth);
    const yOffset = height / 2;

    segments.push({
      sectionId: `${stairs.id}_left`,
      from: getWordPos(-width / 2, -depth / 2),
      to: getWordPos(-width / 2, depth / 2),
      tilt,
      yOffset
    });

    segments.push({
      sectionId: `${stairs.id}_right`,
      from: getWordPos(width / 2, -depth / 2),
      to: getWordPos(width / 2, depth / 2),
      tilt,
      yOffset
    });
  } else if (subtype === 'lshape') {
    const n1 = Math.max(1, Math.min(stairs.steps || 9, stairs.cornerStep ?? Math.floor((stairs.steps || 9) / 2)));
    const stepHeight = height / (stairs.steps || 9);
    const landHeight = stepHeight * n1;
    const runBeforeCorner = Math.max(0.2, Number(stairs.runBeforeCorner ?? (depth - width)));
    const runAfterCorner = Math.max(0.2, Number(stairs.runAfterCorner ?? (depth - width)));
    const landingZ = runBeforeCorner / 2;

    const l1Depth = runBeforeCorner;
    const tilt1 = Math.atan2(landHeight, l1Depth);
    const yOffset1 = landHeight / 2;

    // 第一段楼梯
    segments.push({
      sectionId: `${stairs.id}_l1_left`,
      from: getWordPos(-width / 2, -(runBeforeCorner + width) / 2),
      to: getWordPos(-width / 2, landingZ - width / 2),
      tilt: tilt1,
      yOffset: yOffset1
    });

    segments.push({
      sectionId: `${stairs.id}_l1_right`,
      from: getWordPos(width / 2, -(runBeforeCorner + width) / 2),
      to: getWordPos(width / 2, landingZ - width / 2),
      tilt: tilt1,
      yOffset: yOffset1
    });

    // 第二段楼梯
    const l2Length = runAfterCorner;
    const tilt2 = Math.atan2(height - landHeight, l2Length);
    const yOffset2 = landHeight + (height - landHeight) / 2;
    const lxStart = (width / 2) * flipX;
    const lxEnd = (width / 2 + runAfterCorner) * flipX;

    segments.push({
      sectionId: `${stairs.id}_l2_front`,
      from: getWordPos(lxStart, landingZ + width / 2),
      to: getWordPos(lxEnd, landingZ + width / 2),
      tilt: tilt2,
      yOffset: yOffset2
    });

    segments.push({
      sectionId: `${stairs.id}_l2_back`,
      from: getWordPos(lxStart, landingZ - width / 2),
      to: getWordPos(lxEnd, landingZ - width / 2),
      tilt: tilt2,
      yOffset: yOffset2
    });
  } else if (subtype === 'ushape') {
    const halfSteps = Math.floor((stairs.steps || 9) / 2);
    const slotW = stairs.uSlotWidth ?? 0.1;
    const voidL = stairs.uVoidLength ?? (depth - 1);
    const landDepth = Math.max(0.4, Math.min(depth - 0.2, depth - voidL));
    const stepHeight = (height / 2) / halfSteps;
    const landHeight = height / 2;

    const u1Depth = depth - landDepth;
    const tilt1 = Math.atan2(landHeight, u1Depth);
    const yOffset1 = landHeight / 2;

    // 第一段楼梯
    segments.push({
      sectionId: `${stairs.id}_u1_outer`,
      from: getWordPos(-width / 2, -depth / 2),
      to: getWordPos(-width / 2, depth / 2 - landDepth),
      tilt: tilt1,
      yOffset: yOffset1
    });

    segments.push({
      sectionId: `${stairs.id}_u1_inner`,
      from: getWordPos(-slotW / 2, -depth / 2),
      to: getWordPos(-slotW / 2, depth / 2 - landDepth),
      tilt: tilt1,
      yOffset: yOffset1
    });

    // 第二段楼梯
    const tilt2 = Math.atan2(height - landHeight, u1Depth);
    const yOffset2 = landHeight + (height - landHeight) / 2;

    segments.push({
      sectionId: `${stairs.id}_u2_inner`,
      from: getWordPos(slotW / 2, depth / 2 - landDepth),
      to: getWordPos(slotW / 2, -depth / 2),
      tilt: tilt2,
      yOffset: yOffset2
    });

    segments.push({
      sectionId: `${stairs.id}_u2_outer`,
      from: getWordPos(width / 2, depth / 2 - landDepth),
      to: getWordPos(width / 2, -depth / 2),
      tilt: tilt2,
      yOffset: yOffset2
    });

    // 平台
    segments.push({
      sectionId: `${stairs.id}_landing`,
      from: getWordPos(-width / 2, depth / 2),
      to: getWordPos(width / 2, depth / 2),
      tilt: 0,
      yOffset: landHeight
    });
  } else if (subtype === 'spiral') {
    const radius = Math.max(width, depth) / 2;
    const totalRad = ((stairs.spiralDegrees ?? 360) * Math.PI) / 180;
    const N = Math.max(6, Math.round((totalRad / Math.PI) * 12));

    for (let i = 0; i < N; i++) {
      const angStart = (i / N) * totalRad;
      const angEnd = ((i + 1) / N) * totalRad;

      const lx1 = radius * Math.sin(angStart) * flipX;
      const lz1 = -radius * Math.cos(angStart);
      const y1 = (i / N) * height;

      const lx2 = radius * Math.sin(angEnd) * flipX;
      const lz2 = -radius * Math.cos(angEnd);
      const y2 = ((i + 1) / N) * height;

      const fromPos = getWordPos(lx1, lz1);
      const toPos = getWordPos(lx2, lz2);
      const len = Math.hypot(lx2 - lx1, lz2 - lz1);
      const tilt = Math.atan2(y2 - y1, len);
      const yOffset = (y1 + y2) / 2;

      segments.push({
        sectionId: `${stairs.id}_outer`,
        from: fromPos,
        to: toPos,
        tilt: tilt,
        yOffset: yOffset,
        skipStartPost: false,
        skipEndPost: i < N - 1
      });
    }
  } else if (subtype === 'curved') {
    const outerR = depth;
    const innerR = Math.max(0.2, depth - width);
    const totalRad = ((stairs.spiralDegrees ?? 90) * Math.PI) / 180;
    const N = Math.max(6, Math.round((totalRad / Math.PI) * 12));

    for (let i = 0; i < N; i++) {
      const angStart = (i / N) * totalRad;
      const angEnd = ((i + 1) / N) * totalRad;
      const y1 = (i / N) * height;
      const y2 = ((i + 1) / N) * height;

      // 外侧
      const olx1 = (-width / 2 + outerR * Math.sin(angStart)) * flipX;
      const olz1 = -depth / 2 + outerR * Math.cos(angStart);
      const olx2 = (-width / 2 + outerR * Math.sin(angEnd)) * flipX;
      const olz2 = -depth / 2 + outerR * Math.cos(angEnd);

      const ofrom = getWordPos(olx1, olz1);
      const oto = getWordPos(olx2, olz2);
      const olen = Math.hypot(olx2 - olx1, olz2 - olz1);
      const otilt = Math.atan2(y2 - y1, olen);
      const oyOffset = (y1 + y2) / 2;

      segments.push({
        sectionId: `${stairs.id}_outer`,
        from: ofrom,
        to: oto,
        tilt: otilt,
        yOffset: oyOffset,
        skipStartPost: false,
        skipEndPost: i < N - 1
      });

      // 内侧
      const ilx1 = (-width / 2 + innerR * Math.sin(angStart)) * flipX;
      const ilz1 = -depth / 2 + innerR * Math.cos(angStart);
      const ilx2 = (-width / 2 + innerR * Math.sin(angEnd)) * flipX;
      const ilz2 = -depth / 2 + innerR * Math.cos(angEnd);

      const ifrom = getWordPos(ilx1, ilz1);
      const ito = getWordPos(ilx2, ilz2);
      const ilen = Math.hypot(ilx2 - ilx1, ilz2 - ilz1);
      const itilt = Math.atan2(y2 - y1, ilen);
      const iyOffset = (y1 + y2) / 2;

      segments.push({
        sectionId: `${stairs.id}_inner`,
        from: ifrom,
        to: ito,
        tilt: itilt,
        yOffset: iyOffset,
        skipStartPost: false,
        skipEndPost: i < N - 1
      });
    }
  } else if (subtype === 'ladder') {
    segments.push({
      sectionId: `${stairs.id}_left`,
      from: getWordPos(-width / 2, -depth / 2),
      to: getWordPos(-width / 2, depth / 2),
      tilt: 0,
      yOffset: height / 2
    });
    segments.push({
      sectionId: `${stairs.id}_right`,
      from: getWordPos(width / 2, -depth / 2),
      to: getWordPos(width / 2, depth / 2),
      tilt: 0,
      yOffset: height / 2
    });
  } else {
    const tilt = Math.atan2(height, depth);
    const yOffset = height / 2;

    segments.push({
      sectionId: `${stairs.id}_left`,
      from: getWordPos(-width / 2, -depth / 2),
      to: getWordPos(-width / 2, depth / 2),
      tilt,
      yOffset
    });

    segments.push({
      sectionId: `${stairs.id}_right`,
      from: getWordPos(width / 2, -depth / 2),
      to: getWordPos(width / 2, depth / 2),
      tilt,
      yOffset
    });
  }

  return segments;
}

/**
 * 寻找与目标物体在水平投影（XZ 平面）上重合或靠近的储物架（如实用书架、鞋架、展示柜、格子柜、转角架）
 * @param {Object} item 目标物品
 * @param {Array<Object>} items 全局物品列表
 * @param {string} currentFloorId 当前楼层ID
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Object|null} 靠近的储物架对象
 */
export function findBookshelfNearby(item, items, currentFloorId, getFurnitureDefinition) {
  let nearestBookshelf = null;
  let minDistance = Infinity;
  
  const allItems = items || [];
  const itemFloorId = item.floorId || currentFloorId;
  const snapMargin = 0.30; // 30 厘米吸附判定宽容度，显著降低拖拽偏差导致吸附失败的概率

  const supportedTypes = ['bookshelf', 'shoerack', 'corner_shelf', 'display_cabinet', 'grid_cabinet'];

  for (const other of allItems) {
    if (other.id === item.id) continue;
    if (other.floorId !== itemFloorId) continue;
    
    const otherDef = getFurnitureDefinition(other.type);
    if (!otherDef || !supportedTypes.includes(otherDef.type)) continue;
    
    const cx = other.x;
    const cz = other.z;
    const angle = other.rotation || 0;
    
    const dx = item.x - cx;
    const dz = item.z - cz;
    
    // 转换至储物架的局部坐标系
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    
    const size = getItemSizeInMetres(other, otherDef);
    const halfW = size.width / 2;
    const halfD = size.depth / 2;
    
    // 如果小物体在储物架投影范围内（加上宽容裕量）
    if (Math.abs(localX) <= halfW + snapMargin && Math.abs(localZ) <= halfD + snapMargin) {
      const dist = Math.hypot(localX, localZ);
      if (dist < minDistance) {
        minDistance = dist;
        nearestBookshelf = other;
      }
    }
  }
  return nearestBookshelf;
}

/**
 * 计算物品吸附到储物架时的世界坐标和旋转
 * @param {Object} item 待吸附物品
 * @param {Object} bookshelf 目标储物架
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Object|null} 吸附后的坐标姿态 { x, z, elevation, rotation }
 */
export function snapToBookshelf(item, bookshelf, getFurnitureDefinition) {
  const bookshelfDef = getFurnitureDefinition(bookshelf.type);
  if (!bookshelfDef) return null;
  
  const bSize = getItemSizeInMetres(bookshelf, bookshelfDef);
  const bWidth = bSize.width;
  
  // 换算为世界 y 高度（米）列表
  const worldShelvesY = getShelfLayerHeights(bookshelf, getFurnitureDefinition);
  if (worldShelvesY.length === 0) return null;
  
  // 小物体当前的世界 Y 坐标（米）
  const itemYWorld = item.elevation || 0;
  
  // 寻找最接近的搁板表面高度
  let closestShelfY = worldShelvesY[0];
  let minDiff = Infinity;
  worldShelvesY.forEach(y => {
    const diff = Math.abs(itemYWorld - y);
    if (diff < minDiff) {
      minDiff = diff;
      closestShelfY = y;
    }
  });
  
  // 限制 X, Z 局部坐标
  const cx = bookshelf.x;
  const cz = bookshelf.z;
  const angle = bookshelf.rotation || 0;
  
  const dx = item.x - cx;
  const dz = item.z - cz;
  
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const localX = dx * cos - dz * sin;
  
  // 根据不同类型限制宽度 and 深度
  let clampedLocalX = localX;
  let clampedLocalZ = 0.0; // 默认锁定在搁板深度正中线（局部Z = 0）
  
  const scale = bookshelf.scale || 1;
  if (bookshelfDef.type === 'corner_shelf') {
    const maxLocalX = bWidth / 2 - 0.02 * scale;
    clampedLocalX = Math.max(-maxLocalX, Math.min(maxLocalX, localX));
    clampedLocalZ = 0.0;
  } else {
    // 排除两边侧外框板的厚度（防止溢出），锁定在搁板中线上
    const sideWallT = (bookshelfDef.type === 'shoerack' ? 0.03 : 0.04) * scale;
    const maxLocalX = bWidth / 2 - sideWallT;
    clampedLocalX = Math.max(-maxLocalX, Math.min(maxLocalX, localX));
    clampedLocalZ = 0.0;
  }
  
  // 变换回世界坐标
  const cosRot = Math.cos(angle);
  const sinRot = Math.sin(angle);
  const worldX = cx + clampedLocalX * cosRot + clampedLocalZ * sinRot;
  const worldZ = cz - clampedLocalX * sinRot + clampedLocalZ * cosRot;
  const worldY = closestShelfY;
  
  return {
    x: Number(worldX.toFixed(3)),
    z: Number(worldZ.toFixed(3)),
    elevation: Number(worldY.toFixed(3)),
    rotation: angle
  };
}

/**
 * 获取储物架（书架、展示架等）上所有可放置的物理层高列表（米，已包含书架本身的 elevation）
 * @param {Object} bookshelf 目标储物架
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Array<number>} 层高列表
 */
export function getShelfLayerHeights(bookshelf, getFurnitureDefinition) {
  const bookshelfDef = getFurnitureDefinition(bookshelf.type);
  if (!bookshelfDef) return [];
  
  const bSize = getItemSizeInMetres(bookshelf, bookshelfDef);
  const bHeight = bSize.height;
  
  let localShelvesY = [];
  const scale = bookshelf.scale || 1;
  if (bookshelfDef.type === 'bookshelf') {
    // 实用书架：底座0.06m，隔板厚度0.03m（表面在其上方0.015m），比例 0.25, 0.50, 0.75，顶面1.0
    localShelvesY = [
      0.06 * scale,
      bHeight * 0.25 + 0.015 * scale,
      bHeight * 0.50 + 0.015 * scale,
      bHeight * 0.75 + 0.015 * scale,
      bHeight
    ];
  } else if (bookshelfDef.type === 'shoerack') {
    // 矮鞋架：比例 0.32, 0.72，搁板厚度0.02m（表面在其上方0.01m），顶面1.0
    localShelvesY = [
      0.0,
      bHeight * 0.32 + 0.01 * scale,
      bHeight * 0.72 + 0.01 * scale,
      bHeight
    ];
  } else if (bookshelfDef.type === 'display_cabinet') {
    // 玻璃展示柜：比例 0.28, 0.52, 0.76，层板厚度0.02m，顶面1.0
    localShelvesY = [
      0.04 * scale, // 底部外框底面高约 0.04m
      bHeight * 0.28 + 0.01 * scale,
      bHeight * 0.52 + 0.01 * scale,
      bHeight * 0.76 + 0.01 * scale,
      bHeight
    ];
  } else if (bookshelfDef.type === 'grid_cabinet') {
    // 九宫格柜：比例 0.33, 0.66，隔板厚度0.02m，顶面1.0
    localShelvesY = [
      0.03 * scale, // 底部外框厚度约 0.03m
      bHeight * 0.33 + 0.01 * scale,
      bHeight * 0.66 + 0.01 * scale,
      bHeight
    ];
  } else if (bookshelfDef.type === 'corner_shelf') {
    // 转角置物架：比例 0.15, 0.40, 0.65, 0.90，层板厚度0.02m
    localShelvesY = [
      bHeight * 0.15 + 0.01 * scale,
      bHeight * 0.40 + 0.01 * scale,
      bHeight * 0.65 + 0.01 * scale,
      bHeight * 0.90 + 0.01 * scale
    ];
  } else {
    // 默认 fallback
    localShelvesY = [0, bHeight];
  }
  
  const bElevationWorld = bookshelf.elevation || 0; // 米
  return localShelvesY.map(y => bElevationWorld + y);
}

/**
 * 统计目前已摆放在指定储物柜投影范围内的物品数量
 * @param {Object} bookshelf 目标储物架
 * @param {Array<Object>} items 全局物品列表
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {number} 摆放物体的数量
 */
export function getItemsCountOnBookshelf(bookshelf, items, getFurnitureDefinition) {
  let count = 0;
  const allItems = items || [];
  const bookshelfDef = getFurnitureDefinition(bookshelf.type);
  if (!bookshelfDef) return 0;
  
  const cx = bookshelf.x;
  const cz = bookshelf.z;
  const angle = bookshelf.rotation || 0;
  
  const bSize = getItemSizeInMetres(bookshelf, bookshelfDef);
  const halfW = bSize.width / 2;
  const halfD = bSize.depth / 2;
  const snapMargin = 0.0; // 仅统计书架轮廓内部的物件，防止对隔壁贴拢的书架产生干扰
  
  for (const item of allItems) {
    if (item.id === bookshelf.id) continue;
    const itemDef = getFurnitureDefinition(item.type);
    if (!itemDef) continue;
    if (!canPlaceOnTable(item, itemDef)) continue;
    
    const dx = item.x - cx;
    const dz = item.z - cz;
    
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    
    if (Math.abs(localX) <= halfW + snapMargin && Math.abs(localZ) <= halfD + snapMargin) {
      count++;
    }
  }
  return count;
}

/**
 * 找出目前摆放在指定储物柜投影范围内的所有物品对象
 * @param {Object} bookshelf 目标储物架
 * @param {Array<Object>} items 全局物品列表
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Array<Object>} 摆放物体的列表
 */
export function getItemsOnBookshelf(bookshelf, items, getFurnitureDefinition) {
  const result = [];
  const allItems = items || [];
  const bookshelfDef = getFurnitureDefinition(bookshelf.type);
  if (!bookshelfDef) return [];
  
  const cx = bookshelf.x;
  const cz = bookshelf.z;
  const angle = bookshelf.rotation || 0;
  
  const bSize = getItemSizeInMetres(bookshelf, bookshelfDef);
  const halfW = bSize.width / 2;
  const halfD = bSize.depth / 2;
  const snapMargin = 0.0; // 仅联动属于本柜架轮廓内部的物件，决不连带隔壁柜架上的邻近物件
  
  const topElevation = (bookshelf.elevation || 0) + bSize.height;
  const bottomElevation = bookshelf.elevation || 0;

  for (const item of allItems) {
    if (item.id === bookshelf.id) continue;
    const itemDef = getFurnitureDefinition(item.type);
    if (!itemDef) continue;
    if (!canPlaceOnTable(item, itemDef)) continue;
    
    // 增加高程范围判定，防止把非本柜架上的邻近、地面重叠或高处物件误吸附随动
    const itemElev = item.elevation || 0;
    if (itemElev < bottomElevation - 0.02 || itemElev > topElevation + 5.0) continue;
    
    const dx = item.x - cx;
    const dz = item.z - cz;
    
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    
    if (Math.abs(localX) <= halfW + snapMargin && Math.abs(localZ) <= halfD + snapMargin) {
      result.push(item);
    }
  }
  return result;
}

/**
 * 找出目前摆放在指定桌台/台面投影范围内且在桌面高度以上（0-10cm）的所有小物件
 * @param {Object} table 目标桌台家具
 * @param {Array<Object>} items 全局物品列表
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Array<Object>} 摆放在桌面上的物体列表
 */
export function getItemsOnTable(table, items, getFurnitureDefinition) {
  const result = [];
  const allItems = items || [];
  const tableDef = getFurnitureDefinition(table.type);
  if (!tableDef) return [];
  if (!isTabletopSurfaceDefinition(tableDef)) return [];

  const cx = table.x;
  const cz = table.z;
  const angle = table.rotation || 0;
  
  const size = getItemSizeInMetres(table, tableDef);
  const halfW = size.width / 2;
  const halfD = size.depth / 2;
  const snapMargin = 0.02; // 允许少量边缘容差
  
  const tableTopElevation = (table.elevation || 0) + size.height;
  
  for (const item of allItems) {
    if (item.id === table.id) continue;
    const itemDef = getFurnitureDefinition(item.type);
    if (!itemDef) continue;
    if (!canPlaceOnTable(item, itemDef)) continue;
    
    const dx = item.x - cx;
    const dz = item.z - cz;
    
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;

    // 桌面以上 0 ~ 10cm（0 ~ 0.10m）的随动判定范围
    const itemElev = item.elevation || 0;
    if (itemElev < tableTopElevation - 0.02 || itemElev > tableTopElevation + 0.10) {
      continue;
    }
    
    if (Math.abs(localX) <= halfW + snapMargin && Math.abs(localZ) <= halfD + snapMargin) {
      result.push(item);
    }
  }
  return result;
}


/**
 * 判断家具定义是否具备可挂载衣服与衣架的横杆能力（如晾衣杆、X形晾衣架）
 * @param {Object} definition 家具定义
 * @returns {boolean}
 */
export function isHangingRodDefinition(definition) {
  return !!definition && typeof definition.getHangingRods === 'function';
}

/**
 * 判断家具类型是否为衣架
 * @param {string} type
 * @returns {boolean}
 */
export function isHangerType(type) {
  return type === 'clothes_hanger' || type === 'pants_hanger' || type === 'sock_clip_rack' || type === 'clothing_hook';
}

/**
 * 判断家具类型是否为可挂在晾衣杆上的衣物（上衣、连衣裙、裤子、短裙；排除模特、帽子、鞋子、衣架与晾衣架）
 * @param {string} type
 * @returns {boolean}
 */
export function isHangableClothingType(type) {
  if (!type || typeof type !== 'string') return false;
  if (!type.startsWith('clothing_')) return false;
  if (type.includes('mannequin')) return false;
  const nonHangableKeywords = [
    'cap', 'beanie', 'fedora', 'hat', 'beret',
    'shoes', 'sneakers', 'boots', 'heels', 'sandals', 'slippers', 'loafers'
  ];
  return !nonHangableKeywords.some((keyword) => type.includes(keyword));
}

/**
 * 判断家具类型是否可以自动吸附到晾衣杆（衣架或可挂衣物）
 * @param {string} type
 * @returns {boolean}
 */
export function canSnapToHangingRod(type) {
  return isHangerType(type) || isHangableClothingType(type);
}

/**
 * 获取挂衣杆/晾衣架所有可挂横杆的参数列表（含世界高度 worldY）
 * @param {Object} rodItem 晾衣杆/晾衣架实例
 * @param {Function} getFurnitureDefinition 获取家具定义的函数
 * @returns {Array<{y: number, z: number, halfLength: number, radius: number, worldY: number}>}
 */
export function getHangingRodRails(rodItem, getFurnitureDefinition) {
  if (!rodItem || !getFurnitureDefinition) return [];
  const rodDef = getFurnitureDefinition(rodItem.type);
  if (!isHangingRodDefinition(rodDef)) return [];
  const size = getItemSizeInMetres(rodItem, rodDef);
  const rawRails = rodDef.getHangingRods(size) || [];
  const baseElevation = Number(rodItem.elevation || 0);
  return rawRails.map((rail) => ({
    y: Number(rail.y || 0),
    z: Number(rail.z || 0),
    halfLength: Math.max(0.05, Number(rail.halfLength || 0)),
    radius: Number(rail.radius || 0.014),
    worldY: baseElevation + Number(rail.y || 0)
  }));
}

/**
 * 世界坐标转局部坐标（严格匹配 Babylon.js 左手坐标系 Y 轴旋转）
 */
function worldToLocalXZ(wx, wz, cx, cz, angle) {
  const dx = wx - cx;
  const dz = wz - cz;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  return {
    localX: dx * cosA - dz * sinA,
    localZ: dx * sinA + dz * cosA
  };
}

/**
 * 局部坐标转世界坐标（严格匹配 Babylon.js 左手坐标系 Y 轴旋转）
 */
function localToWorldXZ(lx, lz, cx, cz, angle) {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  return {
    x: cx + lx * cosA + lz * sinA,
    z: cz - lx * sinA + lz * cosA
  };
}

/**
 * 寻找与目标衣物或衣架在水平投影上靠近的晾衣杆 / X形晾衣架
 * @param {Object} item 待吸附衣物或衣架
 * @param {Array<Object>} items 全局家具列表
 * @param {string} currentFloorId 当前楼层ID
 * @param {Function} getFurnitureDefinition 获取家具定义函数
 * @returns {Object|null}
 */
export function findHangingRodNearby(item, items, currentFloorId, getFurnitureDefinition) {
  if (!item || !canSnapToHangingRod(item.type)) return null;
  const allItems = items || [];
  const itemFloorId = item.floorId || currentFloorId;
  const snapMargin = 0.32;

  let nearestRod = null;
  let minDistance = Infinity;

  for (const other of allItems) {
    if (!other || other.id === item.id) continue;
    if (other.floorId && itemFloorId && other.floorId !== itemFloorId) continue;

    const otherDef = getFurnitureDefinition(other.type);
    if (!isHangingRodDefinition(otherDef)) continue;

    const rails = getHangingRodRails(other, getFurnitureDefinition);
    if (rails.length === 0) continue;

    const angle = Number(other.rotation || 0);
    const { localX, localZ } = worldToLocalXZ(item.x, item.z, other.x, other.z, angle);

    for (const rail of rails) {
      if (Math.abs(localX) <= rail.halfLength + snapMargin && Math.abs(localZ - rail.z) <= snapMargin) {
        const clampedX = Math.max(-rail.halfLength, Math.min(rail.halfLength, localX));
        const dist = Math.hypot(localX - clampedX, localZ - rail.z);
        if (dist < minDistance) {
          minDistance = dist;
          nearestRod = other;
        }
      }
    }
  }

  return nearestRod;
}

/**
 * 计算衣架或衣物吸附到晾衣杆后的精确姿态，并返回对应衣架的悬挂姿态
 * @param {Object} item 待吸附的衣架或衣物
 * @param {Object} rodItem 目标晾衣杆 / X形晾衣架
 * @param {Function} getFurnitureDefinition 获取家具定义函数
 * @returns {Object|null}
 */
export function snapToHangingRod(item, rodItem, getFurnitureDefinition) {
  if (!item || !rodItem || !canSnapToHangingRod(item.type)) return null;
  const rails = getHangingRodRails(rodItem, getFurnitureDefinition);
  if (rails.length === 0) return null;

  const angle = Number(rodItem.rotation || 0);
  const { localX, localZ } = worldToLocalXZ(item.x, item.z, rodItem.x, rodItem.z, angle);

  let bestRail = rails[0];
  let bestRailIndex = 0;
  let minRailDist = Infinity;
  rails.forEach((rail, index) => {
    const distZ = Math.abs(localZ - rail.z);
    if (distZ < minRailDist) {
      minRailDist = distZ;
      bestRail = rail;
      bestRailIndex = index;
    }
  });

  const clampedLocalX = Math.max(-bestRail.halfLength, Math.min(bestRail.halfLength, localX));
  const clampedLocalZ = bestRail.z;
  const worldPos = localToWorldXZ(clampedLocalX, clampedLocalZ, rodItem.x, rodItem.z, angle);

  // 衣架与衣物旋转 +90°，垂直悬挂在沿局部 X 轴延伸的横杆上，挂钩正好扣住横杆
  const hangRotation = angle + Math.PI / 2;
  const targetHangerType = isHangerType(item.type) ? item.type : 'clothes_hanger';
  const hangerDef = getFurnitureDefinition(targetHangerType);
  const hangerSize = getItemSizeInMetres(
    isHangerType(item.type) ? item : { type: 'clothes_hanger', scale: 1 },
    hangerDef
  );
  const hookContactRatio = hangerDef?.hookContactRatio ?? 0.88;
  const garmentAttachRatio = hangerDef?.garmentAttachRatio ?? 0.44;

  const rodTopY = bestRail.worldY + bestRail.radius;
  const hangerElevation = Math.max(0, rodTopY - hangerSize.height * hookContactRatio);

  const hangerPose = {
    x: Number(worldPos.x.toFixed(3)),
    z: Number(worldPos.z.toFixed(3)),
    elevation: Number(hangerElevation.toFixed(3)),
    rotation: Number(hangRotation.toFixed(4))
  };

  if (isHangerType(item.type)) {
    return {
      ...hangerPose,
      rodId: rodItem.id,
      railIndex: bestRailIndex,
      hangerPose
    };
  }

  // 可挂衣物：衣领/腰头贴合在衣架肩部横杆处
  const clothDef = getFurnitureDefinition(item.type);
  const clothSize = getItemSizeInMetres(item, clothDef);
  const attachY = hangerElevation + hangerSize.height * garmentAttachRatio;
  const clothElevation = Math.max(0, attachY - clothSize.height * 0.96);

  return {
    x: hangerPose.x,
    z: hangerPose.z,
    elevation: Number(clothElevation.toFixed(3)),
    rotation: hangerPose.rotation,
    rodId: rodItem.id,
    railIndex: bestRailIndex,
    hangerPose
  };
}

/**
 * 找出目前悬挂在指定晾衣杆 / X形晾衣架上的所有衣架和衣物，用于移动/旋转/升降随动
 * @param {Object} rodItem 晾衣杆实例
 * @param {Array<Object>} items 全局家具列表
 * @param {Function} getFurnitureDefinition 获取家具定义函数
 * @returns {Array<Object>}
 */
export function getItemsOnHangingRod(rodItem, items, getFurnitureDefinition) {
  if (!rodItem || !getFurnitureDefinition) return [];
  const rails = getHangingRodRails(rodItem, getFurnitureDefinition);
  if (rails.length === 0) return [];

  const allItems = items || [];
  const angle = Number(rodItem.rotation || 0);
  const rodBottom = Number(rodItem.elevation || 0);
  const rodDef = getFurnitureDefinition(rodItem.type);
  const rodSize = getItemSizeInMetres(rodItem, rodDef);
  const rodTop = rodBottom + rodSize.height;
  const result = [];

  for (const item of allItems) {
    if (!item || item.id === rodItem.id) continue;
    if (rodItem.floorId && item.floorId && item.floorId !== rodItem.floorId) continue;
    if (!canSnapToHangingRod(item.type)) continue;

    if (item.hangingRodId === rodItem.id) {
      result.push(item);
      continue;
    }

    const itemElev = Number(item.elevation || 0);
    if (itemElev < rodBottom - 0.05 || itemElev > rodTop + 0.2) continue;

    const { localX, localZ } = worldToLocalXZ(item.x, item.z, rodItem.x, rodItem.z, angle);
    const onAnyRail = rails.some(
      (rail) => Math.abs(localX) <= rail.halfLength + 0.06 && Math.abs(localZ - rail.z) <= 0.12
    );
    if (onAnyRail) {
      result.push(item);
    }
  }

  return result;
}

// ==================== 假发、头模与发饰头部自动吸附拓扑 ====================

export function isWigType(type, getFurnitureDefinition) {
  if (!type || typeof type !== 'string') return false;
  if (type === 'wig_head_stand') return false;
  if (type.startsWith('wig_')) return true;
  return !!getFurnitureDefinition?.(type)?.isWig;
}

export function isHairAccessoryType(type, getFurnitureDefinition) {
  if (!type || typeof type !== 'string') return false;
  if (type.startsWith('hair_acc_')) return true;
  return !!getFurnitureDefinition?.(type)?.isHairAccessory;
}

export function isHeadStandType(type, getFurnitureDefinition) {
  if (!type || typeof type !== 'string') return false;
  if (type === 'wig_head_stand') return true;
  return !!getFurnitureDefinition?.(type)?.isHeadStand;
}

export function isHeadHostDefinition(definition) {
  if (!definition) return false;
  if (definition.isHeadStand === true || definition.isWig === true) return true;
  if (typeof definition.getHeadAnchor === 'function') return true;
  const type = definition.type || '';
  return type === 'mannequin' || type.includes('clothing_mannequin');
}

export function canSnapToHeadHost(type, getFurnitureDefinition) {
  return isWigType(type, getFurnitureDefinition) || isHairAccessoryType(type, getFurnitureDefinition);
}

/**
 * 获取头部宿主（假发、头模、服饰模特、木偶）的头部中心世界坐标与半径
 */
export function getHeadAnchorWorld(hostItem, getFurnitureDefinition) {
  if (!hostItem || !getFurnitureDefinition) return null;
  const def = getFurnitureDefinition(hostItem.type);
  if (!isHeadHostDefinition(def)) return null;

  const size = getItemSizeInMetres(hostItem, def);
  const scale = Number(hostItem.scale || 1);
  let anchor = null;

  if (typeof def.getHeadAnchor === 'function') {
    anchor = def.getHeadAnchor(size);
  } else if (def.type === 'mannequin') {
    const pose = hostItem.pose || 'stand';
    const headY = (pose === 'sit' ? 0.71 : (pose === 'lie' ? 0.1 : 1.55)) * scale;
    const headZ = (pose === 'lie' ? 0.11 : 0) * scale;
    const r = 0.11 * scale;
    anchor = { centerY: headY, centerZ: headZ, radiusX: r, radiusY: r, radiusZ: r };
  } else if ((def.type || '').includes('clothing_mannequin')) {
    const isChild = def.type.includes('child');
    const headD = isChild ? size.width * 0.5 : size.width * 0.4;
    anchor = {
      centerY: size.height * 0.92 + headD / 2,
      centerZ: 0,
      radiusX: headD * 0.5,
      radiusY: headD * 0.52,
      radiusZ: headD * 0.5
    };
  }

  if (!anchor) return null;

  const angle = Number(hostItem.rotation || 0);
  const worldPos = localToWorldXZ(0, Number(anchor.centerZ || 0), hostItem.x, hostItem.z, angle);
  return {
    x: worldPos.x,
    z: worldPos.z,
    centerY: Number(hostItem.elevation || 0) + Number(anchor.centerY || 0),
    radiusX: Number(anchor.radiusX || 0.095),
    radiusY: Number(anchor.radiusY || 0.1),
    radiusZ: Number(anchor.radiusZ || 0.095),
    rotation: angle
  };
}

/**
 * 寻找距离发饰或假发最近的头部宿主（假发/头模/模特）
 * 发饰优先吸附到同位置的假发，其次头模或模特；假发只吸附到头模或模特（不叠套其他假发）。
 */
export function findHeadHostNearby(item, items, currentFloorId, getFurnitureDefinition) {
  if (!item || !canSnapToHeadHost(item.type, getFurnitureDefinition)) return null;
  const itemIsAccessory = isHairAccessoryType(item.type, getFurnitureDefinition);
  const itemIsWig = isWigType(item.type, getFurnitureDefinition);
  const allItems = items || [];
  const itemFloorId = item.floorId || currentFloorId;
  const maxDist = 0.36;

  let bestHost = null;
  let bestScore = Infinity;

  for (const other of allItems) {
    if (!other || other.id === item.id) continue;
    if (other.floorId && itemFloorId && other.floorId !== itemFloorId) continue;

    const otherDef = getFurnitureDefinition(other.type);
    if (!isHeadHostDefinition(otherDef)) continue;

    // 假发只能吸附在头模或模特上，不能吸附到另一顶假发
    if (itemIsWig && otherDef.isWig === true) continue;

    const anchor = getHeadAnchorWorld(other, getFurnitureDefinition);
    if (!anchor) continue;

    const dist = Math.hypot((item.x || 0) - anchor.x, (item.z || 0) - anchor.z);
    if (dist > maxDist) continue;

    // 发饰优先匹配假发（给假发加 0.08m 优先权，让戴在头模上的假发优先承接发饰）
    const priorityBonus = itemIsAccessory && otherDef.isWig === true ? -0.08 : 0;
    const score = dist + priorityBonus;
    if (score < bestScore) {
      bestScore = score;
      bestHost = other;
    }
  }

  return bestHost;
}

/**
 * 计算假发或发饰吸附到目标头部宿主后的精确世界姿态
 */
export function snapToHeadHost(item, hostItem, getFurnitureDefinition) {
  if (!item || !hostItem || !getFurnitureDefinition) return null;
  const anchor = getHeadAnchorWorld(hostItem, getFurnitureDefinition);
  if (!anchor) return null;

  const itemDef = getFurnitureDefinition(item.type);
  if (!itemDef) return null;
  const itemSize = getItemSizeInMetres(item, itemDef);

  // 1. 假发吸附到头模或模特头部
  if (isWigType(item.type, getFurnitureDefinition)) {
    const wigLocalAnchor = typeof itemDef.getHeadAnchor === 'function'
      ? itemDef.getHeadAnchor(itemSize)
      : { centerY: itemSize.height * 0.72 };
    const elevation = Math.max(0, anchor.centerY - Number(wigLocalAnchor.centerY || 0));
    return {
      x: Number(anchor.x.toFixed(3)),
      z: Number(anchor.z.toFixed(3)),
      elevation: Number(elevation.toFixed(3)),
      rotation: Number(anchor.rotation.toFixed(4)),
      headHostId: hostItem.id
    };
  }

  // 2. 发饰吸附到假发 / 头模 / 模特头部
  if (isHairAccessoryType(item.type, getFurnitureDefinition)) {
    const mount = itemDef.accessoryMount || 'top';
    let localX = 0;
    let localZ = 0;
    let elevation = anchor.centerY + anchor.radiusY;
    let rotation = anchor.rotation;

    if (mount === 'band') {
      localX = 0;
      localZ = anchor.radiusZ * 0.08;
      elevation = anchor.centerY + anchor.radiusY - itemSize.height * 0.62;
      rotation = anchor.rotation;
    } else if (mount === 'side') {
      localX = anchor.radiusX * 0.9;
      localZ = anchor.radiusZ * 0.32;
      elevation = anchor.centerY + anchor.radiusY * 0.4 - itemSize.height * 0.5;
      rotation = anchor.rotation + Math.PI / 2 - 0.28;
    } else if (mount === 'back') {
      localX = 0;
      localZ = -(anchor.radiusZ * 0.92 + Math.min(0.03, itemSize.depth * 0.35));
      elevation = anchor.centerY + anchor.radiusY * 0.14 - itemSize.height * 0.52;
      rotation = anchor.rotation + Math.PI;
    } else {
      // 'top'：波奈特、迷你小礼帽、迷你皇冠、Lolita矩形头饰
      localX = 0;
      localZ = 0;
      const sinkRatio = itemDef.type === 'hair_acc_bonnet' ? 0.44 : 0.1;
      elevation = anchor.centerY + anchor.radiusY - itemSize.height * sinkRatio;
      rotation = anchor.rotation;
    }

    const worldPos = localToWorldXZ(localX, localZ, anchor.x, anchor.z, anchor.rotation);
    return {
      x: Number(worldPos.x.toFixed(3)),
      z: Number(worldPos.z.toFixed(3)),
      elevation: Number(Math.max(0, elevation).toFixed(3)),
      rotation: Number(rotation.toFixed(4)),
      headHostId: hostItem.id
    };
  }

  return null;
}

/**
 * 找出佩戴在指定头部宿主（头模、假发、模特）上的所有假发与发饰（支持头模 -> 假发 -> 发饰级联随动）
 */
export function getItemsOnHeadHost(hostItem, items, getFurnitureDefinition) {
  if (!hostItem || !getFurnitureDefinition) return [];
  const allItems = items || [];
  const visited = new Set([hostItem.id]);
  const collected = [];

  const collectDirectChildren = (currentHost) => {
    const anchor = getHeadAnchorWorld(currentHost, getFurnitureDefinition);
    for (const candidate of allItems) {
      if (!candidate || visited.has(candidate.id)) continue;
      if (currentHost.floorId && candidate.floorId && candidate.floorId !== currentHost.floorId) continue;
      if (!canSnapToHeadHost(candidate.type, getFurnitureDefinition)) continue;

      let attached = candidate.headHostId === currentHost.id;
      if (!attached && anchor) {
        const dist = Math.hypot((candidate.x || 0) - anchor.x, (candidate.z || 0) - anchor.z);
        const dy = Math.abs((candidate.elevation || 0) - anchor.centerY);
        if (dist <= Math.max(anchor.radiusX, anchor.radiusZ) + 0.14 && dy <= 0.65) {
          attached = true;
        }
      }

      if (attached) {
        visited.add(candidate.id);
        collected.push(candidate);
        // 若子级本身是假发，继续递归收集戴在假发上的发饰
        if (isWigType(candidate.type, getFurnitureDefinition)) {
          collectDirectChildren(candidate);
        }
      }
    }
  };

  collectDirectChildren(hostItem);
  return collected;
}
