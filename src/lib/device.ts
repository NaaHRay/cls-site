// Weak machines get every effect at a lower cost: fewer pixels and softer blurs. That is 4 cores or fewer, 4 GB
// or less, or graphics built into the processor (most laptops). Apple's own chips never count: they are fast, and
// Safari understates an iPhone's cores. Add ?lowpower to any URL to force it, for testing.
function gpuName() {
  const gl = document.createElement("canvas").getContext("webgl");
  if (!gl) return "";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}
const gpu = gpuName();
// Intel's Arc cards are fast; "Radeon(TM) Graphics" / "Vega 8 Graphics" are AMD's built-in ones. No WebGL at all: weak.
const weakGpu = !gpu || /swiftshader|llvmpipe|basic render|intel(?!.*\barc\b)|radeon(\(tm\)|™)?( (rx )?vega \d+)?( \d+m)? graphics/i.test(gpu);

export const lowPower =
  /[?&]lowpower\b/.test(location.search) ||
  (!/apple/i.test(gpu) &&
    (navigator.hardwareConcurrency <= 4 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 || weakGpu));

/** Canvas pixel ratio: the screen's, capped at `max`; 1 on weak machines. */
export const canvasDpr = (max: number) => (lowPower ? 1 : Math.min(devicePixelRatio || 1, max));
