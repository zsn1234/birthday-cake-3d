import { THREE } from "./three-global.js";
import { createTextTexture } from "./cake-text.js";
import { updatePosterEffects } from "./scene-poster.js";
import {
  TOON_RENDER,
  toonMat as mat,
  makeStylizedSkyTexture,
  buildThemeFloaties,
  updateThemeFloaties,
} from "./toon-render.js";

/** 3D 场景主题环境（与蛋糕主题呼应的房间装饰） */
export function buildSceneTheme(scene, cakeGroup, style, theme) {
  const top = new THREE.Color(theme.sceneTop ?? theme.fog);
  const bottom = new THREE.Color(theme.sceneBottom ?? theme.fog);
  const bg = new THREE.Color();
  bg.lerpColors(top, bottom, 0.45);
  scene.background = bg;
  const fogNear = TOON_RENDER ? 12 : 10;
  const fogFar = TOON_RENDER ? (style === "sailor" ? 42 : 36) : style === "sailor" ? 38 : 32;
  scene.fog = new THREE.Fog(theme.fog ?? theme.sceneBottom, fogNear, fogFar);

  cakeGroup.userData.envProps = [];
  cakeGroup.userData.envAnim = [];

  if (style === "sailor") {
    buildSailorEnv(scene, cakeGroup, theme);
  } else if (style === "sporty") {
    buildSportyEnv(scene, cakeGroup, theme);
  }
  buildAmbientParticles(scene, cakeGroup, style);
  if (TOON_RENDER) buildThemeFloaties(cakeGroup, style);
}

// ─── 工具 ───────────────────────────────────────────────────

/** 环境挂在 cakeGroup 上，随蛋糕一起旋转 */
function add(scene, cakeGroup, mesh) {
  cakeGroup.add(mesh);
  cakeGroup.userData.envProps.push(mesh);
  return mesh;
}

function addG(scene, cakeGroup, group) {
  cakeGroup.add(group);
  cakeGroup.userData.envProps.push(group);
  cakeGroup.userData.envAnim.push(group);
  return group;
}

/** 天空穹顶留在 scene，避免随蛋糕旋转时天空打转 */
function addSky(scene, cakeGroup, mesh) {
  scene.add(mesh);
  cakeGroup.userData.envProps.push(mesh);
  return mesh;
}

function makeSkyTexture(topHex, bottomHex, style) {
  const top = new THREE.Color(topHex);
  const bottom = new THREE.Color(bottomHex);
  const mid = top.clone().lerp(bottom, 0.55);
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, `#${top.getHexString()}`);
  g.addColorStop(0.45, `#${top.getHexString()}`);
  g.addColorStop(0.78, `#${mid.getHexString()}`);
  g.addColorStop(1, `#${bottom.getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);

  if (style === "sailor") {
    const sunG = ctx.createRadialGradient(2, 28, 0, 2, 28, 22);
    sunG.addColorStop(0, "rgba(253, 230, 138, 0.95)");
    sunG.addColorStop(0.5, "rgba(251, 191, 36, 0.35)");
    sunG.addColorStop(1, "transparent");
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, 4, 70);
  } else if (style === "sporty") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    ctx.fillRect(0, 0, 4, 55);
    ctx.fillStyle = "rgba(147, 197, 253, 0.12)";
    ctx.fillRect(0, 55, 4, 40);
  }

  return new THREE.CanvasTexture(c);
}

function makeWoodDeckTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = row % 2 === 0 ? "#c8a882" : "#b8956a";
    ctx.fillRect(0, row * 16, 128, 16);
    ctx.strokeStyle = "rgba(60, 40, 20, 0.28)";
    ctx.beginPath();
    ctx.moveTo(0, row * 16 + 15);
    ctx.lineTo(128, row * 16 + 15);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeOceanWaveTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#1e3a8a");
  g.addColorStop(0.5, "#2563eb");
  g.addColorStop(1, "#1d4ed8");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(125, 211, 252, 0.4)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 20) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 6) {
      const yy = y + Math.sin(x * 0.07 + y * 0.02) * 5;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

function makeGrassStripeTexture(light = "#4ade80", dark = "#15803d") {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  for (let col = 0; col < 8; col++) {
    ctx.fillStyle = col % 2 === 0 ? dark : light;
    ctx.fillRect(col * 8, 0, 8, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

function makeBannerTexture(text, bg, fg) {
  const tex = createTextTexture([text], {
    width: 512,
    height: 128,
    bg,
    fg,
    border: "#ffffff",
    fontMain: 'bold 72px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif',
  });
  return tex;
}

/** 空中漂浮微粒（气泡 / 纸屑） */
function buildAmbientParticles(scene, cakeGroup, style) {
  const root = addG(scene, cakeGroup, new THREE.Group());
  root.userData.ambientParticles = true;
  const count = style === "sailor" ? 28 : 22;
  for (let i = 0; i < count; i++) {
    const isSailor = style === "sailor";
    const mesh = new THREE.Mesh(
      isSailor
        ? new THREE.SphereGeometry(0.03 + Math.random() * 0.04, 6, 6)
        : new THREE.PlaneGeometry(0.05, 0.05),
      new THREE.MeshBasicMaterial({
        color: isSailor
          ? 0x7dd3fc
          : [0xef4444, 0xffffff, 0x2563eb, 0xfbbf24][i % 4],
        transparent: true,
        opacity: 0.15 + Math.random() * 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.position.set((Math.random() - 0.5) * 14, 0.8 + Math.random() * 7, (Math.random() - 0.5) * 14);
    mesh.userData.ambient = {
      phase: Math.random() * Math.PI * 2,
      ampY: 0.15 + Math.random() * 0.35,
      ampX: 0.1 + Math.random() * 0.25,
      base: mesh.position.clone(),
    };
    root.add(mesh);
  }
  cakeGroup.userData.ambientGroup = root;
}

function buildJellyfish() {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      transparent: true,
      opacity: 0.55,
      roughness: 0.3,
    })
  );
  bell.scale.set(1, 0.55, 1);
  bell.position.y = 0.1;
  g.add(bell);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const tent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, 0.28 + Math.random() * 0.1, 4),
      new THREE.MeshStandardMaterial({ color: 0xe879f9, transparent: true, opacity: 0.5 })
    );
    tent.position.set(Math.cos(a) * 0.1, -0.12, Math.sin(a) * 0.1);
    tent.userData.isTentacle = true;
    g.add(tent);
  }
  g.userData.jellyfish = true;
  return g;
}

function buildSkyDome(scene, cakeGroup, theme, style) {
  const tex = TOON_RENDER
    ? makeStylizedSkyTexture(theme.sceneTop ?? theme.fog, theme.sceneBottom ?? theme.fog, style)
    : makeSkyTexture(theme.sceneTop ?? theme.fog, theme.sceneBottom ?? theme.fog, style);
  const sky = addSky(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.SphereGeometry(24, 32, 18),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    )
  );
  sky.position.y = 2;
}

/** 帆船模型：船身 + 船舱 + 桅杆 + 帆 */
function buildShipModel(scale = 1, opts = {}) {
  const { sails = true, cabin = true, hullColor = 0x8b4513, sailColor = 0xffffff } = opts;
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.45, 0.9),
    mat(hullColor, 0.65, 0.05)
  );
  hull.position.y = 0.22;
  g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 4), mat(hullColor, 0.6));
  bow.rotation.z = -Math.PI / 2;
  bow.position.set(1.35, 0.28, 0);
  g.add(bow);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.85), mat(0x5c3d1e, 0.7));
  stern.position.set(-1.2, 0.35, 0);
  g.add(stern);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.75), mat(0xc8a882, 0.85));
  deck.position.y = 0.48;
  g.add(deck);

  if (cabin) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.55), mat(0xf8fafc, 0.5));
    cab.position.set(-0.15, 0.78, 0);
    g.add(cab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.6), mat(0x1e3a5f, 0.5));
    roof.position.set(-0.15, 1.08, 0);
    g.add(roof);
  }

  if (sails) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8), mat(0x5c3d1e, 0.7));
    mast.position.set(0.35, 1.35, 0);
    g.add(mast);
    const mainSail = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.5),
      new THREE.MeshStandardMaterial({ color: sailColor, side: THREE.DoubleSide, roughness: 0.6 })
    );
    mainSail.position.set(0.55, 1.45, 0);
    mainSail.rotation.y = 0.12;
    mainSail.userData.isSail = true;
    g.add(mainSail);
    const jib = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, roughness: 0.6 })
    );
    jib.position.set(0.95, 1.1, 0);
    jib.rotation.y = -0.35;
    jib.userData.isSail = true;
    g.add(jib);
  }

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.35, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
  );
  flag.position.set(0.35, 2.55, 0);
  g.add(flag);

  return g;
}

/** 海岛：沙滩 + 植被 + 棕榈 */
function buildIsland(scale = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.35, 0.35, 24),
    mat(0xf5deb3, 0.85)
  );
  sand.position.y = 0.18;
  g.add(sand);

  const hill = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 16, 12),
    mat(0x22c55e, 0.75)
  );
  hill.position.y = 0.55;
  hill.scale.set(1.15, 0.55, 1.1);
  g.add(hill);

  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mat(0x64748b, 0.8));
  rock.position.set(0.7, 0.12, 0.5);
  g.add(rock);

  // 沙滩贝壳与灌木
  [[-0.6, 0.08, 0.2], [0.3, 0.07, -0.5]].forEach(([x, y, z]) => {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      mat(0xfff7ed, 0.6)
    );
    shell.scale.set(1.2, 0.5, 0.9);
    shell.position.set(x, y, z);
    g.add(shell);
  });
  [[-0.2, 0.42, 0.55], [0.65, 0.38, -0.15]].forEach(([x, y, z]) => {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mat(0x15803d, 0.7));
    bush.position.set(x, y, z);
    bush.scale.set(1.3, 0.7, 1.2);
    g.add(bush);
  });

  [[-0.4, 0.35, -0.3], [0.5, 0.3, 0.45]].forEach(([x, y, z], i) => {
    const palm = new THREE.Group();
    palm.position.set(x, y, z);
    palm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 8), mat(0x8b5a2b, 0.8)));
    const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.45, 6), mat(0x16a34a, 0.65));
    leaves.position.y = 0.65;
    leaves.userData.isPalm = true;
    palm.add(leaves);
    palm.userData.palmSway = i;
    g.add(palm);
  });

  return g;
}

function buildOcean(scene, cakeGroup) {
  const oceanTex = makeOceanWaveTexture();
  cakeGroup.userData.oceanTex = oceanTex;

  const deep = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({
        color: 0x0c4a6e,
        transparent: true,
        opacity: 0.95,
        roughness: 0.2,
        metalness: 0.15,
      })
    )
  );
  deep.rotation.x = -Math.PI / 2;
  deep.position.y = -0.08;

  const sea = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({
        map: oceanTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        roughness: 0.1,
        metalness: 0.45,
      })
    )
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.02;
  cakeGroup.userData.sea = sea;

  const waves = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        roughness: 0.1,
        metalness: 0.5,
      })
    )
  );
  waves.rotation.x = -Math.PI / 2;
  waves.position.y = 0.01;
  cakeGroup.userData.seaWaves = waves;

  // 近岸浪花环（蛋糕船周围）
  const foam = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.RingGeometry(3.8, 5.5, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })
    )
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 0.015;

  // 夕阳在海面的金色反光带
  const shimmer = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.PlaneGeometry(28, 6),
      new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.position.set(-5, 0.008, -8);
  shimmer.rotation.z = -0.15;
  cakeGroup.userData.seaShimmer = shimmer;
}

function buildSailorBackdrop(scene, cakeGroup) {
  const horizon = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.PlaneGeometry(55, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.4 })
    )
  );
  horizon.position.set(0, 2.85, -16);
  horizon.rotation.x = -0.04;

  // 三座海岛
  [
    [-11, 0, -9, 1.1],
    [10, 0, -11, 0.95],
    [8, 0, 7, 0.75],
  ].forEach(([x, , z, s]) => {
    const island = addG(scene, cakeGroup, buildIsland(s));
    island.position.set(x, 0, z);
    island.userData.island = true;
  });

  // 远处多艘帆船
  [
    [-12, 0.6, -14, 0.85, 0.3],
    [6, 0.55, -15, 0.7, -0.2],
    [13, 0.5, -8, 0.6, 0.5],
    [-8, 0.45, 9, 0.55, -0.6],
  ].forEach(([x, y, z, s, ry]) => {
    const ship = addG(scene, cakeGroup, buildShipModel(s, { hullColor: 0x654321 }));
    ship.position.set(x, y, z);
    ship.rotation.y = ry;
    ship.userData.shipSway = true;
    ship.userData.baseY = y;
  });

  [[-6, 5.5, -11], [4, 6, -12], [0, 5.2, -10], [-3, 5.8, -13], [8, 5.4, -9]].forEach(([x, y, z], i) => {
    const cloudG = addG(scene, cakeGroup, new THREE.Group());
    cloudG.position.set(x, y, z);
    cloudG.userData.cloudDrift = true;
    cloudG.userData.baseX = x;
    [[0, 0, 0], [0.6, 0, 0.2], [-0.5, 0.05, -0.1]].forEach(([ox, oy, oz], j) => {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.55 + j * 0.2, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 + j * 0.03 })
      );
      puff.position.set(ox, oy, oz);
      puff.scale.set(1.4 + j * 0.3, 0.45, 0.9);
      cloudG.add(puff);
    });
  });

  // 远处鱼群剪影
  const fishSchool = addG(scene, cakeGroup, new THREE.Group());
  fishSchool.position.set(0, 0.25, -6);
  for (let i = 0; i < 12; i++) {
    const fish = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.2, 4),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.35 })
    );
    fish.rotation.z = Math.PI / 2;
    fish.rotation.y = (i / 12) * Math.PI * 2;
    fish.position.set(Math.cos(i * 0.9) * 2.5, Math.sin(i * 0.5) * 0.15, Math.sin(i * 0.9) * 1.2);
    fishSchool.add(fish);
  }
  fishSchool.userData.fishSchool = true;
}

function buildSportyStadium(scene, cakeGroup, theme) {
  const red = theme.frostingAccent ?? 0xdc2626;
  const blue = 0x2563eb;

  const seatCanvas = document.createElement("canvas");
  seatCanvas.width = 64;
  seatCanvas.height = 64;
  const sctx = seatCanvas.getContext("2d");
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      sctx.fillStyle = (row + col) % 2 === 0 ? "#991b1b" : "#1e3a8a";
      sctx.fillRect(col * 8, row * 8, 8, 8);
      if ((row + col) % 3 === 0) {
        sctx.fillStyle = "rgba(255,255,255,0.35)";
        sctx.beginPath();
        sctx.arc(col * 8 + 4, row * 8 + 4, 1.5, 0, Math.PI * 2);
        sctx.fill();
      }
    }
  }
  const seatTex = new THREE.CanvasTexture(seatCanvas);
  seatTex.wrapS = seatTex.wrapT = THREE.RepeatWrapping;
  seatTex.repeat.set(4, 2);

  // 体育馆看台（背面 z=-10.5 留空给生日海报）
  [
    [0, 4.5, 10.5, Math.PI, 22, 9],
    [-10.5, 4.5, 0, Math.PI / 2, 9, 22],
    [10.5, 4.5, 0, -Math.PI / 2, 9, 22],
  ].forEach(([x, y, z, ry, w, h]) => {
    const stand = add(
      scene,
      cakeGroup,
      new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: seatTex, transparent: true, opacity: 0.82 })
      )
    );
    stand.position.set(x, y, z);
    stand.rotation.y = ry;
  });

  // 体育馆外墙（正对面 z=-11 由海报墙替代，见 scene-poster.js）
  const wallH = 5.5;
  [
    [0, wallH / 2, 11.2, 0, 24, wallH],
    [-11.2, wallH / 2, 0, Math.PI / 2, 24, wallH],
    [11.2, wallH / 2, 0, Math.PI / 2, 24, wallH],
  ].forEach(([x, y, z, ry, w, h]) => {
    const wall = add(
      scene,
      cakeGroup,
      new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.35 })
      )
    );
    wall.position.set(x, y, z);
    wall.rotation.y = ry;
  });

  // 四角立柱
  [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(([x, z]) => {
    add(
      scene,
      cakeGroup,
      new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 8.2, 10), mat(0x64748b, 0.45, 0.25))
    ).position.set(x, 4.1, z);
  });

  // 顶棚钢架
  for (let i = -4; i <= 4; i++) {
    add(
      scene,
      cakeGroup,
      new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 0.12), mat(0x475569, 0.5, 0.35))
    ).position.set(0, 8.2, i * 2.2);
    add(
      scene,
      cakeGroup,
      new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 20), mat(0x475569, 0.5, 0.35))
    ).position.set(i * 2.5, 8.2, 0);
  }
  add(
    scene,
    cakeGroup,
    new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 20), mat(0x1e293b, 0.55, 0.2))
  ).position.set(0, 8.35, 0);

  // 入口拱门
  const arch = addG(scene, cakeGroup, new THREE.Group());
  arch.position.set(0, 0, 11);
  arch.add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.25), mat(red, 0.4)));
  [-1.2, 1.2].forEach((x) => {
    arch.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 0.25), mat(0x64748b, 0.45))).position.x = x;
  });

  // 场馆横幅
  const stadiumBannerTex = makeBannerTexture("加油", "#991b1b", "#ffffff");
  const bannerL = add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 0.9),
      new THREE.MeshBasicMaterial({ map: stadiumBannerTex, transparent: true, side: THREE.DoubleSide })
    )
  );
  bannerL.position.set(-8, 6.2, -2);
  bannerL.rotation.y = Math.PI / 2;
  const bannerR = bannerL.clone();
  bannerR.position.set(8, 6.2, 2);
  bannerR.rotation.y = -Math.PI / 2;
  cakeGroup.add(bannerR);
  cakeGroup.userData.envProps.push(bannerR);

  // 聚光灯
  [-4, 0, 4].forEach((x) => {
    const pole = addG(scene, cakeGroup, new THREE.Group());
    pole.position.set(x, 0, -5.5);
    pole.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8), mat(0x64748b, 0.5, 0.3))
    ).position.y = 1.6;
    pole.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 0.25), mat(whiteColor(), 0.35, 0.15))
    ).position.y = 3.25;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 6, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cone.position.set(0, 5.5, 3);
    cone.rotation.x = Math.PI;
    pole.add(cone);
  });

}

function addSceneBirthdayBanner(scene, cakeGroup, style, theme) {
  const tex = createTextTexture(["生日快乐"], {
    width: 640,
    height: 160,
    bg: style === "sailor" ? "#1e3a5f" : "#991b1b",
    fg: "#ffffff",
    border: theme.standGold ?? "#fbbf24",
    fontMain: 'bold 80px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif',
    style,
  });
  const banner = addG(scene, cakeGroup, new THREE.Group());
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.85),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  plane.position.set(0, 3.2, -5.8);
  banner.add(plane);
  banner.userData.isBunting = true;
  plane.userData.wavePhase = 0;
}

/** 草坪 + 环形跑道 + 内场草坪 */
function buildSportyField(scene, cakeGroup, theme) {
  const red = theme.frostingAccent ?? 0xdc2626;
  const white = 0xffffff;
  const lawnDark = 0x15803d;
  const lawnLight = 0x4ade80;
  const grassTex = makeGrassStripeTexture("#4ade80", "#15803d");
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0,
  });

  const fieldRoot = addG(scene, cakeGroup, new THREE.Group());
  fieldRoot.userData.isTrackField = true;

  // 外圈大草坪
  const outerLawn = new THREE.Mesh(new THREE.CircleGeometry(9.5, 64), grassMat);
  outerLawn.rotation.x = -Math.PI / 2;
  fieldRoot.add(outerLawn);

  // 塑胶跑道（环形）— 可微动
  const trackSurface = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 5.4, 64),
    mat(0x991b1b, 0.72)
  );
  trackSurface.rotation.x = -Math.PI / 2;
  trackSurface.userData.isTrackSurface = true;
  fieldRoot.add(trackSurface);
  cakeGroup.userData.trackSurface = trackSurface;

  // 内场草坪
  const innerLawn = new THREE.Mesh(new THREE.CircleGeometry(3.25, 48), grassMat);
  innerLawn.rotation.x = -Math.PI / 2;
  fieldRoot.add(innerLawn);

  // 足球场中线与中圈
  const centerLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 6.2),
    new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.75 })
  );
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.y = 0.024;
  fieldRoot.add(centerLine);
  const centerCircle = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 0.92, 48),
    new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.7 })
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.024;
  fieldRoot.add(centerCircle);
  [-1, 1].forEach((side) => {
    const box = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.4),
      new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.35 })
    );
    box.rotation.x = -Math.PI / 2;
    box.position.set(0, 0.023, side * 4.8);
    fieldRoot.add(box);
  });

  const trackMarks = new THREE.Group();
  fieldRoot.add(trackMarks);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.06, 2.05),
      new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.92 })
    );
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = a;
    line.position.set(Math.cos(a) * 4.35, 0.025, Math.sin(a) * 4.35);
    trackMarks.add(line);
  }

  [3.35, 5.4].forEach((r) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.05, 8, 80),
      new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.028;
    trackMarks.add(ring);
  });

  for (const side of [-1, 1]) {
    const straight = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 3.8),
      new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.9 })
    );
    straight.rotation.x = -Math.PI / 2;
    straight.position.set(side * 4.35, 0.03, 0);
    trackMarks.add(straight);
  }

  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.08),
    new THREE.MeshBasicMaterial({ color: white })
  );
  startLine.rotation.x = -Math.PI / 2;
  startLine.position.set(0, 0.032, 5.15);
  trackMarks.add(startLine);

  const finishLine = new THREE.Group();
  finishLine.userData.finishLine = true;
  for (let i = 0; i < 10; i++) {
    const checker = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? white : red })
    );
    checker.rotation.x = -Math.PI / 2;
    checker.position.set(-0.85 + i * 0.19, 0.033, -5.1);
    checker.userData.checkerIndex = i;
    finishLine.add(checker);
  }
  trackMarks.add(finishLine);
  cakeGroup.userData.envAnim.push(finishLine);

  const midArc = new THREE.Mesh(
    new THREE.TorusGeometry(1.2, 0.03, 6, 32, Math.PI),
    new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.35 })
  );
  midArc.rotation.x = Math.PI / 2;
  midArc.position.y = 0.022;
  fieldRoot.add(midArc);

  // 跑道道次编号
  for (let lane = 1; lane <= 6; lane++) {
    const r = 3.35 + lane * 0.34;
    const num = addG(scene, cakeGroup, new THREE.Group());
    num.position.set(r * 0.72, 0.04, r * 0.72);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.22),
      new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.85 })
    );
    plate.rotation.x = -Math.PI / 2;
    num.add(plate);
  }
}

function whiteColor() {
  return 0xffffff;
}

// ─── 航海风房间 ─────────────────────────────────────────────

function buildSailorEnv(scene, cakeGroup, theme) {
  const gold = theme.standGold ?? 0xfbbf24;
  const blue = theme.frostingAccent ?? 0x2563eb;
  const white = 0xffffff;

  buildSkyDome(scene, cakeGroup, theme, "sailor");
  buildSailorBackdrop(scene, cakeGroup);
  buildOcean(scene, cakeGroup);

  // 主船船身（蛋糕立在船甲板上）
  const mainShip = addG(scene, cakeGroup, new THREE.Group());
  const hullMain = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.55, 1.6),
    mat(0x654321, 0.6, 0.05)
  );
  hullMain.position.y = -0.12;
  mainShip.add(hullMain);
  const hullSideL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 1.5), mat(0x5c3d1e, 0.65));
  hullSideL.position.set(-2.05, 0.05, 0);
  mainShip.add(hullSideL);
  const hullSideR = hullSideL.clone();
  hullSideR.position.x = 2.05;
  mainShip.add(hullSideR);
  const bowMain = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1, 4), mat(0x8b4513, 0.6));
  bowMain.rotation.z = -Math.PI / 2;
  bowMain.position.set(2.35, 0, 0);
  mainShip.add(bowMain);
  const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 1.55), mat(0x1e3a5f, 0.5));
  sternDeck.position.set(-2.1, 0.35, 0);
  mainShip.add(sternDeck);
  const cabinWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.25, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );
  cabinWin.position.set(-2.1, 0.5, 0.81);
  mainShip.add(cabinWin);
  const mastMain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 10), mat(0x5c3d1e, 0.7));
  mastMain.position.set(0.8, 1.5, -0.5);
  mainShip.add(mastMain);
  const bigSail = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.55 })
  );
  bigSail.position.set(1.05, 1.6, -0.5);
  bigSail.rotation.y = 0.1;
  bigSail.userData.isSail = true;
  mainShip.add(bigSail);
  // 桅杆缆绳
  [[-0.15, 2.6, -0.5], [0.2, 2.2, 0.3]].forEach(([x1, y1, z1]) => {
    const ropeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0.8, 0.5, -0.5),
      new THREE.Vector3(x1, y1, z1),
    ]);
    mainShip.add(
      new THREE.Line(
        ropeGeo,
        new THREE.LineBasicMaterial({ color: 0xd4a574, transparent: true, opacity: 0.85 })
      )
    );
  });
  // 船首灯
  const bowLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );
  bowLantern.position.set(2.1, 0.55, 0);
  bowLantern.userData.lantern = true;
  mainShip.add(bowLantern);
  mainShip.userData.shipSway = true;
  mainShip.userData.baseY = 0;

  // 木质甲板（横纹贴图）
  const deckTex = makeWoodDeckTexture();
  add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.6, 0.1, 64),
      new THREE.MeshStandardMaterial({
        map: deckTex,
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.04,
      })
    )
  ).position.y = 0.05;

  // 甲板缆绳环纹
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rope = add(
      scene,
      cakeGroup,
      new THREE.Mesh(
        new THREE.TorusGeometry(3.15, 0.025, 6, 24),
        mat(0xd4a574, 0.9)
      )
    );
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.11;
    rope.rotation.z = a * 0.15;
  }

  // 船舷栏杆
  const railG = addG(scene, cakeGroup, new THREE.Group());
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = 3.55;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.55, 8),
      mat(white, 0.4, 0.15)
    );
    post.position.set(Math.cos(a) * r, 0.38, Math.sin(a) * r);
    railG.add(post);
    if (i % 2 === 0) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6),
        mat(blue, 0.45, 0.2)
      );
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = a;
      bar.position.copy(post.position);
      bar.position.y += 0.22;
      railG.add(bar);
    }
  }

  // 船舵（侧边）
  const wheel = addG(scene, cakeGroup, new THREE.Group());
  wheel.position.set(-3.2, 0.55, 1.8);
  wheel.rotation.y = 0.6;
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.05, 10, 24),
    mat(gold, 0.25, 0.7)
  );
  wheel.add(wheelRim);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.5, 0.06),
      mat(gold, 0.2, 0.75)
    );
    spoke.rotation.z = a;
    wheel.add(spoke);
  }
  wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), mat(0x8b7355, 0.5)));
  wheel.userData.steeringWheel = true;

  // 大锚
  const anchor = addG(scene, cakeGroup, buildAnchor(0.55, gold, blue));
  anchor.position.set(2.8, 0.35, 2.2);
  anchor.rotation.y = -0.8;

  // 救生圈
  const lifeRing = addG(scene, cakeGroup, new THREE.Group());
  lifeRing.position.set(3.4, 0.7, -0.5);
  lifeRing.rotation.y = -0.3;
  lifeRing.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.07, 12, 32),
      mat(0xef4444, 0.45, 0.1)
    )
  );
  const ringWhite = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.035, 12, 32),
    mat(white, 0.4)
  );
  ringWhite.rotation.x = Math.PI / 2;
  lifeRing.add(ringWhite);

  // 绳缆卷
  const ropeCoil = addG(scene, cakeGroup, new THREE.Group());
  ropeCoil.position.set(-2.5, 0.2, -2.3);
  for (let i = 0; i < 6; i++) {
    const tor = new THREE.Mesh(
      new THREE.TorusGeometry(0.22 - i * 0.02, 0.035, 8, 20),
      mat(0xd4a574, 0.85)
    );
    tor.rotation.x = Math.PI / 2;
    tor.position.y = i * 0.04;
    ropeCoil.add(tor);
  }

  // 木桶
  const barrel = addG(scene, cakeGroup, new THREE.Group());
  barrel.position.set(-3.5, 0.28, -0.8);
  barrel.rotation.y = 0.4;
  const barrelBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.5, 16),
    mat(0x8b5a2b, 0.75)
  );
  barrelBody.position.y = 0.25;
  barrel.add(barrelBody);
  for (let i = 0; i < 3; i++) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.02, 6, 20),
      mat(gold, 0.2, 0.8)
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = 0.1 + i * 0.15;
    barrel.add(hoop);
  }

  // 航海旗帜串
  const bunting = addG(scene, cakeGroup, new THREE.Group());
  const flagColors = [0xef4444, white, blue, gold];
  for (let i = 0; i < 7; i++) {
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.35, 0.22),
      new THREE.MeshStandardMaterial({
        color: flagColors[i % flagColors.length],
        side: THREE.DoubleSide,
        roughness: 0.5,
      })
    );
    flag.position.set(-2.4 + i * 0.55, 1.35 + Math.sin(i * 0.5) * 0.08, -2.8);
    flag.rotation.y = 0.2;
    flag.userData.wavePhase = i;
    bunting.add(flag);
  }
  bunting.userData.isBunting = true;

  // 浮标
  [[-2.8, 2.6], [1.5, -2.8]].forEach(([x, z], i) => {
    const buoy = addG(scene, cakeGroup, new THREE.Group());
    buoy.position.set(x, 0.15, z);
    buoy.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 0.5, 12),
        mat(i === 0 ? 0xef4444 : white, 0.5)
      )
    ).position.y = 0.1;
    buoy.userData.bob = true;
  });

  // 远处灯塔
  const lighthouse = addG(scene, cakeGroup, new THREE.Group());
  lighthouse.position.set(5, 0, -6);
  lighthouse.userData.lighthouse = true;
  lighthouse.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.8, 12), mat(white, 0.5))
  ).position.y = 0.9;
  lighthouse.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 0.5, 12), mat(0xef4444, 0.5))
  ).position.y = 1.95;
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.4, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.6 })
  );
  beam.position.y = 2.35;
  lighthouse.add(beam);
  const beamSweep = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beamSweep.rotation.x = -Math.PI / 2;
  beamSweep.position.set(0, 2.4, -3);
  beamSweep.userData.beamSweep = true;
  lighthouse.add(beamSweep);

  // 甲板海星与指南针指针
  [[1.2, 0.14, 1.8], [-1.5, 0.14, -1.2]].forEach(([x, y, z], i) => {
    const star = addG(scene, cakeGroup, new THREE.Group());
    star.position.set(x, y, z);
    star.rotation.y = i * 0.8;
    for (let a = 0; a < 5; a++) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.02, 0.14),
        mat(i === 0 ? 0xf97316 : 0xfb7185, 0.55)
      );
      arm.rotation.y = (a / 5) * Math.PI * 2;
      arm.position.z = 0.06;
      star.add(arm);
    }
  });

  // 海鸥（简化）
  [[-4, 3, -3], [3, 4, -4], [-2, 3.5, 2]].forEach(([x, y, z], i) => {
    const bird = addG(scene, cakeGroup, new THREE.Group());
    bird.position.set(x, y, z);
    bird.userData.fly = true;
    bird.userData.flyPhase = i;
    bird.userData.baseX = x;
    bird.userData.baseY = y;
    bird.userData.baseZ = z;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mat(white, 0.6));
    bird.add(body);
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.02, 0.06),
      mat(white, 0.5)
    );
    wing.position.y = 0.02;
    bird.add(wing);
  });

  // 夕阳
  add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.CircleGeometry(1.4, 32),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.4 })
    )
  ).position.set(-7, 6, -10);

  // 罗盘装饰（甲板上）
  const compass = addG(scene, cakeGroup, new THREE.Group());
  compass.position.set(0, 0.12, -2.6);
  compass.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.03, 24),
      mat(gold, 0.2, 0.75)
    )
  );
  compass.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24),
      mat(0x1e3a5f, 0.4, 0.3)
    )
  ).position.y = 0.02;
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.02, 0.2),
    mat(0xef4444, 0.4, 0.2)
  );
  needle.position.y = 0.05;
  needle.userData.compassNeedle = true;
  compass.add(needle);

  // 悬挂祝语小旗
  const sailBanner = addG(scene, cakeGroup, new THREE.Group());
  sailBanner.position.set(0, 2.5, -3.2);
  const bannerTex = makeBannerTexture("启航", "#1e3a5f", "#fde68a");
  sailBanner.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.35),
      new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide })
    )
  );
  sailBanner.userData.isBunting = true;

  // 水母
  [
    [-4.5, 0.4, -3.5],
    [3.8, 0.35, 2.2],
  ].forEach(([x, y, z]) => {
    const jelly = addG(scene, cakeGroup, buildJellyfish());
    jelly.position.set(x, y, z);
  });

  // 跃起的海豚
  const dolphin = addG(scene, cakeGroup, new THREE.Group());
  dolphin.position.set(-6, 0.5, -4);
  dolphin.rotation.y = 0.4;
  dolphin.userData.dolphin = true;
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 10),
    mat(0x64748b, 0.45, 0.1)
  );
  body.scale.set(1.8, 0.55, 0.7);
  dolphin.add(body);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 4), mat(0x475569, 0.5));
  fin.rotation.z = Math.PI / 2;
  fin.position.set(-0.45, 0.1, 0);
  dolphin.add(fin);
  const splash = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.55, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 })
  );
  splash.rotation.x = -Math.PI / 2;
  splash.position.y = -0.35;
  splash.userData.splashRing = true;
  dolphin.add(splash);

  // 漂流瓶祝福
  const bottle = addG(scene, cakeGroup, new THREE.Group());
  bottle.position.set(-2.2, 0.18, 2.5);
  bottle.rotation.y = 0.6;
  bottle.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 0.32, 10),
      mat(0x86efac, 0.45, 0.05)
    )
  ).position.y = 0.16;
  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8),
    mat(0xd4a574, 0.7)
  );
  cork.position.y = 0.34;
  bottle.add(cork);
  const scroll = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.02, 0.06),
    mat(0xfff7ed, 0.5)
  );
  scroll.position.set(0, 0.22, 0.06);
  bottle.add(scroll);
  bottle.userData.bob = true;
  bottle.userData.baseY = 0.18;
}

function buildAnchor(scale, gold, blue) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.02, 8, 16),
    mat(gold, 0.15, 0.85)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.55;
  g.add(ring);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), mat(gold, 0.2, 0.7)));
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 8), mat(gold, 0.2, 0.7));
  arm.rotation.z = Math.PI / 2;
  g.add(arm);
  [-1, 1].forEach((s) => {
    const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), mat(blue, 0.35, 0.4));
    fluke.position.set(s * 0.12, -0.2, 0);
    fluke.rotation.z = s * 0.7;
    g.add(fluke);
  });
  return g;
}

// ─── 运动风房间 ─────────────────────────────────────────────

function buildSportyEnv(scene, cakeGroup, theme) {
  const red = theme.frostingAccent ?? 0xdc2626;
  const blue = 0x2563eb;
  const white = 0xffffff;

  buildSkyDome(scene, cakeGroup, theme, "sporty");
  buildSportyStadium(scene, cakeGroup, theme);
  buildSportyField(scene, cakeGroup, theme);

  // 蛋糕展示台（内场草坪上）
  add(
    scene,
    cakeGroup,
    new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3, 0.08, 48),
      mat(0xe2e8f0, 0.5, 0.1)
    )
  ).position.y = 0.04;

  // 起跑器
  const blocks = addG(scene, cakeGroup, new THREE.Group());
  blocks.position.set(-3.2, 0.08, 2.5);
  blocks.rotation.y = 0.5;
  [-0.2, 0, 0.2].forEach((x) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.12, 0.5),
      mat(0x1e293b, 0.5, 0.2)
    );
    block.position.x = x;
    blocks.add(block);
  });

  // 跨栏
  [2.8, -2.5].forEach((z, i) => {
    const hurdle = addG(scene, cakeGroup, new THREE.Group());
    hurdle.position.set(3.5 + i * 0.3, 0, z);
    hurdle.rotation.y = -0.4;
    [-0.35, 0.35].forEach((x) => {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.45, 8),
        mat(white, 0.4, 0.15)
      );
      leg.position.set(x, 0.22, 0);
      hurdle.add(leg);
    });
    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.05, 0.05),
      mat(red, 0.4, 0.2)
    );
    topBar.position.y = 0.42;
    hurdle.add(topBar);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.05, 0.05),
      mat(blue, 0.4)
    );
    stripe.position.y = 0.35;
    hurdle.add(stripe);
    hurdle.userData.hurdleBob = true;
  });

  // 运动鞋
  const shoes = addG(scene, cakeGroup, new THREE.Group());
  shoes.position.set(-2.8, 0.12, -2.2);
  shoes.rotation.y = 0.8;
  [0, 0.35].forEach((z) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.55), mat(white, 0.45));
    shoe.position.z = z;
    shoes.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.58), mat(red, 0.5));
    sole.position.set(0, -0.08, z);
    shoes.add(sole);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.3), mat(blue, 0.45));
    accent.position.set(0, 0.02, z);
    shoes.add(accent);
  });

  // 红色水壶 + 毛巾
  const benchKit = addG(scene, cakeGroup, new THREE.Group());
  benchKit.position.set(3.2, 0, -2.8);
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.28, 12),
    mat(red, 0.45)
  );
  bottle.position.set(0, 0.2, 0);
  benchKit.add(bottle);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8),
    mat(0x1e293b, 0.5)
  );
  cap.position.y = 0.36;
  benchKit.add(cap);
  benchKit.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.3), mat(white, 0.5))
  ).position.set(0.35, 0.08, 0);

  // 奖杯
  const trophy = addG(scene, cakeGroup, new THREE.Group());
  trophy.position.set(-3.6, 0.45, 0.2);
  trophy.rotation.y = 0.3;
  trophy.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 0.2, 16),
      mat(goldColor(), 0.25, 0.8)
    )
  );
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.14, 0.35, 16, 1, true),
    mat(goldColor(), 0.2, 0.85)
  );
  cup.position.y = 0.28;
  trophy.add(cup);
  trophy.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 8), mat(goldColor(), 0.2, 0.8))
  ).position.y = -0.15;

  // 篮球
  const ball = addG(scene, cakeGroup, new THREE.Group());
  ball.position.set(2.2, 0.22, 2.6);
  ball.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 16),
      mat(0xf97316, 0.55, 0.05)
    )
  );
  ball.userData.roll = true;
  for (let i = 0; i < 2; i++) {
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.008, 4, 24),
      mat(0x1e293b, 0.6)
    );
    seam.rotation.x = i === 0 ? Math.PI / 2 : 0;
    ball.add(seam);
  }

  // 哑铃
  const dumbbell = addG(scene, cakeGroup, new THREE.Group());
  dumbbell.position.set(-2.2, 0.1, 2.8);
  dumbbell.rotation.z = Math.PI / 2;
  dumbbell.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 12), mat(0x1e293b, 0.45)));
  [-0.42, 0.42].forEach((x) => {
    dumbbell.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), mat(0x475569, 0.4, 0.3))
    ).position.x = x;
  });

  // 计分牌（LED 生日快乐）
  const scoreboard = addG(scene, cakeGroup, new THREE.Group());
  scoreboard.position.set(0, 1.1, -3.8);
  scoreboard.userData.scoreboard = true;
  scoreboard.add(
    new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.08), mat(0x1e293b, 0.5, 0.15))
  );
  const scoreTex = createTextTexture(["生日快乐"], {
    width: 512,
    height: 200,
    bg: "#0f172a",
    fg: "#4ade80",
    border: "#dc2626",
    fontMain: 'bold 64px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif',
    style: "sporty",
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.45),
    new THREE.MeshBasicMaterial({ map: scoreTex, toneMapped: false, transparent: true })
  );
  screen.position.z = 0.05;
  scoreboard.add(screen);
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.08, 0.021),
    new THREE.MeshBasicMaterial({ color: red })
  );
  stripe.position.set(0, 0.15, 0.05);
  scoreboard.add(stripe);

  // 扩音喇叭
  const megaphone = addG(scene, cakeGroup, new THREE.Group());
  megaphone.position.set(-3.8, 0.25, -1.5);
  megaphone.rotation.y = 0.9;
  megaphone.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 10), mat(red, 0.45))
  ).position.y = 0.18;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 12), mat(red, 0.4));
  horn.rotation.x = -Math.PI / 2;
  horn.position.set(0, 0.38, 0.12);
  megaphone.add(horn);

  // 三角旗串
  const pennants = addG(scene, cakeGroup, new THREE.Group());
  const pColors = [red, white, blue, red, white];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.28, 4),
      mat(pColors[i % pColors.length], 0.45)
    );
    p.rotation.x = Math.PI;
    p.position.set(-2 + i * 0.65, 1.2, -3.2);
    p.userData.wavePhase = i;
    pennants.add(p);
  }
  pennants.userData.isBunting = true;

  // 猫耳发箍（运动主题小道具）
  const catBand = addG(scene, cakeGroup, new THREE.Group());
  catBand.position.set(3.8, 0.15, 0.5);
  catBand.rotation.y = -0.6;
  catBand.add(
    new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), mat(blue, 0.4))
  ).rotation.x = Math.PI / 2;
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), mat(white, 0.5));
    ear.position.set(s * 0.18, 0.18, 0);
    ear.rotation.z = s * -0.25;
    catBand.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), mat(0xf5d0a0, 0.5));
    inner.position.set(s * 0.16, 0.16, 0.02);
    inner.rotation.z = s * -0.25;
    catBand.add(inner);
  });

  // 球门
  [-1, 1].forEach((side) => {
    const goal = addG(scene, cakeGroup, new THREE.Group());
    goal.position.set(0, 0, side * 5.6);
    goal.rotation.y = side > 0 ? Math.PI : 0;
    const postMat = mat(white, 0.35, 0.2);
    [-1.1, 1.1].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), postMat);
      post.position.set(x, 0.38, 0);
      goal.add(post);
    });
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 8), postMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.y = 0.75;
    goal.add(cross);
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.7),
      new THREE.MeshBasicMaterial({ color: white, transparent: true, opacity: 0.15, wireframe: true })
    );
    net.position.set(0, 0.38, side * 0.08);
    goal.add(net);
  });

  // 替补席长凳
  const bench = addG(scene, cakeGroup, new THREE.Group());
  bench.position.set(-5.2, 0, 3.5);
  bench.rotation.y = 0.5;
  bench.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.45), mat(0x1e293b, 0.55)));
  [-0.55, 0.55].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), mat(0x475569, 0.5));
    leg.position.set(x, -0.18, 0);
    bench.add(leg);
  });
  bench.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.3), mat(white, 0.5))).position.set(0.5, 0.12, 0.2);

  // 足球
  const soccer = addG(scene, cakeGroup, new THREE.Group());
  soccer.position.set(-1.2, 0.18, 4.2);
  soccer.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), mat(white, 0.5)));
  const pent = new THREE.Mesh(
    new THREE.CircleGeometry(0.05, 5),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  pent.rotation.x = -Math.PI / 2;
  pent.position.y = 0.16;
  soccer.add(pent);
  soccer.userData.roll = true;

  // 四角旗
  [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]].forEach(([x, z], i) => {
    const corner = addG(scene, cakeGroup, new THREE.Group());
    corner.position.set(x, 0, z);
    corner.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), mat(white, 0.4))
    ).position.y = 0.45;
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.35, 0.25),
      mat(i % 2 === 0 ? red : blue, 0.45)
    );
    flag.position.set(0.18, 0.75, 0);
    flag.userData.wavePhase = i;
    corner.add(flag);
    corner.userData.isBunting = true;
  });

  // 球场泛光灯架（简化）
  [-4, 4].forEach((x) => {
    const pole = addG(scene, cakeGroup, new THREE.Group());
    pole.position.set(x, 0, -4.5);
    pole.userData.stadiumPole = true;
    pole.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8), mat(0x64748b, 0.5, 0.3))
    ).position.y = 1.4;
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.12, 0.2),
      mat(white, 0.3, 0.2)
    );
    lamp.position.y = 2.85;
    lamp.userData.stadiumLamp = true;
    pole.add(lamp);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 5, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.04,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cone.position.set(0, 4.5, 2.5);
    cone.rotation.x = Math.PI;
    pole.add(cone);
  });

  // 领奖台
  const podium = addG(scene, cakeGroup, new THREE.Group());
  podium.position.set(4.2, 0, -1.8);
  podium.rotation.y = -0.5;
  [0.22, 0.32, 0.18].forEach((h, i) => {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.55 - i * 0.08, h, 0.4),
      mat(i === 1 ? 0xfbbf24 : i === 0 ? 0x94a3b8 : 0xb45309, 0.45, i === 1 ? 0.4 : 0.1)
    );
    step.position.set(i * 0.42 - 0.42, h / 2, 0);
    podium.add(step);
  });
  const medal = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.025, 8, 20),
    mat(0xfbbf24, 0.2, 0.75)
  );
  medal.rotation.y = Math.PI / 2;
  medal.position.set(0, 0.38, 0);
  podium.add(medal);

  // 裁判哨
  const whistle = addG(scene, cakeGroup, new THREE.Group());
  whistle.position.set(2.6, 0.12, -2.4);
  whistle.rotation.y = -0.3;
  whistle.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), mat(0xfbbf24, 0.3, 0.6)));
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.12), mat(0xfbbf24, 0.3, 0.5));
  mouth.position.x = 0.08;
  whistle.add(mouth);

  const spot = new THREE.SpotLight(white, 0.35, 22, Math.PI / 5, 0.5);
  spot.position.set(0, 9, 4);
  spot.target.position.set(0, 1, 0);
  scene.add(spot);
  scene.add(spot.target);
}

function goldColor() {
  return 0xfbbf24;
}

/** 每帧环境微动 */
export function updateSceneTheme(cakeGroup, style, t) {
  updatePosterEffects(cakeGroup, t);
  updateThemeFloaties(cakeGroup, t);

  if (style === "sailor") {
    if (cakeGroup.userData.sea) {
      cakeGroup.userData.sea.material.opacity = 0.72 + Math.sin(t * 2) * 0.06;
    }
    if (cakeGroup.userData.oceanTex) {
      cakeGroup.userData.oceanTex.offset.x = t * 0.03;
      cakeGroup.userData.oceanTex.offset.y = t * 0.015;
    }
    if (cakeGroup.userData.seaWaves) {
      cakeGroup.userData.seaWaves.material.opacity = 0.18 + Math.sin(t * 2.2 + 1) * 0.08;
      cakeGroup.userData.seaWaves.position.x = Math.sin(t * 0.8) * 0.08;
    }
    if (cakeGroup.userData.seaShimmer) {
      cakeGroup.userData.seaShimmer.material.opacity = 0.08 + Math.sin(t * 1.4) * 0.05;
      cakeGroup.userData.seaShimmer.scale.x = 1 + Math.sin(t * 0.7) * 0.08;
    }
  }

  if (style === "sporty") {
    const track = cakeGroup.userData.trackSurface;
    if (track?.material) {
      track.material.emissive = track.material.emissive || new THREE.Color(0x000000);
      track.material.emissive.setHex(0x7f1d1d);
      track.material.emissiveIntensity = 0.08 + Math.sin(t * 3) * 0.04;
    }
  }

  if (cakeGroup.userData.ambientGroup) {
    cakeGroup.userData.ambientGroup.children.forEach((p) => {
      const a = p.userData.ambient;
      if (!a?.base) return;
      p.position.y = a.base.y + Math.sin(t * 0.8 + a.phase) * a.ampY;
      p.position.x = a.base.x + Math.sin(t * 0.5 + a.phase) * a.ampX;
      p.position.z = a.base.z + Math.cos(t * 0.45 + a.phase) * a.ampX;
      if (p.material) {
        p.material.opacity = 0.12 + Math.sin(t * 2 + a.phase) * 0.12;
      }
      if (p.geometry?.type === "PlaneGeometry") {
        p.rotation.y = t * 0.4 + a.phase;
      }
    });
  }

  (cakeGroup.userData.envAnim || []).forEach((obj) => {
    if (obj.userData.island) {
      obj.position.y = Math.sin(t * 0.7 + obj.position.x * 0.1) * 0.05;
    }
    if (obj.userData.jellyfish) {
      obj.position.y += Math.sin(t * 1.2 + obj.position.x) * 0.003;
      obj.traverse((ch) => {
        if (ch.userData?.isTentacle) {
          ch.rotation.x = Math.sin(t * 3 + ch.position.x * 10) * 0.25;
        }
      });
    }
    if (obj.userData.dolphin) {
      const jump = Math.max(0, Math.sin(t * 0.9)) * 0.5;
      obj.position.y = 0.35 + jump;
      obj.rotation.z = Math.sin(t * 0.9) * 0.15;
      obj.traverse((ch) => {
        if (ch.userData?.splashRing) {
          ch.material.opacity = jump > 0.1 ? 0.15 + jump * 0.25 : 0.05;
          ch.scale.setScalar(1 + jump * 0.5);
        }
      });
    }
    if (obj.userData.hurdleBob) {
      obj.position.y = Math.sin(t * 2.5 + obj.position.z) * 0.02;
    }
    if (obj.userData.scoreboard) {
      obj.traverse((ch) => {
        if (ch.isMesh && ch.material?.map) {
          ch.material.opacity = 0.88 + Math.sin(t * 4) * 0.12;
        }
      });
    }
    if (obj.userData.cloudDrift) {
      obj.position.x = obj.userData.baseX + Math.sin(t * 0.25 + obj.userData.baseX) * 0.35;
    }
    if (obj.userData.fishSchool) {
      obj.rotation.y = t * 0.15;
      obj.children.forEach((fish, i) => {
        fish.position.y = Math.sin(t * 2 + i) * 0.08;
      });
    }
    if (obj.userData.lighthouse) {
      obj.traverse((ch) => {
        if (ch.userData?.beamSweep) {
          ch.rotation.z = t * 0.5;
          ch.material.opacity = 0.05 + Math.sin(t * 2) * 0.04;
        }
      });
    }
    if (obj.userData.stadiumPole) {
      obj.traverse((ch) => {
        if (ch.userData?.stadiumLamp && ch.material?.emissive !== undefined) {
          ch.material.emissive = ch.material.emissive || new THREE.Color(0);
          ch.material.emissive.setHex(0xffffff);
          ch.material.emissiveIntensity = 0.15 + Math.sin(t * 4 + obj.position.x) * 0.12;
        }
      });
    }
    if (obj.userData.finishLine) {
      obj.children.forEach((ch) => {
        if (ch.isMesh && ch.material) {
          const i = ch.userData.checkerIndex ?? 0;
          ch.material.opacity = 0.75 + Math.sin(t * 4 + i * 0.5) * 0.25;
        }
      });
    }
    if (obj.userData.shipSway) {
      const base = obj.userData.baseY ?? 0;
      obj.position.y = base + Math.sin(t * 1.2 + obj.position.x) * 0.06;
      obj.rotation.z = Math.sin(t * 0.9 + obj.position.z) * 0.03;
      obj.traverse((ch) => {
        if (ch.userData?.isSail) {
          ch.rotation.z = Math.sin(t * 1.5 + obj.position.x) * 0.08;
        }
        if (ch.userData?.isPalm) {
          ch.rotation.z = Math.sin(t * 1.1 + (ch.parent?.userData?.palmSway ?? 0)) * 0.15;
        }
      });
    }
    if (obj.userData.bob) {
      const base = obj.userData.baseY ?? 0.15;
      obj.position.y = base + Math.sin(t * 2.5 + obj.position.x) * 0.04;
    }
    if (obj.userData.fly) {
      const ph = obj.userData.flyPhase ?? 0;
      obj.position.y = obj.userData.baseY + Math.sin(t * 1.5 + ph) * 0.12;
      obj.position.x = obj.userData.baseX + Math.cos(t + ph) * 0.15;
      obj.position.z = obj.userData.baseZ + Math.sin(t * 0.7 + ph) * 0.1;
      obj.rotation.y = Math.sin(t * 0.8 + ph) * 0.2;
    }
    if (obj.userData.roll) {
      obj.rotation.x = t * 0.3;
      obj.rotation.z = t * 0.2;
    }
    if (obj.userData.isBunting) {
      obj.children.forEach((flag, i) => {
        if (flag.isMesh) {
          flag.rotation.z = Math.sin(t * 2 + (flag.userData.wavePhase ?? i)) * 0.12;
        }
      });
    }
    if (obj.userData.steeringWheel) {
      obj.rotation.z = Math.sin(t * 0.4) * 0.1;
    }
    obj.traverse?.((ch) => {
      if (ch.userData?.compassNeedle) {
        ch.rotation.y = t * 0.35;
      }
      if (ch.userData?.lantern && ch.material) {
        ch.material.opacity = 0.75 + Math.sin(t * 5 + (ch.position?.x ?? 0)) * 0.25;
      }
    });
  });
}
