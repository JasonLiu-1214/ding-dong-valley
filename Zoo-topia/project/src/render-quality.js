// Keep the DOM and input coordinates at CSS resolution. Only the 3D buffer scales.
const scales = [1, 0.85, 0.7];
const shadowIntervals = [32.5, 44, 65];
export function makeRenderQuality(renderer, daylight) {
  const gl = renderer.getContext();
  let ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"),
    query = null,
    queryActive = false,
    poll = 0,
    gpuMs = null;
  let tier = 0,
    frames = 0,
    slow = 0,
    fast = 0,
    busy = 0,
    sum = 0,
    pressure = 0,
    headroom = 0,
    lastChange = -Infinity,
    ignore = 0;
  let lastFrameMs = 0,
    nextTier = 0,
    photoBoost = false;
  function reset() {
    frames = slow = fast = busy = sum = pressure = headroom = 0;
  }
  function resize() {
    const native = Math.min(devicePixelRatio, 1.55);
    const ratio = Math.min(
      native,
      Math.max(0.68, native * scales[photoBoost ? 0 : tier]),
    );
    renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio);
    daylight.resize();
    ignore = 6;
  }
  function setTier(t, now) {
    nextTier = t;
    lastChange = now;
    reset();
    gpuMs = null;
  }
  function prepare(photo) {
    const boost = !!photo && nextTier > 0;
    if (nextTier === tier && boost === photoBoost) return;
    tier = nextTier;
    photoBoost = boost;
    daylight.samples(boost ? 0 : tier);
    resize();
  }
  function begin() {
    if (!ext || gl.isContextLost()) return;
    // Leave the GPU queue alone between samples. A pending result is read
    // only after WebGL reports availability in a subsequent frame.
    if (++poll % 12 !== 0) return;
    if (query) {
      const ready = gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE);
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (!ready && !disjoint) return;
      if (ready && !disjoint) {
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        if (ms > 0 && ms < 1000)
          gpuMs = gpuMs === null ? ms : 0.5 * gpuMs + 0.5 * ms;
      }
      gl.deleteQuery(query);
      query = null;
    }
    query = gl.createQuery();
    if (!query) return;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
    queryActive = true;
  }
  function end() {
    if (queryActive) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      queryActive = false;
    }
  }
  function observe(frameMs, cpuMs, now) {
    if (ignore > 0) {
      ignore--;
      return;
    }
    if (frameMs <= 0 || frameMs > 180) {
      reset();
      return;
    }
    frames++;
    sum += frameMs;
    if (frameMs > 24) slow++;
    if (frameMs < 20) fast++;
    if (cpuMs > 12) busy++;
    if (frames < 36) return;
    lastFrameMs = sum / frames;
    // A stable 30 Hz display has no need to reduce image quality when both
    // rendering and submission are cheap. Without a timer, irregular pacing
    // is an additional signal for browsers that report short submission times.
    const underLoad =
      (gpuMs !== null && gpuMs > 16) ||
      busy >= frames * 0.38 ||
      (gpuMs === null && slow > 0 && fast > frames * 0.07);
    pressure = underLoad && slow >= frames * 0.27 ? pressure + 1 : 0;
    headroom =
      fast >= frames * 0.94 &&
      busy < frames * 0.13 &&
      (gpuMs === null || gpuMs < 13)
        ? headroom + 1
        : 0;
    frames = slow = fast = busy = sum = 0;
    if (pressure >= 2 && tier < 2 && now - lastChange > 2600)
      setTier(tier + 1, now);
    else if (headroom >= 9 && tier > 0 && now - lastChange > 11000)
      setTier(tier - 1, now);
  }
  function suspend() {
    reset();
    ignore = 3;
  }
  renderer.domElement.addEventListener("webglcontextlost", () => {
    ext = null;
    query = null;
    queryActive = false;
    gpuMs = null;
    suspend();
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    resize();
  });
  return {
    prepare,
    begin,
    end,
    observe,
    resize,
    suspend,
    get shadowInterval() {
      return shadowIntervals[tier];
    },
    read() {
      return {
        tier,
        ratio: renderer.getPixelRatio(),
        gpuMs,
        frameMs: lastFrameMs,
        shadowMs: shadowIntervals[tier],
      };
    },
  };
}
