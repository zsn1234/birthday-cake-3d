/** 使用页面里 <script src="three.min.js"> 加载的全局 THREE */
const THREE = window.THREE;

if (!THREE) {
  throw new Error(
    "Three.js 未加载。请用 python -m http.server 8080 打开，并确认 vendor/three.min.js 存在。"
  );
}

export { THREE };
export default THREE;
