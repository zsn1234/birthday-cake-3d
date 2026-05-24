import { THREE } from "./three-global.js";
import { addSailorDecor, addSportyDecor } from "./character-decor.js";
import { toonMat as mat } from "./toon-render.js";

/**
 * 构建高细节生日蛋糕：蛋糕架、夹层、裱花、糖珠、樱桃、滴落奶油、条纹蜡烛
 */
export function buildDetailedCake(theme, style = "rose", labels = {}) {
  const root = new THREE.Group();
  root.userData.decorations = [];

  const layers = [];
  const frostings = [];
  const fillings = [];
  const tierExtras = [[], [], []];
  const topDecorations = [];

  // ── 蛋糕架 ──────────────────────────────────────────────
  const stand = new THREE.Group();
  const footGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.18, 48);
  const foot = mesh(footGeo, mat(theme.stand, 0.35, 0.15), stand);
  foot.position.y = 0.09;
  foot.receiveShadow = true;

  const stemGeo = new THREE.CylinderGeometry(0.35, 0.42, 0.55, 32);
  const stem = mesh(stemGeo, mat(theme.stand, 0.3, 0.2), stand);
  stem.position.y = 0.5;
  stem.castShadow = true;

  const plateGeo = new THREE.CylinderGeometry(2.55, 2.6, 0.12, 64);
  const plate = mesh(plateGeo, mat(theme.plate, 0.25, 0.08), stand);
  plate.position.y = 0.88;
  plate.receiveShadow = true;

  const rimGeo = new THREE.TorusGeometry(2.55, 0.07, 12, 64);
  const rim = mesh(rimGeo, mat(theme.plateRim, 0.2, 0.25), stand);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.95;

  const goldRingGeo = new THREE.TorusGeometry(2.35, 0.025, 8, 64);
  const goldRing = mesh(goldRingGeo, mat(theme.standGold, 0.15, 0.85), stand);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 0.94;

  root.add(stand);
  root.userData.stand = stand;

  if (style === "sailor") {
    const ropeStand = mesh(
      new THREE.TorusGeometry(1.15, 0.03, 8, 48),
      mat(0xd4a574, 0.88),
      stand
    );
    ropeStand.rotation.x = Math.PI / 2;
    ropeStand.position.y = 0.2;
    const anchorCharm = mesh(
      new THREE.TorusGeometry(0.08, 0.02, 8, 16),
      mat(theme.standGold, 0.2, 0.8),
      stand
    );
    anchorCharm.rotation.x = Math.PI / 2;
    anchorCharm.position.set(1.0, 0.55, 0);
  } else if (style === "sporty") {
    const trackRing = mesh(
      new THREE.TorusGeometry(1.2, 0.04, 8, 48),
      mat(theme.frostingAccent, 0.5, 0.15),
      stand
    );
    trackRing.rotation.x = Math.PI / 2;
    trackRing.position.y = 0.18;
  }

  const cakeGroup = new THREE.Group();
  cakeGroup.position.y = 0.94;
  root.add(cakeGroup);

  // ── 三层蛋糕体 ──────────────────────────────────────────
  const tierConfigs = [
    { rTop: 2.05, rBot: 2.12, h: 0.72, sponge: theme.sponge[0], y: 0.36 },
    { rTop: 1.58, rBot: 1.65, h: 0.68, sponge: theme.sponge[1], y: 1.1 },
    { rTop: 1.12, rBot: 1.18, h: 0.62, sponge: theme.sponge[2], y: 1.78 },
  ];

  tierConfigs.forEach((cfg, i) => {
    // 海绵蛋糕体（上窄下宽）
    const bodyGeo = new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.h, 64);
    const bodyMat = mat(cfg.sponge, 0.82, 0);
    addCakeTexture(bodyMat, cfg.sponge);
    const body = mesh(bodyGeo, bodyMat, cakeGroup);
    body.position.y = cfg.y;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.layerIndex = i;
    body.userData.originalY = cfg.y;
    layers.push(body);

    tierExtras[i].push(
      ...addSpongeBumps(cakeGroup, cfg.rBot, cfg.y, cfg.h, cfg.sponge)
    );

    if (i > 0) {
      const fillY = cfg.y - cfg.h / 2 - 0.04;
      const fillGeo = new THREE.CylinderGeometry(cfg.rBot + 0.02, cfg.rBot + 0.04, 0.07, 64);
      const fill = mesh(fillGeo, mat(theme.filling, 0.4, 0), cakeGroup);
      fill.position.y = fillY;
      fillings.push(fill);
      tierExtras[i].push(fill);
    }

    const skirtY = cfg.y + cfg.h / 2;
    tierExtras[i].push(
      ...addPipedSkirt(cakeGroup, cfg.rTop + 0.04, skirtY, theme.frosting, theme.frostingAccent, 16)
    );
    tierExtras[i].push(
      ...addDripIcings(cakeGroup, cfg.rBot, cfg.y, cfg.h, theme.frostingAccent, 6 + i * 2)
    );

    const topCapGeo = new THREE.CylinderGeometry(cfg.rTop + 0.03, cfg.rTop + 0.03, 0.06, 64);
    const topCap = mesh(topCapGeo, mat(theme.frosting, 0.35, 0.02), cakeGroup);
    topCap.position.y = skirtY + 0.02;
    frostings.push(topCap);
    tierExtras[i].push(topCap);
  });

  const topY = tierConfigs[2].y + tierConfigs[2].h / 2 + 0.08;

  const message = labels.message || "生日快乐";
  const subtitle = labels.subtitle || "";

  if (style === "sailor") {
    topDecorations.push(...addSailorDecor(cakeGroup, topY, theme, tierConfigs, { message, subtitle }));
  } else if (style === "sporty") {
    topDecorations.push(...addSportyDecor(cakeGroup, topY, theme, tierConfigs, { message, subtitle }));
  } else if (style === "rose") {
    topDecorations.push(...addRoseFlowers(cakeGroup, 0.95, topY + 0.05, theme.frostingAccent, theme.frosting, 7));
    topDecorations.push(addSwirlFrosting(cakeGroup, topY + 0.1, theme.frosting, theme.frostingAccent));
    topDecorations.push(addSprinkles(cakeGroup, 1.0, topY + 0.12, theme.sprinkle, 120));
    const cherry = addCherry(cakeGroup, 0, topY + 0.22, 0, theme.cherry);
    root.userData.decorations.push(cherry);
    topDecorations.push(cherry);
    topDecorations.push(addChocolatePlaque(cakeGroup, topY + 0.08));
  } else {
    topDecorations.push(...addBerryDecor(cakeGroup, 0.95, topY + 0.05, theme));
    topDecorations.push(addSwirlFrosting(cakeGroup, topY + 0.1, theme.frosting, theme.frostingAccent));
    topDecorations.push(addSprinkles(cakeGroup, 1.0, topY + 0.12, theme.sprinkle, 120));
    topDecorations.push(addChocolatePlaque(cakeGroup, topY + 0.08));
  }

  return {
    root,
    cakeGroup,
    layers,
    frostings,
    fillings,
    tierConfigs,
    tierExtras,
    topDecorations,
    topY: topY + 0.35,
    topRadius: tierConfigs[2].rTop,
  };
}

// ── 蜡烛（条纹 + 融蜡 + 烛光）────────────────────────────────
export function createDetailedCandle(index, theme) {
  const g = new THREE.Group();
  g.userData.index = index;
  g.userData.lit = true;

  const stripeColors = theme.candleStripes || [0xff6b6b, 0xffffff, 0xff6b6b, 0xffffff, 0xff6b6b];
  const h = 0.62;
  const segments = stripeColors.length;

  for (let s = 0; s < segments; s++) {
    const sh = h / segments;
    const geo = new THREE.CylinderGeometry(0.065, 0.07, sh, 20);
    const m = mesh(geo, mat(stripeColors[s % stripeColors.length], 0.45, 0), g);
    m.position.y = sh / 2 + s * sh;
    m.castShadow = true;
  }

  // 融蜡滴
  for (let d = 0; d < 3; d++) {
    const dripGeo = new THREE.SphereGeometry(0.025 + Math.random() * 0.015, 8, 8);
    const drip = mesh(dripGeo, mat(0xfff5f5, 0.5, 0), g);
    const angle = Math.random() * Math.PI * 2;
    drip.position.set(Math.cos(angle) * 0.07, 0.15 + Math.random() * 0.35, Math.sin(angle) * 0.07);
    drip.scale.set(1, 1.4 + Math.random(), 1);
  }

  const wick = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), mat(0x2b2b2b, 0.9, 0), g);
  wick.position.y = h + 0.04;

  const flame = createFlame();
  flame.position.y = h + 0.12;
  g.add(flame);
  g.userData.flame = flame;
  g.userData.flameLight = new THREE.PointLight(0xffaa44, 0.6, 2.5);
  g.userData.flameLight.position.y = h + 0.15;
  g.add(g.userData.flameLight);

  return g;
}

export function createFlame() {
  const g = new THREE.Group();
  const core = mesh(
    new THREE.ConeGeometry(0.045, 0.14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffee88, transparent: true, opacity: 0.95 }),
    g
  );
  core.position.y = 0.05;

  const outer = mesh(
    new THREE.ConeGeometry(0.07, 0.2, 10),
    new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.4 }),
    g
  );

  const halo = mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.15 }),
    g
  );
  halo.scale.set(1, 0.6, 1);

  g.userData.core = core;
  g.userData.outer = outer;
  g.userData.phase = Math.random() * Math.PI * 2;
  return g;
}

// ── 辅助构建函数 ────────────────────────────────────────────

function mesh(geo, material, parent) {
  const m = new THREE.Mesh(geo, material);
  parent.add(m);
  return m;
}

function addCakeTexture(material, baseColor) {
  const c = new THREE.Color(baseColor);
  material.userData.baseColor = c;
}

function addSpongeBumps(parent, radius, centerY, height, color) {
  const items = [];
  const bumpMat = mat(color, 0.9, 0);
  bumpMat.transparent = true;
  bumpMat.opacity = 0.35;
  const count = 10;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
    const yOff = (Math.random() - 0.5) * height * 0.7;
    const bump = mesh(new THREE.SphereGeometry(0.04 + Math.random() * 0.03, 6, 6), bumpMat, parent);
    bump.position.set(
      Math.cos(angle) * (radius + 0.02),
      centerY + yOff,
      Math.sin(angle) * (radius + 0.02)
    );
    bump.scale.set(1.2, 0.8, 0.6);
    items.push(bump);
  }
  return items;
}

function addPipedSkirt(parent, radius, y, color, accent, count) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const dollop = mesh(
      new THREE.SphereGeometry(0.1, 14, 12),
      mat(i % 3 === 0 ? accent : color, 0.28, 0.02),
      parent
    );
    dollop.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dollop.scale.set(1.1, 0.65, 1.1);
    items.push(dollop);
  }
  return items;
}

function addDripIcings(parent, radius, centerY, height, color, count) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const dripLen = 0.12 + Math.random() * 0.2;
    const drip = mesh(
      new THREE.CapsuleGeometry(0.035, dripLen, 6, 10),
      mat(color, 0.32, 0.02),
      parent
    );
    const yOff = centerY - height * 0.15 + Math.random() * height * 0.5;
    drip.position.set(Math.cos(angle) * (radius + 0.04), yOff - dripLen / 2, Math.sin(angle) * (radius + 0.04));
    drip.rotation.z = Math.cos(angle) * 0.15;
    drip.rotation.x = Math.sin(angle) * 0.15;
    items.push(drip);
  }
  return items;
}

function addRoseFlowers(parent, radius, y, accent, white, count) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const flower = new THREE.Group();
    const r = radius * (0.55 + (i % 2) * 0.2);
    flower.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    for (let p = 0; p < 5; p++) {
      const petal = mesh(
        new THREE.SphereGeometry(0.07, 10, 8),
        mat(p % 2 === 0 ? accent : white, 0.3, 0.02),
        flower
      );
      const pa = (p / 5) * Math.PI * 2;
      petal.position.set(Math.cos(pa) * 0.06, 0, Math.sin(pa) * 0.06);
      petal.scale.set(1.2, 0.5, 1);
    }
    mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(accent, 0.35, 0), flower).position.y = 0.03;
    parent.add(flower);
    items.push(flower);
  }
  return items;
}

function addBerryDecor(parent, radius, y, theme) {
  const items = [];
  const positions = [
    [0.5, 0.35], [-0.45, 0.4], [0.2, -0.5], [-0.35, -0.35], [0.55, -0.2],
  ];
  positions.forEach(([x, z], i) => {
    const berry = mesh(
      new THREE.SphereGeometry(0.09, 14, 14),
      mat(i % 2 === 0 ? 0xc92a2a : 0x862e9c, 0.45, 0),
      parent
    );
    berry.position.set(x * radius, y + 0.04, z * radius);
    berry.castShadow = true;
    items.push(berry);
    const leaf = mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0x51cf66, 0.6, 0), parent);
    leaf.position.set(x * radius + 0.04, y + 0.12, z * radius);
    leaf.scale.set(1.5, 0.4, 1);
    items.push(leaf);
  });
  return items;
}

function addSwirlFrosting(parent, y, white, accent) {
  const swirl = new THREE.Group();
  swirl.position.y = y;
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const ring = mesh(
      new THREE.TorusGeometry(0.12 - t * 0.08, 0.035, 8, 24),
      mat(i % 2 === 0 ? white : accent, 0.25, 0.02),
      swirl
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = t * 0.1;
  }
  parent.add(swirl);
  return swirl;
}

function addSprinkles(parent, radius, y, colors, count) {
  const geo = new THREE.BoxGeometry(0.04, 0.015, 0.015);
  const mat0 = new THREE.MeshStandardMaterial({ color: colors[0], roughness: 0.4 });
  const mesh0 = new THREE.InstancedMesh(geo, mat0, count);
  mesh0.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    dummy.position.set(Math.cos(angle) * r, y + Math.random() * 0.04, Math.sin(angle) * r);
    dummy.rotation.set(Math.random(), Math.random(), Math.random());
    dummy.updateMatrix();
    mesh0.setMatrixAt(i, dummy.matrix);
    mesh0.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  }
  mesh0.instanceMatrix.needsUpdate = true;
  if (mesh0.instanceColor) mesh0.instanceColor.needsUpdate = true;
  parent.add(mesh0);
  return mesh0;
}

function addCherry(parent, x, y, z, color) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const body = mesh(new THREE.SphereGeometry(0.11, 20, 20), mat(color, 0.35, 0.05), g);
  body.castShadow = true;

  const shine = mesh(
    new THREE.SphereGeometry(0.03, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }),
    g
  );
  shine.position.set(0.04, 0.05, 0.05);

  const stem = mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.2, 8), mat(0x2f9e44, 0.7, 0), g);
  stem.position.y = 0.16;

  const leaf = mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0x51cf66, 0.55, 0), g);
  leaf.position.set(0.06, 0.2, 0);
  leaf.scale.set(1.8, 0.5, 1);

  parent.add(g);
  return g;
}

function addChocolatePlaque(parent, y) {
  const g = new THREE.Group();
  g.position.set(0.55, y, 0.45);
  g.rotation.y = -0.5;

  const board = mesh(
    new THREE.BoxGeometry(0.55, 0.32, 0.04),
    mat(0x4a3728, 0.55, 0.1),
    g
  );
  board.castShadow = true;

  // 金色"生日快乐"感条纹
  for (let i = 0; i < 3; i++) {
    const line = mesh(
      new THREE.BoxGeometry(0.38, 0.04, 0.01),
      mat(0xffd166, 0.3, 0.6),
      g
    );
    line.position.set(0, 0.08 - i * 0.1, 0.025);
  }

  const stick = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), mat(0x4a3728, 0.5, 0.2), g);
  stick.position.set(0, -0.28, 0);

  parent.add(g);
  return g;
}

/** 蛋糕切片（带海绵+奶油夹层细节） */
export function createDetailedSlice(radius, spongeColor, fillingColor, frostingColor, angle) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const seg = Math.PI / 4;
  shape.moveTo(0, 0);
  shape.lineTo(radius * Math.cos(0), radius * Math.sin(0));
  shape.lineTo(radius * Math.cos(seg), radius * Math.sin(seg));
  shape.lineTo(0, 0);

  const spongeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  const sponge = mesh(spongeGeo, mat(spongeColor, 0.78, 0), g);

  const creamGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
  const cream = mesh(creamGeo, mat(frostingColor, 0.3, 0.02), g);
  cream.position.z = 0.5;

  const fillGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  const fill = mesh(fillGeo, mat(fillingColor, 0.4, 0), g);
  fill.position.z = 0.25;

  g.rotation.x = -Math.PI / 2;
  g.rotation.z = angle;
  return g;
}
