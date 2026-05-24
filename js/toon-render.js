import { THREE } from "./three-global.js";

/** 卡通渲染（Toon 材质 + 明亮调色） */
export const TOON_RENDER = true;

let gradientMap = null;

export function getGradientMap() {
  if (gradientMap) return gradientMap;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, "#e8e8e8");
  g.addColorStop(0.72, "#b0b0b0");
  g.addColorStop(1, "#707070");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 64);
  gradientMap = new THREE.CanvasTexture(c);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  return gradientMap;
}

export function toonMat(color, rough = 0.55, metal = 0) {
  if (!TOON_RENDER) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  }
  if (THREE.MeshToonMaterial) {
    const m = new THREE.MeshToonMaterial({
      color,
      gradientMap: getGradientMap(),
    });
    if (metal > 0.3) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = metal * 0.35;
    }
    return m;
  }
  return new THREE.MeshLambertMaterial({ color });
}

/** 主题天空：航海夕阳 / 赛场晴空 */
export function makeStylizedSkyTexture(topHex, bottomHex, style) {
  const top = new THREE.Color(topHex);
  const bottom = new THREE.Color(bottomHex);
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 256;
  const ctx = c.getContext("2d");

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (style === "sailor") {
    g.addColorStop(0, "#e0f2fe");
    g.addColorStop(0.22, `#${top.getHexString()}`);
    g.addColorStop(0.55, "#7ec8e8");
    g.addColorStop(0.82, `#${bottom.getHexString()}`);
    g.addColorStop(1, "#0f2744");
  } else {
    g.addColorStop(0, "#f0f9ff");
    g.addColorStop(0.25, `#${top.getHexString()}`);
    g.addColorStop(0.55, "#93c5fd");
    g.addColorStop(1, `#${bottom.getHexString()}`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 256);

  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  const clouds =
    style === "sailor"
      ? [
          [1, 42, 28],
          [5, 58, 22],
          [2, 78, 18],
        ]
      : [
          [2, 38, 24],
          [6, 52, 20],
          [1, 68, 16],
        ];
  clouds.forEach(([cx, cy, r]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.35, cy - r * 0.08, r * 0.42, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.65, cy, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  });

  if (style === "sailor") {
    const sunG = ctx.createRadialGradient(4, 32, 0, 4, 32, 26);
    sunG.addColorStop(0, "rgba(253, 230, 138, 1)");
    sunG.addColorStop(0.45, "rgba(251, 191, 36, 0.45)");
    sunG.addColorStop(1, "transparent");
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, 8, 80);
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(0, 0, 8, 48);
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (let i = 0; i < 10; i++) {
    const sx = (i * 17) % 8;
    const sy = 14 + (i * 23) % 90;
    ctx.fillRect(sx, sy, 1, 1);
  }

  return new THREE.CanvasTexture(c);
}

export function applyToonRenderer(renderer) {
  if (!TOON_RENDER || !renderer) return;
  if (renderer.toneMappingExposure !== undefined) {
    renderer.toneMappingExposure = 1.22;
  }
}

/** 场景漂浮微粒：航海气泡/星光 · 赛场纸屑/星光 */
export function buildThemeFloaties(cakeGroup, style) {
  const root = new THREE.Group();
  root.userData.themeFloaties = true;
  const isSailor = style === "sailor";
  const palette = isSailor
    ? [0xffffff, 0x7dd3fc, 0xfde68a, 0xbae6fd]
    : [0xef4444, 0xffffff, 0x2563eb, 0xfbbf24];

  for (let i = 0; i < 18; i++) {
    const kind = i % 3;
    let geo;
    if (isSailor) {
      geo =
        kind === 0
          ? new THREE.SphereGeometry(0.03 + Math.random() * 0.05, 8, 8)
          : starGeometry(0.055);
    } else {
      geo =
        kind === 0
          ? new THREE.PlaneGeometry(0.05, 0.12)
          : kind === 1
            ? starGeometry(0.05)
            : new THREE.SphereGeometry(0.03, 6, 6);
    }
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.2 + Math.random() * 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.position.set((Math.random() - 0.5) * 12, 1 + Math.random() * 6, (Math.random() - 0.5) * 12);
    mesh.userData.floatie = {
      phase: Math.random() * Math.PI * 2,
      base: mesh.position.clone(),
      spin: (Math.random() - 0.5) * 0.02,
    };
    root.add(mesh);
  }
  cakeGroup.add(root);
  if (!cakeGroup.userData.envAnim) cakeGroup.userData.envAnim = [];
  cakeGroup.userData.envAnim.push(root);
  cakeGroup.userData.themeFloaties = root;
  return root;
}

function starGeometry(size) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? size : size * 0.45;
    const fn = i === 0 ? "moveTo" : "lineTo";
    shape[fn](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

export function updateThemeFloaties(cakeGroup, t) {
  const root = cakeGroup.userData.themeFloaties;
  if (!root) return;
  root.children.forEach((p) => {
    const f = p.userData.floatie;
    if (!f?.base) return;
    p.position.y = f.base.y + Math.sin(t * 0.9 + f.phase) * 0.35;
    p.position.x = f.base.x + Math.sin(t * 0.5 + f.phase) * 0.18;
    p.rotation.z += f.spin;
    if (p.material) {
      p.material.opacity = 0.15 + Math.sin(t * 2 + f.phase) * 0.12;
    }
  });
}
