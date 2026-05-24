import { THREE } from "./three-global.js";

const posterCache = new Map();

function resolvePosterUrl(url) {
  if (url.startsWith("http") || url.startsWith("/") || url.startsWith("data:")) return url;
  try {
    return new URL(url, window.location.href).href;
  } catch {
    return url;
  }
}

function makeFallbackTexture(style) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const ctx = c.getContext("2d");
  const isSailor = style === "sailor";

  const g = ctx.createLinearGradient(0, 0, 0, 640);
  if (isSailor) {
    g.addColorStop(0, "#7ec8e8");
    g.addColorStop(0.5, "#2563eb");
    g.addColorStop(1, "#0c1a2e");
  } else {
    g.addColorStop(0, "#e0f2fe");
    g.addColorStop(1, "#fce7f3");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.strokeStyle = isSailor ? "#fbbf24" : "#ec4899";
  ctx.lineWidth = 12;
  ctx.strokeRect(16, 16, 992, 608);

  ctx.fillStyle = isSailor ? "#fde68a" : "#ffffff";
  ctx.font = 'bold 72px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("祝你生日快乐", 512, 140);

  ctx.fillStyle = isSailor ? "#bae6fd" : "#64748b";
  ctx.font = '32px "Noto Sans SC", sans-serif';
  ctx.fillText(isSailor ? "朋友" : "朋友", 512, 520);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 加载生日海报贴图（按 URL 分别缓存） */
export function loadPosterTexture(url = "assets/poster-sporty.png", style = "sporty") {
  const key = `${style}:${url}`;
  if (posterCache.has(key)) return Promise.resolve(posterCache.get(key));

  const src = resolvePosterUrl(url);

  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      src,
      (tex) => {
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        posterCache.set(key, tex);
        resolve(tex);
      },
      undefined,
      (err) => {
        console.warn("海报图片加载失败，使用备用图:", src, err);
        const tex = makeFallbackTexture(style);
        posterCache.set(key, tex);
        resolve(tex);
      }
    );
  });
}

/** 正对观众的一面墙：大海报 */
export function addFrontPosterWall(scene, cakeGroup, tex, style = "sporty") {
  const posterZ = -8.6;
  const posterY = 4.5;
  const frameColor = style === "sailor" ? 0xfbbf24 : 0xdc2626;
  const lightColor = style === "sailor" ? 0x93c5fd : 0xfca5a5;

  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 9.2),
    new THREE.MeshBasicMaterial({ color: frameColor, fog: false })
  );
  frame.position.set(0, posterY, posterZ - 0.08);
  frame.renderOrder = 90;
  cakeGroup.add(frame);

  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 8.8),
    new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
      depthWrite: true,
    })
  );
  poster.position.set(0, posterY, posterZ);
  poster.renderOrder = 100;
  cakeGroup.add(poster);
  cakeGroup.userData.envProps.push(poster, frame);
  cakeGroup.userData.frontPoster = poster;

  const spot = new THREE.SpotLight(lightColor, 0.7, 25, Math.PI / 3.5, 0.5);
  spot.position.set(0, 8, -4);
  spot.target.position.set(0, posterY, posterZ);
  cakeGroup.add(spot);
  cakeGroup.add(spot.target);
  cakeGroup.userData.posterSpot = spot;

  // 海报框角灯
  const bulbs = [];
  [[-7.2, posterY + 4], [7.2, posterY + 4], [-7.2, posterY - 4], [7.2, posterY - 4]].forEach(([x, y]) => {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: frameColor })
    );
    bulb.position.set(x, y, posterZ - 0.05);
    bulb.userData.posterBulb = true;
    cakeGroup.add(bulb);
    bulbs.push(bulb);
  });
  cakeGroup.userData.posterBulbs = bulbs;

  return poster;
}

/** 海报灯光呼吸 */
export function updatePosterEffects(cakeGroup, t) {
  if (cakeGroup.userData.posterSpot) {
    cakeGroup.userData.posterSpot.intensity = 0.58 + Math.sin(t * 2.2) * 0.14;
  }
  (cakeGroup.userData.posterBulbs || []).forEach((b, i) => {
    if (b.material) {
      b.material.opacity = 0.7 + Math.sin(t * 3 + i) * 0.3;
    }
  });
}
