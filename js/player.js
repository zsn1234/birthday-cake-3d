import { BirthdaySongPlayer } from "../birthday-song.js";

export function setupPlayer(player, { autoPlay = true } = {}) {
  const btnPlay = document.getElementById("btnPlay");
  const btnRewind = document.getElementById("btnRewind");
  const btnForward = document.getElementById("btnForward");
  const seekBar = document.getElementById("seekBar");
  const volumeBar = document.getElementById("volumeBar");
  const timeCurrent = document.getElementById("timeCurrent");
  const timeTotal = document.getElementById("timeTotal");
  const loopHint = document.getElementById("loopHint");

  const fmt = (s) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  player.setLoop(true);
  player.setVolume(0.7);
  timeTotal.textContent = fmt(player.duration);
  if (loopHint) loopHint.textContent = "🔁 循环播放中";

  player.onTimeUpdate((cur, dur) => {
    timeCurrent.textContent = fmt(cur);
    seekBar.value = dur > 0 ? (cur / dur) * 1000 : 0;
    btnPlay.textContent = player._playing ? "⏸️" : "▶️";
  });

  btnPlay.addEventListener("click", () => player.toggle());
  btnRewind.addEventListener("click", () => player.rewind(5));
  btnForward.addEventListener("click", () => player.forward(5));
  seekBar.addEventListener("change", () => player.seek((seekBar.value / 1000) * player.duration));
  volumeBar.addEventListener("input", () => player.setVolume(volumeBar.value / 100));

  if (autoPlay) startAutoPlay(player);
}

function startAutoPlay(player) {
  const tryPlay = () => player.playLoop().catch(() => {});

  tryPlay();

  // 浏览器通常需用户交互后才能播放音频
  const unlock = () => {
    tryPlay();
    document.removeEventListener("click", unlock);
    document.removeEventListener("keydown", unlock);
    document.removeEventListener("touchstart", unlock);
  };
  document.addEventListener("click", unlock, { once: true });
  document.addEventListener("keydown", unlock, { once: true });
  document.addEventListener("touchstart", unlock, { once: true, passive: true });
}

export function createPlayer() {
  const p = new BirthdaySongPlayer();
  p.setLoop(true);
  return p;
}
