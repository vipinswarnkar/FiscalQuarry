import { useState } from "react";

let cache = {};
export function hasWebGL(version = 2) {
  if (cache[version] !== undefined) return cache[version];
  try {
    const c = document.createElement("canvas");
    const gl = version === 2 ? c.getContext("webgl2") : c.getContext("webgl2") || c.getContext("webgl");
    cache[version] = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cache[version] = false;
  }
  return cache[version];
}

export function useWebGL(version = 2) {
  const [ok] = useState(() => (typeof window === "undefined" ? false : hasWebGL(version)));
  return ok;
}
