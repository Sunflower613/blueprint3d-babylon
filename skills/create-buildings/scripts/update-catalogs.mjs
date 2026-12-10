import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ROOM_SHAPES } from '../../../src/rooms/roomShapes.js';
import { OPENING_SHAPES } from '../../../src/openings/openingShapes.js';
import { FURNITURE_LIST } from '../../../src/furniture/index.js';
import { MATERIAL_CATEGORIES, DEFAULT_MATERIAL_PACKS } from '../../../src/core/materialCatalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const refDir = path.resolve(__dirname, '../references');

if (!fs.existsSync(refDir)) {
  fs.mkdirSync(refDir, { recursive: true });
}

// 1. 生成 building-catalog.md
function generateBuildingCatalog() {
  const roomRows = ROOM_SHAPES.map((s) => {
    let note = `标准 ${s.label} 房间。`;
    if (s.id === 'l-shape') note = '**必选专属参数**：`edgeWidth` (缺角切边宽度), `edgeDepth` (缺角切边深度)';
    else if (s.id === 'sector') note = 'Loft 跃层伸出角平台、圆弧阳台首选';
    else if (s.id === 'semicircle') note = '用于凸窗、退台阳台';
    return `| \`${s.id}\` | ${s.label} | $${s.defaultWidth}\\text{m} \\times ${s.defaultDepth}\\text{m}$ | ${note} |`;
  }).join('\n');

  const openingRows = OPENING_SHAPES.map((s) => {
    let note = `标准${s.label}开洞。`;
    if (s.id === 'square') note = '标准矩形平开门、推拉窗、入户门、落地窗。';
    else if (s.id === 'round-arch') note = '罗马拱门、法式复古拱形落地窗。';
    else if (s.id === 'pointed-arch') note = '哥特式尖顶门窗、景观开洞。';
    else if (s.id === 'circle') note = '舷窗、中式圆洞门、采光天井窗。';
    return `| \`${s.id}\` | ${s.label} | ${note} |`;
  }).join('\n');

  return `# Blueprint3D 官方建筑组件权威索引库 (Building Architectural Catalog)

本文档由 \`node skills/create-buildings/scripts/update-catalogs.mjs\` 自动构建生成。为 \`blueprint3d-babylon\` 官方全量**建筑工程组件**（包含房间 Shape 形状、墙体材质/墙裙/踢脚线、门窗开洞 Shape、楼梯类型 Subtype 与特定控制参数、护栏/栅栏类型、栅栏门、屋顶/吊顶类型、环境与天空盒）的静态权威字典。

---

## 1. 房间组件 (\`rooms\`)

### 1.1 核心字段 Schema 规范
\`\`\`json
{
  "id": "room_living",
  "name": "客厅",
  "floorId": "floor_1",
  "shape": "square",
  "x": 0,
  "z": 0,
  "width": 5.0,
  "depth": 4.0,
  "rotation": 0,
  "elevation": 0,
  "material": {
    "id": "derived_texture_wood-plank-oak-light",
    "kind": "texture",
    "category": "wood",
    "name": "浅色橡木地板",
    "color": "#f9e9d2"
  },
  "wallIds": {
    "north": "wall_1",
    "east": "wall_2",
    "south": "wall_3",
    "west": "wall_4"
  }
}
\`\`\`

### 1.2 全量 ${ROOM_SHAPES.length} 种房间 Shape 标识与参数规范
系统支持的 ${ROOM_SHAPES.length} 种房间拓扑形状：

| \`shape\` 标识 | 中文名称 | 默认尺寸 ($W \\times D$) | 专属控制参数与几何逻辑说明 |
| :--- | :--- | :--- | :--- |
${roomRows}

---

## 2. 墙体组件与面材/墙裙/踢脚线 (\`walls\`)

### 2.1 核心字段 Schema 规范
\`\`\`json
{
  "id": "wall_1f_bathroom_west",
  "floorId": "floor_1",
  "from": [-2.0, -3.0],
  "to": [-2.0, -1.0],
  "thickness": 0.18,
  "height": 4.5,
  "materialFront": "#ffffff",
  "materialBack": "#e8dfd1",
  "baseboardEnabled": true,
  "baseboardHeight": 0.1,
  "baseboardMaterial": "#8c6c50",
  "wainscotEnabled": true,
  "wainscotHeight": 2.0,
  "wainscotMaterialFront": {
    "id": "derived_texture_brick-mosaic",
    "kind": "texture",
    "category": "brick",
    "name": "马赛克瓷砖",
    "color": "#ffffff"
  },
  "wainscotMaterialBack": "#e8dfd1"
}
\`\`\`

---

## 3. 门窗与开洞组件 (\`openings\`)

### 3.1 核心字段 Schema 规范
\`\`\`json
{
  "id": "opening_window_living",
  "type": "window",
  "shape": "square",
  "floorId": "floor_1",
  "wallId": "wall_1f_east",
  "t": 0.5,
  "width": 1.8,
  "height": 1.5,
  "sillHeight": 0.9,
  "frameMaterial": "#333333",
  "glassMaterial": "#aaccff",
  "panelMaterial": "#ffffff",
  "isOpen": false,
  "panelHidden": false,
  "glassHidden": false
}
\`\`\`

### 3.2 全量 ${OPENING_SHAPES.length} 种开洞 Shape 标识与适用场景

| \`shape\` 标识 | 中文名称 | 适用场景与外观说明 |
| :--- | :--- | :--- |
${openingRows}

---

## 4. 垂直交通楼梯组件 (\`stairs\`)

### 4.1 核心字段 Schema 规范
\`\`\`json
{
  "id": "stair_1f_to_2f",
  "floorId": "floor_1",
  "subtype": "lshape",
  "x": -2.5,
  "z": 0.5,
  "width": 1.0,
  "depth": 3.0,
  "height": 2.2,
  "steps": 14,
  "rotation": 4.7124,
  "mirrored": true,
  "cornerStep": 8,
  "runBeforeCorner": 2,
  "runAfterCorner": 1,
  "treadMaterial": "#8c6c50",
  "riserMaterial": "#ffffff",
  "stringerMaterial": "#333333",
  "handrailMaterial": "#333333"
}
\`\`\`

### 4.2 全量 6 种楼梯 Subtype 标识与专属几何控制参数

| \`subtype\` 标识 | 英文与中文 | 专属控制参数与几何逻辑说明 |
| :--- | :--- | :--- |
| \`straight\` | 直跑楼梯 | 标准直向楼梯。终点直线到达高层完成面。 |
| \`lshape\` | L 型转角楼梯 | **Loft 跃层最推荐**。<br>• \`"cornerStep"\`: 转角平台踏步序号<br>• \`"runBeforeCorner"\`: 拐角前直跑段步数<br>• \`"runAfterCorner"\`: 拐角后段步数<br>• \`"mirrored"\`: \`true\`/\`false\` 开启反向/镜像弯折 |
| \`ushape\` | U 型双跑转角梯 | 双跑并排楼梯。<br>• \`"uSlotWidth"\`: 两跑之间的开口缝隙宽度<br>• \`"uVoidLength"\`: 中间转角休息平台深度 |
| \`spiral\` | 螺旋旋转楼梯 | 中轴圆柱螺旋梯。<br>• \`"spiralDegrees"\`: 旋转总角度 (如 360) |
| \`curved\` | 弧形楼梯 | 优雅大弧线楼梯。<br>• \`"spiralDegrees"\`: 偏转弧度角 |
| \`floating\` | 悬空踏步现代梯 | 无侧梁/悬臂式踏步楼梯。 |

---

## 5. 护栏与栅栏门组件 (\`fences\` & \`fenceGates\`)

### 5.1 护栏组件 (\`fences\`) Schema
\`\`\`json
{
  "id": "fence_2f_loft_guard",
  "floorId": "floor_2",
  "subtype": "glass",
  "from": [-2.0, 0.0],
  "to": [2.0, 0.0],
  "height": 0.9,
  "thickness": 0.05,
  "frameMaterial": "#333333",
  "panelMaterial": "#aaccff"
}
\`\`\`

#### 护栏 7 种 Subtype 标识
- \`"iron_ornamental"\`: 欧式雕花铁艺栅栏（城堡/豪宅庭院围墙首选）
- \`"glass_rail"\`: 现代全透明/半透明玻璃护栏（**注意带有 \`_rail\` 后缀**，Loft 2F 挑空与露台防跌落首选）
- \`"picket_wood"\`: 立柱木栅栏
- \`"stone_masonry"\`: 石砌矮墙围墙
- \`"concrete"\`: 实体混凝土围墙
- \`"wire_mesh"\`: 铁艺/网状栅栏
- \`"bamboo"\`: 竹篱笆

### 5.2 栅栏门组件 (\`fenceGates\`) 规范
\`fenceGates\` **必须**提供关联的 \`fenceId\` 及位置参数 \`t\` (0~1 之间)，或者直接提供端点坐标 \`from: [x1, z1]\` 与 \`to: [x2, z2]\`。切勿仅传单个 \`x, z\` 坐标。

---

## 6. 屋顶与吊顶组件 (\`roofs\`)

### 6.1 全量 7 种屋顶 Subtype 权威标识 (与引擎 roofGeometry 1:1 对齐)
- \`"hip"\`: 四角坡屋顶（**四坡屋顶首选，注意关键字为 \`hip\`，非 \`hipped\`**）
- \`"dome"\`: 圆穹顶 / 城堡塔楼顶 / 半球顶
- \`"gable"\`: 双坡人字屋顶（**注意关键字为 \`gable\`，非 \`gabled\`**）
- \`"shed"\`: 单坡斜屋顶（**注意关键字为 \`shed\`，非 \`monosloped\`**）
- \`"arch"\`: 拱形顶
- \`"trapezoid"\`: 梯形顶
- \`"flat"\`: 平屋顶 / 吊顶封顶面板

> **关键标高参数**: 屋顶须配置 \`"elevation"\` (如设为当前层墙高 \`4.5\` 米)，确保屋檐在墙顶精准接驳，避免高空悬浮或贴地吸附。

---

## 7. 环境与天空盒组件 (\`environment\` & \`skyboxEnabled\`)

配置样例：
\`\`\`json
{
  "floors": [{ "id": "floor_1", "skyboxEnabled": true }],
  "environment": {
    "skyMaterial": { "id": "paint-oatmeal-yellow", "kind": "color", "category": "paint", "name": "燕麦黄", "color": "#dfd2bc" },
    "groundMaterial": { "id": "paint-oatmeal-yellow", "kind": "color", "category": "paint", "name": "燕麦黄", "color": "#dfd2bc" }
  }
}
\`\`\`
`;
}

// 2. 生成 furniture-catalog.md
function generateFurnitureCatalog() {
  const categoryNames = {
    seating: '坐具类',
    tables: '桌几类',
    storage: '收纳与柜体',
    bedroom: '卧房套件',
    appliances: '家用电器',
    kitchen: '集成厨房',
    bathroom: '卫浴设施',
    textiles: '布艺与窗帘地毯',
    decor: '饰品、墙饰与画作',
    food: '食物与饮品',
    plants: '室内绿植',
    flora: '室外植物与花卉',
    landscape: '庭院景观与假山水池',
    outdoor: '户外休闲与设施',
    lighting: '灯具与光源',
    clothing: '服饰与模特',
    custom: '自定义基础体'
  };

  const categorized = {};
  FURNITURE_LIST.forEach((item) => {
    const cat = item.category || 'other';
    categorized[cat] = categorized[cat] || [];
    categorized[cat].push(item);
  });

  let content = `# Blueprint3D 官方内置全量家具组件索引库 (Full Furniture Catalog)

本文档由 \`node skills/create-buildings/scripts/update-catalogs.mjs\` 自动构建生成。包含当前代码库注册的 **100% 全量 (${FURNITURE_LIST.length} 件) 家具组件词典**（支持多分类检索）。

---
`;

  let sectionIdx = 1;
  for (const [catId, list] of Object.entries(categorized)) {
    const title = categoryNames[catId] || catId;
    content += `\n## ${sectionIdx}. ${title} (\`${catId}\` - 共 ${list.length} 件)\n\n`;
    content += `| \`type\` 标识 | 中文名称 | 所属分类 | 默认尺寸 ($W \\times D \\times H$, 单位: 米) |\n`;
    content += `| :--- | :--- | :--- | :--- |\n`;

    list.forEach((item) => {
      const sz = item.defaultSize || {};
      const div = item.unit === 'm' ? 1 : 39.37;
      const w = sz.width ? (Number(sz.width) / div).toFixed(2) : '-';
      const d = sz.depth ? (Number(sz.depth) / div).toFixed(2) : '-';
      const h = sz.height ? (Number(sz.height) / div).toFixed(2) : '-';
      const dimStr = (w !== '-' && d !== '-' && h !== '-') ? `$${w} \\times ${d} \\times ${h}$` : '自动/自适应';
      const cats = Array.isArray(item.categories) && item.categories.length > 0 ? item.categories : [item.category || catId];
      const catStr = cats.map((c) => `\`${c}\``).join(', ');
      content += `| \`${item.type}\` | ${item.name || item.type} | ${catStr} | ${dimStr} |\n`;
    });

    sectionIdx += 1;
  }

  return content;
}

// 3. 生成 material-catalog.md
function generateMaterialCatalog() {
  const catMap = {};
  MATERIAL_CATEGORIES.forEach((c) => {
    catMap[c.id] = c.label;
  });

  const categorized = {};
  DEFAULT_MATERIAL_PACKS.forEach((m) => {
    const cat = m.category || 'paint';
    categorized[cat] = categorized[cat] || [];
    categorized[cat].push(m);
  });

  let content = `# Blueprint3D 官方材质与海报全量索引库 (Full Material Catalog)

本文档由 \`node skills/create-buildings/scripts/update-catalogs.mjs\` 自动构建生成。涵盖当前代码库导出的 **100% 全量 (${DEFAULT_MATERIAL_PACKS.length} 项) 材质面漆、贴图与海报**。

---

## 1. 材质分类全览 (\`categories\` - 共 ${MATERIAL_CATEGORIES.length} 类)

| 分类 ID (\`category\`) | 分类名称 |
| :--- | :--- |
`;

  MATERIAL_CATEGORIES.forEach((c) => {
    content += `| \`${c.id}\` | ${c.label} |\n`;
  });

  content += `\n---\n\n## 2. 全量材质列表\n`;

  let sectionIdx = 1;
  for (const [catId, list] of Object.entries(categorized)) {
    const title = catMap[catId] || catId;
    content += `\n### 2.${sectionIdx} ${title} (\`${catId}\` - 共 ${list.length} 项)\n\n`;
    content += `| \`id\` 标识 | 中文名称 | 类型 (\`kind\`) | 基础颜色 / 描述 |\n`;
    content += `| :--- | :--- | :--- | :--- |\n`;

    list.forEach((m) => {
      const kind = m.kind || 'color';
      const col = m.color || '-';
      content += `| \`${m.id}\` | ${m.name || m.id} | \`${kind}\` | \`${col}\` |\n`;
    });

    sectionIdx += 1;
  }

  return content;
}

const bPath = path.join(refDir, 'building-catalog.md');
const fPath = path.join(refDir, 'furniture-catalog.md');
const mPath = path.join(refDir, 'material-catalog.md');

fs.writeFileSync(bPath, generateBuildingCatalog(), 'utf8');
console.log(`✓ Updated ${bPath}`);

fs.writeFileSync(fPath, generateFurnitureCatalog(), 'utf8');
console.log(`✓ Updated ${fPath} (${FURNITURE_LIST.length} items)`);

fs.writeFileSync(mPath, generateMaterialCatalog(), 'utf8');
console.log(`✓ Updated ${mPath} (${DEFAULT_MATERIAL_PACKS.length} materials)`);
