/** 把错误直接显示在页面上，不依赖控制台 */
export function installErrorOverlay() {
  const show = (msg) => {
    let box = document.getElementById("error-overlay");
    if (!box) {
      box = document.createElement("div");
      box.id = "error-overlay";
      box.style.cssText =
        "position:fixed;bottom:12px;left:12px;right:12px;max-height:40vh;overflow:auto;" +
        "background:rgba(127,29,29,0.95);color:#fecaca;padding:12px 14px;border-radius:12px;" +
        "font-size:13px;line-height:1.5;z-index:99999;box-shadow:0 8px 32px rgba(0,0,0,0.4)";
      document.body.appendChild(box);
    }
    box.innerHTML = `<strong>运行错误</strong><br>${msg}<br><small style="opacity:0.85">提示：控制台请点击「默认级别」并清空过滤框</small>`;
  };

  window.addEventListener("error", (e) => {
    show(`${e.message || e.error}<br><code style="font-size:11px;word-break:break-all">${e.filename || ""}:${e.lineno || ""}</code>`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    show(r?.message || String(r));
  });
}

export function whenCanvasReady(selector = ".canvas-wrap", min = 50, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const tick = () => {
      if (performance.now() - t0 > timeoutMs) {
        reject(new Error("画布区域初始化超时，请刷新页面重试"));
        return;
      }
      const wrap = document.querySelector(selector);
      if (wrap && wrap.clientWidth >= min && wrap.clientHeight >= min) {
        resolve(wrap);
        return;
      }
      requestAnimationFrame(tick);
    };
    if (document.readyState === "complete") tick();
    else window.addEventListener("load", tick, { once: true });
  });
}

export function setBootStatus(msg) {
  const el = document.getElementById("boot-status");
  if (el) el.textContent = msg || "";
}
