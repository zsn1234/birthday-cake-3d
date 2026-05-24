import { THREE } from "./three-global.js";
import { TOON_RENDER, toonMat } from "./toon-render.js";

/**
 * 用 Canvas 绘制文字贴图（无需外部字体文件）
 */
export function createTextTexture(lines, options = {}) {
  const {
    width = 512,
    height = 256,
    bg = "#1e3a5f",
    bgAlpha = 1,
    fg = "#fde68a",
    fg2 = "#ffffff",
    border = "#fbbf24",
    fontMain = 'bold 72px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif',
    fontSub = '600 36px "Noto Sans SC", sans-serif',
    style = "sailor",
  } = options;

  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");

  if (bgAlpha >= 1) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = style === "sporty" ? 10 : 8;
    ctx.strokeRect(6, 6, width - 12, height - 12);
    if (style === "sporty") {
      ctx.fillStyle = border;
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(12 + i * 82, height - 18, 40, 6);
      }
    }
  }

  const main = Array.isArray(lines) ? lines[0] : lines;
  const sub = Array.isArray(lines) && lines.length > 1 ? lines[1] : null;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = fontMain;
  const mainY = sub ? height * 0.38 : height / 2;

  if (TOON_RENDER) {
    ctx.lineJoin = "round";
    ctx.strokeStyle = style === "sporty" ? "#4c1d95" : "#1e3a5f";
    ctx.lineWidth = 10;
    ctx.strokeText(main, width / 2, mainY);
    ctx.fillStyle = fg;
    ctx.shadowColor = style === "sporty" ? "rgba(244,63,94,0.5)" : "rgba(125,211,252,0.55)";
    ctx.shadowBlur = 12;
    ctx.fillText(main, width / 2, mainY);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = fg;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 6;
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 3;
    ctx.strokeText(main, width / 2, mainY);
    ctx.fillText(main, width / 2, mainY);
  }

  if (sub) {
    ctx.shadowBlur = TOON_RENDER ? 8 : 4;
    ctx.fillStyle = fg2;
    ctx.font = fontSub;
    if (TOON_RENDER) {
      ctx.strokeStyle = style === "sporty" ? "#312e81" : "#0c4a6e";
      ctx.lineWidth = 5;
      ctx.strokeText(sub, width / 2, height * 0.68);
    }
    ctx.fillText(sub, width / 2, height * 0.68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function matBasic(map, transparent = false) {
  return new THREE.MeshBasicMaterial({
    map,
    transparent,
    opacity: transparent ? 0.98 : 1,
    side: THREE.DoubleSide,
    depthWrite: !transparent,
  });
}

/** 立牌：生日快乐 + 副标题 */
export function addBirthdayPlaque(parent, y, theme, style, lines) {
  const g = new THREE.Group();
  g.position.set(style === "sporty" ? -0.52 : 0.52, y, 0.44);
  g.rotation.y = style === "sporty" ? 0.55 : -0.55;

  const tex = createTextTexture(lines, {
    width: 512,
    height: 280,
    bg: style === "sailor" ? "#1e3a5f" : "#1e293b",
    fg: style === "sailor" ? "#fde68a" : "#ffffff",
    fg2: style === "sailor" ? "#bae6fd" : "#fca5a5",
    border: theme.plaqueAccent ?? (style === "sailor" ? "#fbbf24" : "#dc2626"),
    style,
  });

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.42, 0.05),
    toonMat(theme.plaqueBase ?? 0x1e3a5f, 0.45, style === "sailor" ? 0.12 : 0.08)
  );
  g.add(board);

  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.36), matBasic(tex));
  face.position.z = 0.028;
  g.add(face);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.46, 0.03),
    toonMat(theme.plaqueAccent ?? 0xfbbf24, 0.25, 0.65)
  );
  frame.position.z = -0.01;
  g.add(frame);

  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.025, 0.38, 8),
    toonMat(theme.plaqueBase ?? 0x1e3a5f, 0.5, 0)
  );
  stick.position.y = -0.36;
  g.add(stick);

  parent.add(g);
  return g;
}

/** 顶层圆形「生日快乐」牌 */
export function addTopBirthdayDisc(parent, y, theme, style, message = "生日快乐") {
  const g = new THREE.Group();
  g.position.set(0, y, 0);

  const tex = createTextTexture([message], {
    width: 512,
    height: 512,
    bg: style === "sailor" ? "#2563eb" : "#dc2626",
    fg: "#ffffff",
    border: theme.standGold ?? "#fbbf24",
    fontMain: 'bold 88px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif',
    style,
  });

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.44, 0.05, 48),
    new THREE.MeshStandardMaterial({
      color: theme.plaqueAccent ?? 0xfbbf24,
      roughness: 0.2,
      metalness: 0.75,
    })
  );
  disc.position.y = 0.02;
  g.add(disc);

  const topFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 48),
    matBasic(tex)
  );
  topFace.rotation.x = -Math.PI / 2;
  topFace.position.y = 0.052;
  g.add(topFace);

  if (style === "sailor") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.025, 8, 48),
      new THREE.MeshStandardMaterial({ color: theme.standGold ?? 0xfbbf24, metalness: 0.8, roughness: 0.2 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);
  }

  parent.add(g);
  return g;
}

/** 围在蛋糕层侧面的横幅条 */
export function addTierMessageBand(parent, tierCfg, theme, style, text) {
  const y = tierCfg.y;
  const r = tierCfg.rTop + 0.08;
  const items = [];

  const tex = createTextTexture([text], {
    width: 640,
    height: 128,
    bg: style === "sailor" ? "#1e40af" : "#991b1b",
    fg: "#ffffff",
    border: theme.standGold ?? "#fbbf24",
    fontMain: 'bold 56px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif',
    style,
  });

  const angles = [0, Math.PI * 0.55, Math.PI * 1.1];
  angles.forEach((a) => {
    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.14),
      matBasic(tex, true)
    );
    band.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    band.lookAt(Math.cos(a) * (r + 1), y, Math.sin(a) * (r + 1));
    parent.add(band);
    items.push(band);
  });

  return items;
}

/** 蜡烛上的小标签 */
export function addCandleTag(candleGroup, theme, style) {
  const tex = createTextTexture(["寿"], {
    width: 128,
    height: 128,
    bg: theme.plaqueAccent ?? "#fbbf24",
    fg: "#ffffff",
    border: null,
    fontMain: 'bold 64px "ZCOOL KuaiLe", serif',
    style,
  });
  const tag = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), matBasic(tex));
  tag.position.set(0.09, 0.35, 0);
  tag.rotation.y = Math.PI / 2;
  candleGroup.add(tag);
  return tag;
}
