/**
 * 生日快乐歌 — Web Audio 合成版（无需外部音频文件）
 */
const NOTES = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
};

// 简谱：祝你生日快乐（标准旋律）
const MELODY = [
  [NOTES.G4, 0.35], [NOTES.G4, 0.15], [NOTES.A4, 0.5], [NOTES.G4, 0.5], [NOTES.C5, 0.5], [NOTES.B4, 0.75],
  [NOTES.G4, 0.35], [NOTES.G4, 0.15], [NOTES.A4, 0.5], [NOTES.G4, 0.5], [NOTES.D5, 0.5], [NOTES.C5, 0.75],
  [NOTES.G4, 0.35], [NOTES.G4, 0.15], [NOTES.G5, 0.5], [NOTES.E5, 0.5], [NOTES.C5, 0.5], [NOTES.B4, 0.5], [NOTES.A4, 0.75],
  [NOTES.F5, 0.35], [NOTES.F5, 0.15], [NOTES.E5, 0.5], [NOTES.C5, 0.5], [NOTES.D5, 0.5], [NOTES.C5, 1.0],
];

const BEAT = 0.55;
const TOTAL_DURATION = MELODY.reduce((s, [, d]) => s + d, 0) + 0.5;

export class BirthdaySongPlayer {
  constructor() {
    this.ctx = null;
    this.gain = null;
    this._volume = 0.7;
    this._playing = false;
    this._pausedAt = 0;
    this._startTime = 0;
    this._scheduledUntil = 0;
    this._oscillators = [];
    this._onTimeUpdate = null;
    this._raf = null;
    this.duration = TOTAL_DURATION;
    this.loop = true;
    this._loopTimeout = null;
  }

  async _ensureCtx() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.gain = this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
      this.setVolume(this._volume);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
    if (this.gain) this.gain.gain.value = this._volume;
  }

  get currentTime() {
    if (!this._playing) return this._pausedAt;
    return Math.min(this.duration, this._pausedAt + (this.ctx.currentTime - this._startTime));
  }

  onTimeUpdate(fn) {
    this._onTimeUpdate = fn;
  }

  _tick() {
    if (this._onTimeUpdate) this._onTimeUpdate(this.currentTime, this.duration);
    if (this._playing) {
      this._raf = requestAnimationFrame(() => this._tick());
    }
  }

  _onSongEnd() {
    if (!this._playing) return;
    if (this.loop) {
      this._pausedAt = 0;
      this._startTime = this.ctx.currentTime;
      this._scheduleFrom(0);
      if (this._onTimeUpdate) this._onTimeUpdate(0, this.duration);
    } else {
      this.pause();
      this._pausedAt = 0;
    }
  }

  _stopOscillators() {
    this._oscillators.forEach((o) => {
      try { o.stop(); } catch (_) {}
    });
    this._oscillators = [];
  }

  _scheduleFrom(offset) {
    this._stopOscillators();
    const t0 = this.ctx.currentTime + 0.05;
    let cursor = 0;

    for (const [freq, dur] of MELODY) {
      const noteStart = cursor;
      const noteEnd = cursor + dur;
      if (noteEnd <= offset) {
        cursor = noteEnd;
        continue;
      }
      const playStart = Math.max(noteStart, offset);
      const when = t0 + (playStart - offset);
      const playDur = noteEnd - playStart;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(0.22, when + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, when + playDur);
      osc.connect(env);
      env.connect(this.gain);
      osc.start(when);
      osc.stop(when + playDur + 0.05);
      this._oscillators.push(osc);
      cursor = noteEnd;
    }
    this._scheduledUntil = t0 + (TOTAL_DURATION - offset);

    if (this._loopTimeout) clearTimeout(this._loopTimeout);
    const remain = TOTAL_DURATION - offset;
    if (this.loop && this._playing) {
      this._loopTimeout = setTimeout(() => this._onSongEnd(), remain * 1000 + 80);
    }
  }

  async play() {
    await this._ensureCtx();
    if (this._playing) return;
    this._playing = true;
    const offset = this._pausedAt;
    this._startTime = this.ctx.currentTime;
    this._scheduleFrom(offset);
    this._tick();
  }

  pause() {
    if (!this._playing) return;
    this._pausedAt = this.currentTime;
    this._playing = false;
    this._stopOscillators();
    if (this._loopTimeout) { clearTimeout(this._loopTimeout); this._loopTimeout = null; }
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._onTimeUpdate) this._onTimeUpdate(this._pausedAt, this.duration);
  }

  setLoop(v) { this.loop = !!v; }

  async playLoop() {
    this.loop = true;
    await this.play();
  }

  toggle() {
    if (this._playing) this.pause();
    else this.play();
  }

  seek(t) {
    const wasPlaying = this._playing;
    this.pause();
    this._pausedAt = Math.max(0, Math.min(this.duration, t));
    if (this._onTimeUpdate) this._onTimeUpdate(this._pausedAt, this.duration);
    if (wasPlaying) this.play();
  }

  rewind(sec = 5) {
    this.seek(this.currentTime - sec);
  }

  forward(sec = 5) {
    this.seek(this.currentTime + sec);
  }
}
