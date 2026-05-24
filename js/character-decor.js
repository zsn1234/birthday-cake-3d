import { THREE } from "./three-global.js";
import {
  addBirthdayPlaque,
  addTopBirthdayDisc,
  addTierMessageBand,
} from "./cake-text.js";
import { toonMat as mat } from "./toon-render.js";

function mesh(geo, material, parent) {
  const m = new THREE.Mesh(geo, material);
  if (parent) parent.add(m);
  return m;
}

/** 图2 航海风 — 踏浪远航 */
export function addSailorDecor(cakeGroup, topY, theme, tierConfigs, labels = {}) {
  const items = [];
  const gold = theme.standGold;
  const blue = theme.frostingAccent;
  const white = theme.frosting;
  const message = labels.message || "生日快乐";
  const subtitle = labels.subtitle || "";

  // 底层浪花裱花
  const bottomY = tierConfigs[0].y - tierConfigs[0].h / 2;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const wave = mesh(
      new THREE.TorusGeometry(0.12, 0.035, 6, 12),
      mat(0x7dd3fc, 0.35, 0.02),
      cakeGroup
    );
    wave.rotation.x = Math.PI / 2;
    wave.position.set(
      Math.cos(angle) * 2.15,
      bottomY + 0.05 + (i % 2) * 0.04,
      Math.sin(angle) * 2.15
    );
    wave.rotation.z = angle;
    items.push(wave);
  }

  // 金锚装饰（两侧）
  [-1, 1].forEach((side) => {
    const anchor = addAnchor(cakeGroup, side * 1.5, tierConfigs[1].y, gold, blue);
    items.push(anchor);
  });

  // 金色扣环
  [0, 1, 2].forEach((li) => {
    const cfg = tierConfigs[li];
    const y = cfg.y + cfg.h / 2 - 0.05;
    const r = cfg.rTop + 0.06;
    for (let i = 0; i < 4; i++) {
      const angle = (i / 6) * Math.PI * 2 + li * 0.4;
      const buckle = mesh(
        new THREE.TorusGeometry(0.055, 0.018, 6, 12),
        mat(gold, 0.2, 0.75),
        cakeGroup
      );
      buckle.rotation.x = Math.PI / 2;
      buckle.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      items.push(buckle);
    }
  });

  // 水手领（顶层 V 字蓝边）
  const collarY = topY - 0.05;
  for (let i = 0; i < 2; i++) {
    const collar = mesh(
      new THREE.BoxGeometry(0.5, 0.04, 0.02),
      mat(blue, 0.4, 0.05),
      cakeGroup
    );
    collar.position.set((i === 0 ? -0.25 : 0.25), collarY, 0.35);
    collar.rotation.z = i === 0 ? 0.35 : -0.35;
    items.push(collar);
  }

  // 船长帽（顶饰）
  const hat = addCaptainHat(cakeGroup, topY + 0.34, white, blue, gold);
  items.push(hat);

  // 黄色小猫挂件
  const cat = addYellowCatCharm(cakeGroup, 0.42, topY + 0.05, 0.35);
  items.push(cat);

  // 糖珠用金蓝白
  items.push(addSprinkles(cakeGroup, 0.95, topY + 0.1, theme.sprinkle, 70));

  // 中层「生日快乐」围带
  items.push(...addTierMessageBand(cakeGroup, tierConfigs[1], theme, "sailor", message));

  // 立牌：生日快乐 + 名字
  const plaqueLines = subtitle ? [message, subtitle] : [message];
  items.push(addBirthdayPlaque(cakeGroup, topY + 0.02, theme, "sailor", plaqueLines));

  // 顶层圆牌（帽下）
  items.push(addTopBirthdayDisc(cakeGroup, topY + 0.08, theme, "sailor", message));

  // 船锚绳结围边（顶层）
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const knot = mesh(
      new THREE.TorusGeometry(0.045, 0.012, 6, 10),
      mat(0xd4a574, 0.85),
      cakeGroup
    );
    knot.rotation.x = Math.PI / 2;
    knot.position.set(Math.cos(a) * 1.05, topY - 0.02, Math.sin(a) * 1.05);
    items.push(knot);
  }

  // 罗盘顶饰（底层侧面）
  const compass = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 24), mat(gold, 0.2, 0.8), cakeGroup);
  compass.position.set(1.85, tierConfigs[0].y, 0.35);
  items.push(compass);

  return items;
}

/** 图1 运动风 — 迅捷身影 */
export function addSportyDecor(cakeGroup, topY, theme, tierConfigs, labels = {}) {
  const items = [];
  const red = theme.frostingAccent;
  const blue = 0x2563eb;
  const white = theme.frosting;
  const message = labels.message || "生日快乐";
  const subtitle = labels.subtitle || "";

  // 底层火焰纹边（红黑马赛克）
  const bottomY = tierConfigs[0].y - tierConfigs[0].h / 2;
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const flame = mesh(
      new THREE.ConeGeometry(0.06, 0.14, 4),
      mat(i % 2 === 0 ? red : 0x1e293b, 0.5, 0),
      cakeGroup
    );
    flame.position.set(Math.cos(angle) * 2.18, bottomY + 0.06, Math.sin(angle) * 2.18);
    flame.rotation.x = Math.PI;
    flame.rotation.y = angle;
    items.push(flame);
  }

  // 白色滚边（短裤缝线感）
  const cfg0 = tierConfigs[0];
  const seamY = cfg0.y + cfg0.h / 2;
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dot = mesh(new THREE.SphereGeometry(0.025, 6, 6), mat(white, 0.3, 0), cakeGroup);
    dot.position.set(Math.cos(angle) * (cfg0.rTop + 0.02), seamY, Math.sin(angle) * (cfg0.rTop + 0.02));
    items.push(dot);
  }

  // 蓝色 PUS 风格色块（顶层）
  const logo = mesh(new THREE.BoxGeometry(0.35, 0.18, 0.03), mat(blue, 0.4, 0.1), cakeGroup);
  logo.position.set(0, topY + 0.02, 0.42);
  items.push(logo);
  const logoInner = mesh(new THREE.BoxGeometry(0.22, 0.1, 0.02), mat(0xfbbf24, 0.35, 0.3), cakeGroup);
  logoInner.position.set(0, topY + 0.03, 0.44);
  items.push(logoInner);

  // 猫耳
  const ears = addCatEars(cakeGroup, topY + 0.2, white, 0xf5d0a0);
  items.push(ears);

  // 棒球帽
  const cap = addBaseballCap(cakeGroup, topY + 0.36, blue, white, red);
  items.push(cap);

  // 红色水壶
  const bottle = addWaterBottle(cakeGroup, -0.5, topY + 0.02, 0.3, red);
  items.push(bottle);

  // 05 徽章
  const badge = addNumberBadge(cakeGroup, 0.35, topY + 0.25, 0.2, red, white);
  items.push(badge);

  items.push(addSprinkles(cakeGroup, 0.95, topY + 0.1, theme.sprinkle, 70));

  items.push(...addTierMessageBand(cakeGroup, tierConfigs[1], theme, "sporty", message));

  const plaqueLines = subtitle ? [message, subtitle] : [message];
  items.push(addBirthdayPlaque(cakeGroup, topY + 0.02, theme, "sporty", plaqueLines));

  items.push(addTopBirthdayDisc(cakeGroup, topY + 0.06, theme, "sporty", message));

  // 跑道号码牌 0 / 5
  [0, 5].forEach((num, idx) => {
    const plate = mesh(new THREE.BoxGeometry(0.14, 0.18, 0.02), mat(idx === 0 ? white : red, 0.4, 0.1), cakeGroup);
    plate.position.set(-1.7 + idx * 0.2, tierConfigs[0].y + 0.1, 0.55);
    const digit = mesh(new THREE.BoxGeometry(0.06, 0.1, 0.015), mat(idx === 0 ? red : white, 0.35, 0), cakeGroup);
    digit.position.copy(plate.position);
    digit.position.z += 0.02;
    items.push(plate, digit);
  });

  // 终点彩带
  const ribbon = mesh(new THREE.BoxGeometry(0.9, 0.06, 0.02), mat(red, 0.45, 0.1), cakeGroup);
  ribbon.position.set(0, tierConfigs[2].y - 0.1, 0.95);
  items.push(ribbon);
  const ribbonW = mesh(new THREE.BoxGeometry(0.9, 0.06, 0.02), mat(white, 0.4, 0), cakeGroup);
  ribbonW.position.set(0, tierConfigs[2].y - 0.16, 0.95);
  items.push(ribbonW);

  return items;
}

function addCaptainHat(parent, y, white, blue, gold) {
  const g = new THREE.Group();
  g.position.set(0, y, 0);

  const brim = mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.05, 32), mat(white, 0.35, 0.05), g);
  brim.position.y = 0;

  const brimGold = mesh(new THREE.TorusGeometry(0.38, 0.02, 8, 32), mat(gold, 0.15, 0.85), g);
  brimGold.rotation.x = Math.PI / 2;
  brimGold.position.y = 0.02;

  const top = mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 32), mat(white, 0.35, 0.05), g);
  top.position.y = 0.16;

  const band = mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.06, 32), mat(blue, 0.4, 0.2), g);
  band.position.y = 0.1;

  // 帽徽（猫爪圆形）
  const emblem = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), mat(gold, 0.2, 0.8), g);
  emblem.position.set(0, 0.24, 0.2);
  emblem.rotation.x = Math.PI / 2;

  const paw = mesh(new THREE.SphereGeometry(0.025, 8, 8), mat(0x1e293b, 0.5, 0), g);
  paw.position.set(0, 0.24, 0.23);

  parent.add(g);
  return g;
}

function addYellowCatCharm(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const body = mesh(new THREE.SphereGeometry(0.09, 12, 12), mat(0xfbbf24, 0.4, 0.1), g);
  const ear1 = mesh(new THREE.ConeGeometry(0.04, 0.07, 4), mat(0xfbbf24, 0.45, 0), g);
  ear1.position.set(-0.05, 0.1, 0);
  const ear2 = mesh(new THREE.ConeGeometry(0.04, 0.07, 4), mat(0xfbbf24, 0.45, 0), g);
  ear2.position.set(0.05, 0.1, 0);
  const eye1 = mesh(new THREE.SphereGeometry(0.012, 6, 6), mat(0x1e293b, 0.5, 0), g);
  eye1.position.set(-0.03, 0.02, 0.07);
  const eye2 = eye1.clone();
  eye2.position.x = 0.03;
  g.add(eye2);
  parent.add(g);
  return g;
}

function addAnchor(parent, x, y, gold, blue) {
  const g = new THREE.Group();
  g.position.set(x, y, 0.5);
  g.rotation.y = x > 0 ? -0.4 : 0.4;

  const ring = mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), mat(gold, 0.15, 0.85), g);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;

  const shaft = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), mat(gold, 0.2, 0.7), g);
  shaft.position.y = 0;

  const arm = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), mat(gold, 0.2, 0.7), g);
  arm.rotation.z = Math.PI / 2;
  arm.position.y = -0.05;

  const flukeL = mesh(new THREE.ConeGeometry(0.05, 0.12, 4), mat(blue, 0.35, 0.3), g);
  flukeL.position.set(-0.08, -0.2, 0);
  flukeL.rotation.z = 0.6;
  const flukeR = flukeL.clone();
  flukeR.position.x = 0.08;
  flukeR.rotation.z = -0.6;
  g.add(flukeR);

  parent.add(g);
  return g;
}

function addCatEars(parent, y, white, inner) {
  const g = new THREE.Group();
  g.position.set(0, y, 0);
  [-1, 1].forEach((side) => {
    const ear = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), mat(white, 0.45, 0), g);
    ear.position.set(side * 0.2, 0.08, 0);
    ear.rotation.z = side * -0.25;
    const innerEar = mesh(new THREE.ConeGeometry(0.07, 0.14, 4), mat(inner, 0.5, 0), g);
    innerEar.position.set(side * 0.2, 0.06, 0.02);
    innerEar.rotation.z = side * -0.25;
  });
  parent.add(g);
  return g;
}

function addBaseballCap(parent, y, blue, white, red) {
  const g = new THREE.Group();
  g.position.set(0.05, y, 0);

  const crown = mesh(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(blue, 0.45, 0.05), g);
  crown.position.y = 0.02;

  const brim = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 32), mat(white, 0.4, 0.05), g);
  brim.rotation.x = 0.15;
  brim.position.set(0.12, -0.02, 0.08);

  const logo = mesh(new THREE.BoxGeometry(0.1, 0.08, 0.02), mat(red, 0.4, 0.1), g);
  logo.position.set(0, 0.12, 0.16);

  const num0 = mesh(new THREE.BoxGeometry(0.04, 0.06, 0.01), mat(white, 0.3, 0), g);
  num0.position.set(-0.02, 0.12, 0.17);
  const num5 = num0.clone();
  num5.position.x = 0.03;
  g.add(num5);

  parent.add(g);
  return g;
}

function addWaterBottle(parent, x, y, z, red) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 12), mat(red, 0.4, 0.1), g);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), mat(0x1e293b, 0.5, 0.3), g).position.y = 0.14;
  const strap = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), mat(0x1e293b, 0.6, 0.2), g);
  strap.rotation.x = Math.PI / 2;
  strap.position.y = 0.08;
  parent.add(g);
  return g;
}

function addNumberBadge(parent, x, y, z, red, white) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), mat(red, 0.4, 0.15), g);
  const t0 = mesh(new THREE.BoxGeometry(0.05, 0.07, 0.02), mat(white, 0.3, 0), g);
  t0.position.set(-0.025, 0, 0.02);
  const t5 = t0.clone();
  t5.position.x = 0.025;
  g.add(t5);
  parent.add(g);
  return g;
}

function addSprinkles(parent, radius, y, colors, count) {
  const geo = new THREE.BoxGeometry(0.04, 0.015, 0.015);
  const mat0 = new THREE.MeshStandardMaterial({ color: colors[0], roughness: 0.4 });
  const inst = new THREE.InstancedMesh(geo, mat0, count);
  inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    dummy.position.set(Math.cos(angle) * r, y + Math.random() * 0.04, Math.sin(angle) * r);
    dummy.rotation.set(Math.random(), Math.random(), Math.random());
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  parent.add(inst);
  return inst;
}
