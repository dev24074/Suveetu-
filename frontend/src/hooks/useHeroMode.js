import { useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 767px)";

let webglSupported;
function hasWebGL() {
  if (webglSupported !== undefined) return webglSupported;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    webglSupported = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webglSupported = false;
  }
  return webglSupported;
}

function subscribe(callback) {
  const queries = [window.matchMedia(REDUCED), window.matchMedia(NARROW)];
  queries.forEach((q) => q.addEventListener("change", callback));
  return () => queries.forEach((q) => q.removeEventListener("change", callback));
}

// "webgl" only on roomy screens with motion allowed, WebGL available and
// no data-saver. Everything else gets the lightweight CSS hero.
function getSnapshot() {
  if (
    window.matchMedia(REDUCED).matches ||
    window.matchMedia(NARROW).matches ||
    navigator.connection?.saveData ||
    !hasWebGL()
  ) {
    return "css";
  }
  return "webgl";
}

export default function useHeroMode() {
  return useSyncExternalStore(subscribe, getSnapshot, () => "css");
}
