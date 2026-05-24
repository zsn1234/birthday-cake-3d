import { FRIENDS } from "./config.js";
import { BirthdayCake } from "./birthday-cake.js";
import { createPlayer, setupPlayer } from "./player.js";
import { installErrorOverlay, whenCanvasReady, setBootStatus } from "./boot.js";

function showLoadError(msg) {
  const wrap = document.querySelector(".canvas-wrap");
  if (!wrap) return;
  const canvas = wrap.querySelector("canvas");
  if (canvas) canvas.style.display = "none";
  let el = wrap.querySelector(".load-error");
  if (!el) {
    el = document.createElement("p");
    el.className = "load-error";
    el.style.cssText =
      "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;" +
      "padding:1.5rem;text-align:center;color:#fecaca;line-height:1.6;z-index:3";
    wrap.appendChild(el);
  }
  el.innerHTML = `${msg}<br><small style="opacity:0.8">按 F12 → 控制台 → 清空过滤框，查看红色报错</small>`;
}

function setLoading(on) {
  const wrap = document.querySelector(".canvas-wrap");
  if (!wrap) return;
  let el = wrap.querySelector(".load-hint");
  if (on) {
    if (!el) {
      el = document.createElement("p");
      el.className = "load-hint";
      el.textContent = "蛋糕加载中…";
      el.style.cssText =
        "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;" +
        "font-size:1rem;opacity:0.85;pointer-events:none;z-index:2";
      wrap.appendChild(el);
    }
  } else if (el) {
    el.remove();
  }
}

export async function initCakePage(friendId) {
  installErrorOverlay();

  const friend = FRIENDS[friendId];
  if (!friend) return;

  document.body.classList.add(friend.themeClass, "party-ui");

  if (new URLSearchParams(location.search).get("standalone") === "1") {
    document.querySelector(".back-link")?.remove();
  }

  const wish = friend.wish || friend.title;
  document.title = wish;

  const titleEl = document.getElementById("pageTitle");
  if (titleEl) titleEl.textContent = `${friend.emoji} ${wish}`;

  const subEl = document.querySelector(".subtitle");
  if (subEl && friend.tips) subEl.textContent = friend.tips;

  const root = document.querySelector(".cake-card");
  if (!root) {
    showLoadError("页面结构异常：找不到蛋糕容器");
    return;
  }

  setLoading(true);
  setBootStatus("准备画布…");

  try {
    if (!window.THREE) {
      throw new Error("Three.js 未加载，请检查网络后刷新（需用 localhost 打开）");
    }

    setBootStatus("等待画布尺寸…");
    await whenCanvasReady(".canvas-wrap", 80);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    setBootStatus("正在生成 3D 蛋糕…");
    new BirthdayCake(root, friend);
    setLoading(false);
    setBootStatus("");

    const player = createPlayer();
    setupPlayer(player, { autoPlay: true });
  } catch (err) {
    console.error(err);
    setLoading(false);
    showLoadError(`加载失败：${err.message || err}`);
  }
}
