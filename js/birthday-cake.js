import { THREE } from "./three-global.js";
import {
  buildDetailedCake,
  createDetailedCandle,
  createDetailedSlice,
} from "./cake-builder.js";
import { buildSceneTheme, updateSceneTheme } from "./scene-theme.js";
import { applyToonRenderer, TOON_RENDER } from "./toon-render.js";
import { addCandleTag } from "./cake-text.js";
import { loadPosterTexture, addFrontPosterWall } from "./scene-poster.js";

const STATES = { LIT: "lit", BLOWN: "blown", PULLED: "pulled", EATING: "eating", FINISHED: "finished" };
const BITES_PER_LAYER = 8;

export class BirthdayCake {
  constructor(rootEl, friendConfig) {
    this.rootEl = rootEl;
    this.config = friendConfig;
    this.theme = friendConfig.theme;

    this.canvas = rootEl.querySelector("canvas");
    this.statusEl = rootEl.querySelector(".status");
    this.blowFill = rootEl.querySelector(".blow-fill");
    this.btns = {
      blow: rootEl.querySelector('[data-action="blow"]'),
      pull: rootEl.querySelector('[data-action="pull"]'),
      eat: rootEl.querySelector('[data-action="eat"]'),
      reset: rootEl.querySelector('[data-action="reset"]'),
    };
    this.stepEls = document.querySelectorAll(".step-item");
    this.blowBar = rootEl.querySelector(".blow-bar");

    this.state = STATES.LIT;
    this.blowProgress = 0;
    this.blowTarget = 100;
    this.isBlowing = false;
    this.micAnalyser = null;
    this.micBaseline = 0;
    this.micWarmupLeft = 0;
    this.micInitPromise = null;
    this.candles = [];
    this.flames = [];
    this.eatenCount = 0;
    this.bitesOnLayer = 0;
    this.activeLayer = 2;
    this.pullAnim = 0;
    this.decorations = [];
    this.crumbMeshes = [];

    this._initScene();
    this._bindControls();
    this._bindInteraction();
    this._buildCake();
    this._resize();
    this._animate();
  }

  _initScene() {
    const wrap = this.canvas.parentElement;
    const w = Math.max(wrap.clientWidth, 1);
    const h = Math.max(wrap.clientHeight, 1);

    if (!this.canvas) {
      throw new Error("找不到 canvas 元素");
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    if (!this.renderer.getContext()) {
      throw new Error("WebGL 不可用，请更新显卡驱动或换 Chrome/Edge 浏览器");
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.shadowMap.enabled = false;
    if (THREE.ACESFilmicToneMapping) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
    }
    if (THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    applyToonRenderer(this.renderer);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    this.camera.position.set(0, 4.5, 8);

    this.autoRotate = true;
    this.rotY = 0;
    this.rotX = 0.12;
    this.targetRotY = 0;
    this.targetRotX = 0.12;
    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.zoom = 8.2;
    this.targetZoom = 8.2;
    this._pageVisible = true;

    const isSailor = this.config.style === "sailor";
    const isSporty = this.config.style === "sporty";
    const ambColor = isSailor ? 0xe8f4fc : 0xf0f4ff;
    this.scene.add(new THREE.AmbientLight(ambColor, TOON_RENDER ? 0.55 : isSailor ? 0.52 : 0.48));
    this.scene.add(
      new THREE.HemisphereLight(
        isSailor ? 0xbae6fd : isSporty ? 0xdbeafe : 0xffffff,
        isSailor ? 0x1e3a5f : isSporty ? 0x14532d : 0x1e293b,
        TOON_RENDER ? 0.5 : isSailor ? 0.48 : 0.42
      )
    );

    const key = new THREE.DirectionalLight(isSailor ? 0xfff7ed : 0xffffff, TOON_RENDER ? 1.02 : isSailor ? 1.05 : 1.15);
    key.position.set(isSailor ? 6 : 5, 10, isSailor ? 5 : 7);
    this.scene.add(key);

    const rimColor = isSailor ? 0x93c5fd : isSporty ? 0xfca5a5 : 0xffc8e0;
    const rim = new THREE.DirectionalLight(rimColor, isSailor ? 0.5 : 0.55);
    rim.position.set(-6, 4, -5);
    this.scene.add(rim);

    const fillColor = isSailor ? 0xfde68a : isSporty ? 0x86efac : 0x93c5fd;
    const fill = new THREE.PointLight(
      fillColor,
      TOON_RENDER ? 0.48 : isSailor ? 0.45 : isSporty ? 0.38 : 0.35,
      22
    );
    fill.position.set(0, 5, 4);
    this.scene.add(fill);

    if (isSporty) {
      const stadium = new THREE.SpotLight(0xffffff, 0.28, 18, Math.PI / 6, 0.6);
      stadium.position.set(0, 8, 2);
      stadium.target.position.set(0, 0.5, 0);
      this.scene.add(stadium);
      this.scene.add(stadium.target);
    }

    this.cakeGroup = new THREE.Group();
    this.scene.add(this.cakeGroup);

    this.candleGroup = new THREE.Group();
    this.cakeGroup.add(this.candleGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    this._meshCount = 0;

    this.resizeObs = new ResizeObserver(() => this._resize());
    this.resizeObs.observe(wrap);
    window.addEventListener("resize", () => this._resize());
    document.addEventListener("visibilitychange", () => {
      this._pageVisible = !document.hidden;
    });
    window.addEventListener("blur", () => this._stopBlow());
    this._updateSteps("blow");
  }

  _resize() {
    const wrap = this.canvas.parentElement;
    const w = Math.max(wrap.clientWidth, 1);
    const h = Math.max(wrap.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _buildCake() {
    const built = buildDetailedCake(this.theme, this.config.style, {
      message: this.config.cakeMessage || "生日快乐",
      subtitle: this.config.cakeSubtitle || "",
      wish: this.config.wish || "",
    });
    this.cakeModel = built;
    this.cakeGroup.add(built.root);
    this.layers = built.layers;
    this.frostings = built.frostings;
    this.fillings = built.fillings;
    this.tierConfigs = built.tierConfigs;
    this.tierExtras = built.tierExtras;
    this.topDecorations = built.topDecorations;
    this.cakeBodyGroup = built.cakeGroup;
    this.cakeStand = built.root.userData.stand;
    this.decorations = built.root.userData.decorations || [];
    this.topY = built.topY;
    this.topRadius = built.topRadius;

    const positions = [
      [-0.3, 0.32], [0.32, 0.3], [0, -0.38],
      [-0.48, -0.12], [0.48, -0.1], [0, 0.05],
    ];

    positions.forEach((pos, i) => {
      const candle = createDetailedCandle(i, this.theme);
      candle.position.set(pos[0], this.topY, pos[1]);
      this.candleGroup.add(candle);
      this.candles.push(candle);
      if (candle.userData.flame) this.flames.push(candle.userData.flame);
      if (i === 0) addCandleTag(candle, this.theme, this.config.style);
    });

    this._buildSlicePieces();

    this.cakeGroup.traverse((o) => {
      if (o.isMesh) this._meshCount++;
    });
    if (this._meshCount === 0) {
      throw new Error("蛋糕模型未生成，请刷新重试");
    }

    buildSceneTheme(this.scene, this.cakeGroup, this.config.style, this.theme);

    if (this.config.posterUrl) {
      this.targetRotY = 0;
      this.rotY = 0;
      const style = this.config.style;
      loadPosterTexture(this.config.posterUrl, style)
        .then((tex) => {
          addFrontPosterWall(this.scene, this.cakeGroup, tex, style);
        })
        .catch((e) => console.error("海报加载异常", e));
      const msg =
        style === "sailor"
          ? "响木|天音祝你生日快乐～ 按住「吹蜡烛」许愿吧 ⚓"
          : "心夏祝你生日快乐～ 按住「吹蜡烛」许愿吧 🎂";
      this._setStatus(msg);
    }
  }

  _buildSlicePieces() {
    this.slicePieces = [];
    const tiers = [
      { layer: 2, r: this.tierConfigs[2].rTop, y: this.tierConfigs[2].y, sponge: this.theme.sponge[2] },
      { layer: 1, r: this.tierConfigs[1].rTop, y: this.tierConfigs[1].y, sponge: this.theme.sponge[1] },
      { layer: 0, r: this.tierConfigs[0].rTop, y: this.tierConfigs[0].y, sponge: this.theme.sponge[0] },
    ];

    tiers.forEach((tier) => {
      for (let i = 0; i < BITES_PER_LAYER; i++) {
        const angle = (i / BITES_PER_LAYER) * Math.PI * 2;
        const piece = createDetailedSlice(
          tier.r,
          tier.sponge,
          this.theme.filling,
          this.theme.frosting,
          angle
        );
        piece.position.set(0, tier.y, 0);
        piece.visible = false;
        piece.userData.eaten = false;
        piece.userData.layerIndex = tier.layer;
        piece.traverse((c) => { if (c.isMesh) c.castShadow = true; });
        this.cakeGroup.add(piece);
        this.slicePieces.push(piece);
      }
    });
    this.totalBites = this.slicePieces.length;
  }

  _getNextBite() {
    return this.slicePieces.find(
      (p) => !p.userData.eaten && p.userData.layerIndex === this.activeLayer
    );
  }

  _hideLayer(layerIdx) {
    const layer = this.layers[layerIdx];
    if (layer) {
      layer.visible = false;
      layer.scale.set(1, 1, 1);
    }
    (this.tierExtras[layerIdx] || []).forEach((o) => { o.visible = false; });
    if (layerIdx === 2) {
      (this.topDecorations || []).forEach((o) => { o.visible = false; });
    }
    if (layerIdx > 0 && this.fillings[layerIdx - 1]) {
      this.fillings[layerIdx - 1].visible = false;
    }
  }

  _showLayer(layerIdx) {
    const layer = this.layers[layerIdx];
    if (layer) {
      layer.visible = true;
      layer.scale.set(1, 1, 1);
    }
    (this.tierExtras[layerIdx] || []).forEach((o) => { o.visible = true; });
    if (layerIdx === 2) {
      (this.topDecorations || []).forEach((o) => { o.visible = true; });
    }
    if (layerIdx > 0 && this.fillings[layerIdx - 1]) {
      this.fillings[layerIdx - 1].visible = true;
    }
  }

  _spawnCrumbs() {
    this._clearCrumbs();
    const crumbMat = new THREE.MeshStandardMaterial({ color: 0xd4a574, roughness: 0.9 });
    for (let i = 0; i < 20; i++) {
      const geo = new THREE.BoxGeometry(0.06 + Math.random() * 0.05, 0.02, 0.06 + Math.random() * 0.05);
      const crumb = new THREE.Mesh(geo, crumbMat);
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * 1.8;
      crumb.position.set(Math.cos(angle) * r, 1.02, Math.sin(angle) * r);
      crumb.rotation.set(Math.random(), Math.random(), Math.random());
      this.cakeGroup.add(crumb);
      this.crumbMeshes.push(crumb);
    }
  }

  _clearCrumbs() {
    this.crumbMeshes.forEach((c) => this.cakeGroup.remove(c));
    this.crumbMeshes = [];
  }

  _finishEating() {
    this.state = STATES.FINISHED;
    this.cakeBodyGroup.visible = false;
    this._spawnCrumbs();
    this._setStatus("蛋糕全部吃完啦！盘子上只剩碎屑～ 🎉");
    this._pulseStatus();
    this.btns.eat.disabled = true;
    this._updateSteps("done");
    this._confetti();
  }

  _bindControls() {
    const blowBtn = this.btns.blow;
    if (blowBtn) {
      const onDown = (e) => {
        e.preventDefault();
        this._startBlow();
      };
      const onUp = () => this._stopBlow();
      blowBtn.addEventListener("pointerdown", onDown);
      blowBtn.addEventListener("pointerup", onUp);
      blowBtn.addEventListener("pointerleave", onUp);
      blowBtn.addEventListener("pointercancel", onUp);
    }
    this.btns.pull.addEventListener("click", () => this._pullCandles());
    this.btns.eat.addEventListener("click", () => this._eatSlice());
    this.btns.reset.addEventListener("click", () => this._reset());
  }

  _updateSteps(phase) {
    const order = ["blow", "pull", "eat"];
    const idx = phase === "done" ? order.length : order.indexOf(phase);
    this.stepEls.forEach((el) => {
      const step = el.dataset.step;
      const si = order.indexOf(step);
      el.classList.toggle("active", step === phase);
      el.classList.toggle("done", si >= 0 && si < idx);
    });
  }

  _bindInteraction() {
    const wrap = this.canvas.parentElement;
    wrap.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (e.target.closest("button")) return;
      this.isDragging = true;
      this.autoRotate = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener("mouseup", () => { this.isDragging = false; });
    wrap.addEventListener("mousemove", (e) => {
      if (!this.isDragging) return;
      this.targetRotY += (e.clientX - this.lastX) * 0.007;
      this.targetRotX = Math.max(-0.45, Math.min(0.65, this.targetRotX + (e.clientY - this.lastY) * 0.004));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.targetZoom = Math.max(5.5, Math.min(13, this.targetZoom + e.deltaY * 0.008));
    }, { passive: false });
    wrap.addEventListener("dblclick", () => {
      this.targetRotY = this.rotY;
      this.targetRotX = 0.12;
      this.targetZoom = 8.2;
      this.autoRotate = true;
    });
    wrap.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.autoRotate = false;
        this.lastX = e.touches[0].clientX;
        this.lastY = e.touches[0].clientY;
      }
    }, { passive: true });
    wrap.addEventListener("touchmove", (e) => {
      if (!this.isDragging || e.touches.length !== 1) return;
      this.targetRotY += (e.touches[0].clientX - this.lastX) * 0.007;
      this.targetRotX = Math.max(-0.45, Math.min(0.65, this.targetRotX + (e.touches[0].clientY - this.lastY) * 0.004));
      this.lastX = e.touches[0].clientX;
      this.lastY = e.touches[0].clientY;
    }, { passive: true });
    wrap.addEventListener("touchend", () => { this.isDragging = false; });
  }

  /** 仅在用户按住「吹蜡烛」时初始化麦克风，避免首击/环境噪声误触发 */
  _ensureMic() {
    if (this.micAnalyser) return Promise.resolve();
    if (this.micInitPromise) return this.micInitPromise;
    if (!navigator.mediaDevices?.getUserMedia) return Promise.resolve();

    this.micInitPromise = (async () => {
      try {
        const stream = await Promise.race([
          navigator.mediaDevices.getUserMedia({ audio: true }),
          new Promise((_, reject) => setTimeout(() => reject(new Error("mic timeout")), 8000)),
        ]);
        this.audioCtx = new AudioContext();
        if (this.audioCtx.state === "suspended") await this.audioCtx.resume();
        const src = this.audioCtx.createMediaStreamSource(stream);
        const analyser = this.audioCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        this.micData = new Uint8Array(analyser.frequencyBinCount);
        this.micAnalyser = analyser;
        this.micBaseline = 0;
        this.micWarmupLeft = 90;

        const check = () => {
          if (!this.micAnalyser) return;
          if (this.state === STATES.LIT && this.isBlowing) {
            this.micAnalyser.getByteFrequencyData(this.micData);
            let sum = 0;
            for (let i = 0; i < this.micData.length; i++) sum += this.micData[i];
            const avg = sum / this.micData.length;

            if (this.micWarmupLeft > 0) {
              this.micBaseline = this.micBaseline * 0.85 + avg * 0.15;
              this.micWarmupLeft--;
            } else {
              const threshold = Math.max(48, this.micBaseline + 22);
              if (avg > threshold) {
                this.blowProgress += 1.2;
                this._updateBlowUI();
              }
            }
          }
          requestAnimationFrame(check);
        };
        check();
      } catch (_) {
        this.micAnalyser = null;
      }
    })();

    return this.micInitPromise;
  }

  _startBlow() {
    if (this.state !== STATES.LIT) return;
    this.isBlowing = true;
    this.btns.blow?.classList.add("is-blowing");
    this.blowBar?.classList.add("is-active");
    if (this.blowProgress < 5) {
      this._setStatus("吹气中… 按住按钮或对着麦克风吹气 🌬️");
    }
    this._ensureMic();
  }

  _stopBlow() {
    this.isBlowing = false;
    this.btns.blow?.classList.remove("is-blowing");
    this.blowBar?.classList.remove("is-active");
  }

  _updateBlowUI() {
    const pct = Math.min(100, this.blowProgress);
    this.blowFill.style.width = `${pct}%`;
    if (this.blowProgress >= this.blowTarget) this._extinguishAll();
  }

  _extinguishAll() {
    this.state = STATES.BLOWN;
    this.isBlowing = false;
    this.blowProgress = 0;
    this.blowFill.style.width = "0%";
    this.candles.forEach((c) => {
      c.userData.lit = false;
      if (c.userData.flame) c.userData.flame.visible = false;
      if (c.userData.flameLight) c.userData.flameLight.intensity = 0;
    });
    this._spawnSmoke();
    this._spawnThemeBurst(20);
    this._setStatus("蜡烛吹灭啦！点击「拔掉蜡烛」继续 🎉");
    this._pulseStatus();
    this.btns.blow.disabled = true;
    this.btns.pull.disabled = false;
    this._miniSparkles(12);
    this._updateSteps("pull");
  }

  _spawnThemeBurst(count = 16) {
    const colors = this._themeConfettiColors().map((hex) => parseInt(hex.replace("#", ""), 16));
    for (let i = 0; i < count; i++) {
      const geo = new THREE.SphereGeometry(0.04 + Math.random() * 0.05, 6, 6);
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.85,
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.set(
        (Math.random() - 0.5) * 1.2,
        this.topY + 0.2 + Math.random() * 0.4,
        (Math.random() - 0.5) * 1.2
      );
      p.userData.vy = 0.02 + Math.random() * 0.03;
      p.userData.vx = (Math.random() - 0.5) * 0.04;
      p.userData.life = 1;
      this.particleGroup.add(p);
    }
  }

  _pulseStatus() {
    this.statusEl?.classList.add("status-celebrate");
    setTimeout(() => this.statusEl?.classList.remove("status-celebrate"), 1200);
  }

  _spawnSmoke() {
    for (let i = 0; i < 16; i++) {
      const geo = new THREE.SphereGeometry(0.03 + Math.random() * 0.05, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.45 });
      const p = new THREE.Mesh(geo, mat);
      p.position.set((Math.random() - 0.5) * 1, this.topY + Math.random() * 0.3, (Math.random() - 0.5) * 1);
      p.userData.vy = 0.008 + Math.random() * 0.015;
      p.userData.life = 1;
      this.particleGroup.add(p);
    }
  }

  _pullCandles() {
    if (this.state !== STATES.BLOWN) return;
    this.state = STATES.PULLED;
    this.pullAnim = 0;
    this.btns.pull.disabled = true;
    this.btns.eat.disabled = false;
    this._setStatus("蜡烛拔掉啦，点击「吃蛋糕」开动吧！😋");
    this._updateSteps("eat");
  }

  _eatSlice() {
    if (this.state !== STATES.PULLED && this.state !== STATES.EATING) return;
    if (this.state === STATES.FINISHED) return;
    this.state = STATES.EATING;

    const piece = this._getNextBite();
    if (!piece) {
      this._finishEating();
      return;
    }

    piece.visible = true;
    piece.userData.eaten = true;
    this.eatenCount++;
    this.bitesOnLayer++;

    const layer = this.layers[this.activeLayer];
    const scale = Math.max(0.05, 1 - this.bitesOnLayer / BITES_PER_LAYER);
    layer.scale.set(scale, 1, scale);

    const startY = piece.position.y;
    const tx = 2.6 + Math.random() * 0.6;
    const tz = (Math.random() - 0.5) * 2.5;
    let t = 0;
    const anim = () => {
      t += 0.028;
      piece.position.x = tx * t;
      piece.position.y = startY + 2 * Math.sin(t * Math.PI);
      piece.position.z = tz * t;
      piece.rotation.y += 0.07;
      if (t < 1) requestAnimationFrame(anim);
      else { this.cakeGroup.remove(piece); piece.visible = false; }
    };
    anim();

    if (this.bitesOnLayer >= BITES_PER_LAYER) {
      this._hideLayer(this.activeLayer);
      this.bitesOnLayer = 0;
      this.activeLayer--;
    }

    const total = this.slicePieces.length;
    const left = this.slicePieces.filter((p) => !p.userData.eaten).length;
    const eaten = total - left;
    this._setStatus(`已吃 ${eaten} / ${total} 口，继续点击「吃蛋糕」～`);
    if (left === 0) {
      setTimeout(() => this._finishEating(), 400);
    } else {
      const layerNames = ["最下层", "中间层", "最上层"];
      const layerHint = this.activeLayer >= 0 ? `正在吃${layerNames[this.activeLayer]}` : "";
      this._setStatus(`好吃！还剩 ${left} 口${layerHint ? `（${layerHint}）` : ""}～`);
    }
  }

  _reset() {
    this.state = STATES.LIT;
    this.blowProgress = 0;
    this.isBlowing = false;
    this.eatenCount = 0;
    this.bitesOnLayer = 0;
    this.activeLayer = 2;
    this.pullAnim = 0;
    this.blowFill.style.width = "0%";

    this.candles.forEach((c) => {
      c.userData.lit = true;
      c.visible = true;
      if (c.userData.flame) { c.userData.flame.visible = true; c.userData.flame.scale.set(1, 1, 1); }
      if (c.userData.flameLight) c.userData.flameLight.intensity = 0.6;
    });
    this.candleGroup.position.set(0, 0, 0);
    this.candleGroup.rotation.set(0, 0, 0);

    this.cakeBodyGroup.visible = true;
    this._clearCrumbs();

    for (let i = 0; i < 3; i++) this._showLayer(i);

    this.slicePieces.forEach((p) => {
      p.userData.eaten = false;
      p.visible = false;
      const li = p.userData.layerIndex;
      p.position.set(0, this.tierConfigs[li].y, 0);
      p.rotation.y = 0;
      p.position.x = 0;
      p.position.z = 0;
      if (!this.cakeGroup.children.includes(p)) this.cakeGroup.add(p);
    });

    this.decorations.forEach((d) => { d.visible = true; });
    this.particleGroup.clear();
    this.autoRotate = true;

    this.btns.blow.disabled = false;
    this.btns.pull.disabled = true;
    this.btns.eat.disabled = true;
    this._setStatus("蜡烛亮着，许个愿吧～ 按住「吹蜡烛」按钮吹灭它们");
    this._updateSteps("blow");
  }

  _setStatus(msg) { this.statusEl.textContent = msg; }

  _themeConfettiColors() {
    if (this.config.style === "sailor") {
      return ["#fde68a", "#38bdf8", "#ffffff", "#2563eb", "#7dd3fc"];
    }
    if (this.config.style === "sporty") {
      return ["#ef4444", "#ffffff", "#2563eb", "#fbbf24", "#fca5a5"];
    }
    return ["#ff6b9d", "#ffd166", "#74c0fc", "#c77dff", "#69db7c"];
  }

  _confettiRoot() {
    return this.canvas?.parentElement || document.body;
  }

  _miniSparkles(count = 10) {
    const colors = this._themeConfettiColors();
    const root = this._confettiRoot();
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti";
      el.style.cssText = `left:48%;top:32%;width:6px;height:6px;background:${colors[i % colors.length]};border-radius:50%;`;
      root.appendChild(el);
      el.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          {
            transform: `translate(${(Math.random() - 0.5) * 180}px,${-40 - Math.random() * 120}px) scale(0)`,
            opacity: 0,
          },
        ],
        { duration: 700 + Math.random() * 400, easing: "ease-out" }
      ).onfinish = () => el.remove();
    }
  }

  _confetti() {
    const colors = this._themeConfettiColors();
    const root = this._confettiRoot();
    for (let i = 0; i < 50; i++) {
      const el = document.createElement("div");
      el.className = "confetti";
      el.style.cssText = `left:${45 + Math.random() * 10}%;top:25%;width:${5 + Math.random() * 8}px;height:${5 + Math.random() * 8}px;background:${colors[i % colors.length]};border-radius:${Math.random() > 0.5 ? "50%" : "2px"};`;
      root.appendChild(el);
      el.animate([
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${(Math.random() - 0.5) * 500}px,${250 + Math.random() * 350}px) rotate(${720 * Math.random()}deg)`, opacity: 0 },
      ], { duration: 1400 + Math.random() * 900, easing: "cubic-bezier(0.2,0.8,0.2,1)" }).onfinish = () => el.remove();
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (!this._pageVisible) return;

    this.zoom += (this.targetZoom - this.zoom) * 0.1;

    if (this.isBlowing && this.state === STATES.LIT) {
      this.blowProgress += 2;
      this._updateBlowUI();
    } else if (!this.isBlowing && this.blowProgress > 0 && this.state === STATES.LIT) {
      this.blowProgress = Math.max(0, this.blowProgress - 0.7);
      this.blowFill.style.width = `${this.blowProgress}%`;
    }

    if (this.state === STATES.PULLED && this.pullAnim < 1) {
      this.pullAnim += 0.018;
      this.candleGroup.position.y = this.pullAnim * 3.5;
      this.candleGroup.rotation.x = this.pullAnim * 0.5;
      if (this.pullAnim >= 1) this.candles.forEach((c) => { c.visible = false; });
    }

    const t = performance.now() * 0.003;
    updateSceneTheme(this.cakeGroup, this.config.style, t);
    this.flames.forEach((f) => {
      if (!f.visible) return;
      const ph = f.userData.phase;
      const sway = Math.sin(t * 6 + ph) * 0.04;
      f.rotation.z = sway;
      const s = 1 + Math.sin(t * 7 + ph) * 0.12;
      f.scale.set(s, s, s);
      if (f.userData.core?.material) f.userData.core.material.opacity = 0.88 + Math.sin(t * 9 + ph) * 0.08;
    });

    this.particleGroup.children.forEach((p) => {
      p.position.y += p.userData.vy ?? 0;
      if (p.userData.vx) p.position.x += p.userData.vx;
      p.userData.life -= 0.012;
      const maxOp = p.userData.vx ? 0.85 : 0.45;
      p.material.opacity = p.userData.life * maxOp;
      if (p.userData.life <= 0) this.particleGroup.remove(p);
    });

    if (this.autoRotate && !this.isDragging) this.targetRotY += 0.0035;
    this.rotY += (this.targetRotY - this.rotY) * 0.07;
    this.rotX += (this.targetRotX - this.rotX) * 0.07;

    this.cakeGroup.rotation.y = this.rotY;
    this.cakeGroup.rotation.x = this.rotX;

    const d = this.zoom;
    this.camera.position.x = Math.sin(this.rotY) * d * 0.25;
    this.camera.position.z = Math.cos(this.rotY) * 0.35 * d + d * 0.65;
    const breathe = this.autoRotate && !this.isDragging ? Math.sin(t * 0.55) * 0.06 : 0;
    this.camera.position.y = 3.8 + this.rotX * 2.2 + breathe;
    this.camera.lookAt(0, 1.55 + breathe * 0.3, 0);

    this.renderer.render(this.scene, this.camera);
  }
}
